from apscheduler.schedulers.background import BackgroundScheduler
from scraper import scrape_product_price
from models import get_all_products, update_product_price
from notifications import send_alert_email

from concurrent.futures import ThreadPoolExecutor

# ─────────────────────────────────────────
# Initialisation du planificateur (Scheduler)
# ─────────────────────────────────────────
# BackgroundScheduler s'exécute dans un thread d'arrière-plan autonome.
# Cela permet d'exécuter des tâches périodiques sans interrompre ou ralentir
# le thread principal qui gère les requêtes HTTP de Flask.
# Le fuseau horaire "Africa/Algiers" est configuré pour correspondre à l'heure locale en Algérie.
scheduler = BackgroundScheduler(timezone="Africa/Algiers")


def job_scrape_all():
    """
    Tâche planifiée exécutée périodiquement (toutes les 8 heures).
    Cette tâche :
    1. Récupère tous les produits enregistrés dans la base de données Firestore.
    2. Exécute le scraper en parallèle pour récupérer le dernier prix en ligne de chaque produit.
    3. Met à jour la base de données et envoie des mails d'alerte si le prix baisse sous le seuil choisi.
    """
    print("[Cron] Mise à jour globale des prix en cours...")

    # Récupération de l'ensemble des documents de la collection "products" (tous utilisateurs confondus)
    products = get_all_products()

    def process_product(product):
        """
        Fonction utilitaire interne pour traiter un seul produit.
        Cette fonction sera exécutée de manière concurrente par un pool de threads.
        """
        product_id   = product.get("id")
        product_url  = product.get("url")
        product_name = product.get("name", "Produit")
        threshold    = int(product.get("threshold", 0) or 0)
        user_email   = product.get("user_email", "")

        # Si le produit n'a pas d'identifiant ou d'URL valide, on passe
        if not product_id or not product_url:
            return

        try:
            # Étape 1 : Appel du scraper pour récupérer le prix actuel sur la page
            scraped   = scrape_product_price(product_url)
            
            if scraped:
                new_price = scraped.get("price", 0)
            else:
                new_price = 0

            # Étape 2 : Si un prix valide (> 0) a été trouvé, on met à jour la base de données
            if new_price > 0:
                # Met à jour le prix actuel et l'historique dans Firestore.
                # update_product_price() calcule également si le seuil d'alerte vient d'être franchi.
                updated = update_product_price(product_id, new_price)
                print(f"✅ Mis à jour : {product_name} → {new_price} DA")

                # Étape 3 : Si le seuil d'alerte est franchi, on déclenche l'envoi de l'email
                if updated and updated.get("_alert_triggered"):
                    print(f"🚨 ALERTE : {product_name} sous le seuil ({threshold} DA). Prix actuel : {new_price} DA")
                    if user_email:
                        try:
                            # Appel de la fonction SMTP pour notifier l'utilisateur
                            send_alert_email(
                                to_email=user_email,
                                product_name=product_name,
                                current_price=new_price,
                                threshold=threshold,
                                product_url=product_url,
                            )
                            print(f"📧 Email envoyé à {user_email}")
                        except Exception as email_error:
                            print(f"❌ Erreur email pour {product_name} : {email_error}")
            else:
                print(f"⚠️ Prix invalide pour : {product_name}")

        except Exception as e:
            # Gestion d'erreur spécifique pour éviter de polluer les logs si le produit n'est plus en vente
            if "Impossible de trouver le prix" in str(e):
                print(f"⚠️ Ignoré (pas de prix) : {product_name}")
            else:
                print(f"❌ Erreur mise à jour {product_name} : {e}")

    # Utilisation d'un ThreadPoolExecutor pour exécuter le scraping de manière asynchrone et concurrente.
    # Faire des requêtes HTTP (scraping) est une tâche bloquante (I/O Bound).
    # En parallélisant avec 10 threads de travail (workers), on met à jour 10 produits en même temps,
    # ce qui réduit drastiquement le temps total d'exécution du script (divisé par 10).
    with ThreadPoolExecutor(max_workers=10) as executor:
        executor.map(process_product, products)



# Ajout du job au planificateur d'arrière-plan.
# "interval" : Le job s'exécute de manière répétée à intervalle régulier.
# hours=8 : Exécution toutes les 8 heures.
# id="scrape_all" : Identifiant unique pour suivre, modifier ou supprimer le job si nécessaire.
scheduler.add_job(job_scrape_all, "interval", hours=8, id="scrape_all")

# Démarrage effectif du cycle de planification des tâches
scheduler.start()

# Si ce fichier est exécuté directement (ex: python scheduler.py),
# on lance une boucle infinie pour maintenir le script en vie et tester le scheduler.
if __name__ == "__main__":
    import time
    print("[Scheduler] Le planificateur a démarré. (Appuyez sur Ctrl+C pour arrêter)")
    try:
        while True:
            time.sleep(1)
    except (KeyboardInterrupt, SystemExit):
        scheduler.shutdown()
        print("[Scheduler] Arrêté.")
