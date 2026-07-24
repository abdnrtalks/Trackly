import re
import requests
from bs4 import BeautifulSoup

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.webdriver import WebDriver as ChromeDriver
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException, NoSuchElementException
from webdriver_manager.chrome import ChromeDriverManager

# Point d'accès de l'API GraphQL publique de Ouedkniss
GRAPHQL_URL = "https://api.ouedkniss.com/graphql"

# En-têtes HTTP (Headers) pour simuler un navigateur Web légitime.
# Permet de contourner les protections anti-robots basiques des hébergeurs de sites.
HEADERS = {
    "Content-Type": "application/json",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
    "Origin": "https://www.ouedkniss.com",
    "Referer": "https://www.ouedkniss.com/",
    "x-ouedkniss-platform": "web", # Indique au serveur Ouedkniss que la requête provient du site web officiel
}


def clean_price(raw):
    """
    Nettoie une chaîne de caractères contenant un prix pour en extraire un nombre entier.
    Exemples :
    - "14 500 DA" -> 14500
    - "Prix : 12.000,00 DA" -> 1200000 (puis adapté)
    
    Retourne 0 si aucun chiffre n'est trouvé.
    """
    if raw is None:
        return 0
    s = str(raw).strip().lower()
    
    # Utilisation d'une expression régulière (regex) pour extraire toutes les suites de chiffres
    digits = re.findall(r"\d+", s)
    if not digits:
        return 0
    
    # Rejoint tous les chiffres trouvés pour former un seul nombre entier
    return int("".join(digits))


def gql_raw(query_str, variables=None):
    """
    Envoie une requête POST brute au serveur GraphQL de Ouedkniss.
    GraphQL permet de demander précisément les données dont on a besoin.
    """
    response = requests.post(
        GRAPHQL_URL,
        json={
            "query": query_str,
            "variables": variables or {}
        },
        headers=HEADERS,
        timeout=15,
    )
    # Lève une exception si le statut HTTP est en erreur (ex: 404, 500)
    response.raise_for_status()
    return response.json()


# Variable globale pour stocker le chemin du pilote Chrome (WebDriver) et éviter de le réinstaller à chaque fois
CHROME_DRIVER_PATH = None

def get_driver():
    """
    Configure et initialise une instance de navigateur Google Chrome contrôlée par Selenium.
    Le navigateur s'exécute en mode "sans tête" (headless), c'est-à-dire en arrière-plan sans interface graphique,
    ce qui est idéal pour les serveurs et les tâches automatisées.
    """
    global CHROME_DRIVER_PATH
    if CHROME_DRIVER_PATH is None:
        # Télécharge et installe automatiquement la version correcte de ChromeDriver correspondant à votre Chrome local
        CHROME_DRIVER_PATH = ChromeDriverManager().install()

    opts = Options()
    opts.add_argument("--headless=new") # Exécution invisible en arrière-plan
    opts.add_argument("--no-sandbox") # Requis pour tourner sur certains serveurs Linux (Docker, VPS)
    opts.add_argument("--disable-dev-shm-usage") # Évite les plantages mémoire sur les conteneurs limités
    opts.add_argument("--disable-blink-features=AutomationControlled") # Masque le fait que le navigateur est automatisé
    opts.add_argument("--window-size=1920,1080") # Définit une résolution d'écran virtuelle standard
    
    # Désactive les drapeaux d'automatisation visibles dans le navigateur
    opts.add_experimental_option("excludeSwitches", ["enable-automation"])
    opts.add_experimental_option("useAutomationExtension", False)
    
    # Force un en-tête User-Agent propre
    opts.add_argument(
        "user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    )

    driver = ChromeDriver(
        service=Service(CHROME_DRIVER_PATH),
        options=opts
    )

    # Hack Javascript pour masquer la variable "navigator.webdriver" qui permet aux sites
    # de détecter les scripts de scraping basés sur Selenium.
    driver.execute_script(
        "Object.defineProperty(navigator, 'webdriver', {get: () => undefined})"
    )
    return driver


def search_ouedkniss(query):
    """
    Recherche des produits sur Ouedkniss via son API GraphQL.
    C'est très performant car cela ne nécessite pas de charger de page HTML ni d'utiliser Selenium.
    """
    query = query.strip()
    if not query:
        return []

    # Requête GraphQL décrivant les champs exacts qu'on souhaite récupérer
    gql_query = """
    query($q:String!) {
      search(q:$q) {
        announcements {
          data {
            id
            title
            slug
            pricePreview
            createdAt
            defaultMedia {
              mediaUrl
            }
          }
        }
      }
    }
    """

    try:
        # Exécution de la requête avec la variable de recherche
        data = gql_raw(gql_query, {"q": query})

        nodes = (
            data.get("data", {})
                .get("search", {})
                .get("announcements", {})
                .get("data", [])
        )

        results = []

        # On limite aux 25 premiers résultats pour optimiser les performances
        for node in nodes[:25]:
            ann_id = node.get("id", "")
            slug = (node.get("slug") or "").strip("/")

            # Reconstitution de l'URL de l'annonce
            link = f"https://www.ouedkniss.com/{slug}-d{ann_id}" if slug and ann_id else ""

            image = (node.get("defaultMedia") or {}).get("mediaUrl") or ""
            if image and image.startswith("//"):
                image = "https:" + image

            # Ajout du produit formaté à la liste finale
            results.append({
                "title": (node.get("title") or "").strip(),
                "price": clean_price(node.get("pricePreview") or ""),
                "currency": "DA",
                "image": image,
                "link": link,
                "site": "oued",
            })

        return results
    except Exception as e:
        print(f"[Scraper] Erreur recherche GraphQL Ouedkniss : {e}")
        return []


def search_echrily(query):
    """
    Recherche des produits sur Echrily.com.
    Puisque Echrily n'a pas d'API publique, nous faisons une requête HTTP standard
    sur leur page de recherche et extrayons les données du code HTML généré (Scraping HTML).
    """
    print(f"[Scraper] Recherche Echrily pour : {query}")
    url = f"https://courses.echrily.com/?s={query}&post_type=product"
    results = []
    
    # Liste des mots clés recherchés pour filtrer et s'assurer de la pertinence des résultats
    query_words = [w.lower() for w in query.split() if len(w) > 2]
    
    try:
        # Envoi de la requête GET
        response = requests.get(url, headers=HEADERS, timeout=10)
        if response.status_code == 200:
            # BeautifulSoup analyse le code HTML brut de la page
            soup = BeautifulSoup(response.text, "html.parser")
            
            # Sélection de tous les conteneurs de produits WooCommerce (les balises <li> avec la classe 'product')
            cards = soup.select("li.product")
            for card in cards:
                title_el = card.select_one("h2.woocommerce-loop-product__title")
                if title_el:
                    title_text = title_el.text.strip()
                    # Filtre de sécurité : on ignore les produits dont le titre ne contient pas nos mots clés
                    if query_words and not all(word in title_text.lower() for word in query_words):
                        continue
                
                # Extraction des éléments HTML
                price_el = card.select_one(".price")
                link_el = card.select_one("a.woocommerce-LoopProduct-link")
                img_el = card.select_one("img")

                if title_el and price_el and link_el:
                    price_text = price_el.text.strip()
                    # Recherche du prix chiffré dans le texte (ex: "15,000.00 DA")
                    price_match = re.search(r"(\d+[\d\s]*)(?:[.,](\d{2}))?", price_text)
                    if price_match:
                        price = clean_price(price_match.group(1))
                    else:
                        price = clean_price(price_text)

                    results.append({
                        "title": title_el.text.strip(),
                        "price": price,
                        "currency": "DA",
                        "image": img_el.get("src") if img_el else "",
                        "link": link_el.get("href", ""),
                        "site": "echrily",
                    })
    except Exception as e:
        print(f"[Scraper] Erreur recherche Echrily : {e}")
    return results


def get_announcement_by_id(ann_id):
    """
    Récupère les informations détaillées d'une annonce Ouedkniss spécifique grâce à son ID.
    Utilise une requête GraphQL directe.
    """
    gql_query = """
    query AnnouncementGet($id: ID!) {
      announcementDetails(id: $id) {
        id
        title
        pricePreview
        defaultMedia {
          mediaUrl
        }
      }
    }
    """
    try:
        data = gql_raw(gql_query, {"id": str(ann_id)})
        item = data.get("data", {}).get("announcementDetails")
        if item:
            item["site"] = "oued"
        return item
    except Exception as e:
        print(f"[Scraper] GQL Error for ID {ann_id}: {e}")
        return None


def scrape_echrily_price(product_url):
    """
    Récupère le prix actuel d'un produit spécifique sur Echrily.
    Tente d'abord une requête HTTP ultra rapide avec BeautifulSoup.
    En cas de blocage ou d'erreur, bascule automatiquement sur un navigateur Selenium (plus robuste).
    """
    # Méthode 1 : HTTP simple + BeautifulSoup (Rapide et léger)
    try:
        response = requests.get(product_url, headers=HEADERS, timeout=10)
        if response.status_code == 200:
            soup = BeautifulSoup(response.text, "html.parser")

            name_el = soup.select_one("h1.product_title")
            name = name_el.text.strip() if name_el else ""

            price_el = soup.select_one(".price")
            price = 0
            if price_el:
                price_text = price_el.text.strip()
                price_match = re.search(r"(\d+[\d\s]*)(?:[.,](\d{2}))?", price_text)
                if price_match:
                    price = clean_price(price_match.group(1))
                else:
                    price = clean_price(price_text)

            img_el = soup.select_one(".woocommerce-product-gallery__image img")
            image = img_el.get("src") if img_el else ""

            if name and price > 0:
                return {
                    "name": name, "price": price, "url": product_url, 
                    "image": image, "site": "echrily"
                }
    except Exception as e:
        print(f"[Scraper] Erreur BS4 Echrily : {e}")

    # Méthode 2 : Navigation Selenium (Lourd mais contourne le JS dynamique et les blocages basiques)
    driver = None
    try:
        driver = get_driver()
        driver.get(product_url)
        
        # Attente maximale de 15 secondes que l'élément H1 du titre soit présent dans le DOM
        WebDriverWait(driver, 15).until(
            EC.presence_of_element_located((By.CSS_SELECTOR, "h1.product_title"))
        )

        name = driver.find_element(By.CSS_SELECTOR, "h1.product_title").text.strip()
        price_text = driver.find_element(By.CSS_SELECTOR, ".price").text.strip()
        price_match = re.search(r"(\d+[\d\s]*)(?:[.,](\d{2}))?", price_text)
        price = clean_price(price_match.group(1) if price_match else price_text)

        try:
            image = driver.find_element(
                By.CSS_SELECTOR, ".woocommerce-product-gallery__image img"
            ).get_attribute("src")
        except: image = ""

        return {"name": name, "price": price, "url": product_url, "image": image, "site": "echrily"}
    except Exception as e:
        print(f"[Scraper] Erreur Selenium Echrily : {e}")
        return None
    finally:
        if driver: driver.quit() # Toujours fermer le navigateur pour libérer la RAM du système


def scrape_product_price(product_url):
    """
    Fonction globale pour récupérer le prix actuel d'un produit à partir de son URL.
    Identifie automatiquement le site (Echrily ou Ouedkniss) et appelle la méthode appropriée.
    """
    if "echrily.com" in product_url:
        return scrape_echrily_price(product_url)

    # Pour Ouedkniss, on extrait l'identifiant de l'annonce à la fin de l'URL (ex: -d54060045)
    match = re.search(r"-d(\d+)", product_url)
    if match:
        ann_id = match.group(1)
        # On tente de récupérer le prix via l'API GraphQL (Instantane)
        item = get_announcement_by_id(ann_id)
        if item:
            price = clean_price(item.get("pricePreview"))
            if price > 0:
                media = item.get("defaultMedia") or {}
                image_url = media.get("mediaUrl", "")
                if image_url and image_url.startswith("//"): image_url = "https:" + image_url

                return {
                    "name": item.get("title", ""),
                    "price": price,
                    "url": product_url,
                    "image": image_url,
                    "site": "oued"
                }

    # Si GraphQL échoue pour Ouedkniss, on bascule sur la méthode de secours avec Selenium
    print(f"[Scraper] Fallback Selenium pour Ouedkniss")
    driver = None
    try:
        driver = get_driver()
        driver.get(product_url)
        # Attente que la page soit chargée
        WebDriverWait(driver, 20).until(EC.presence_of_element_located((By.TAG_NAME, "body")))

        # Recherche du titre de l'annonce sur la page à travers plusieurs sélecteurs CSS possibles
        name = ""
        for selector in ["h1.text-h5", "h1.text-h4", "h1"]:
            try:
                txt = driver.find_element(By.CSS_SELECTOR, selector).text.strip()
                if txt: name = txt; break
            except: continue
        
        if not name: name = driver.title

        # Recherche du prix
        price = 0
        
        # On extrait tout le texte visible du document HTML pour chercher des correspondances de prix
        body_text = driver.execute_script("return document.body.innerText || ''")
        
        # Recherche par sélecteurs CSS habituels de prix sur Ouedkniss
        for selector in ["div.text-no-wrap.mr-1", "div.text-no-wrap", "[class*='price']"]:
            try:
                elements = driver.find_elements(By.CSS_SELECTOR, selector)
                for el in elements:
                    p = clean_price(el.text)
                    # Filtre : un produit réel coûte généralement plus de 100 DA, évite d'extraire des numéros de téléphone
                    if p > 100:
                        price = p; break
                if price > 0: break
            except: continue

        if price == 0:
            raise ValueError("Prix introuvable")

        return {"name": name, "price": price, "url": product_url, "site": "oued"}

    except Exception as e:
        print(f"[Scraper Error] {e}")
        return None
    finally:
        if driver: driver.quit() # Fermeture du processus du navigateur en tâche de fond