import os
import re
from flask import Flask, request, jsonify
from flask_cors import CORS

from scraper import search_ouedkniss, search_echrily, scrape_product_price
from models import (
    save_product, get_products_by_user, delete_product_by_id, 
    update_product_threshold, find_product_by_url, update_product_price
)
from notifications import send_alert_email
from firebase_admin import auth as firebase_auth

from concurrent.futures import ThreadPoolExecutor

# Initialisation du serveur web Flask
app = Flask(__name__)

# Activation du CORS (Cross-Origin Resource Sharing)
# Permet au site web (Frontend) de faire des requêtes API vers ce serveur (Backend)
# alors qu'ils tournent sur des ports ou des domaines différents.
CORS(app)

# Démarrage automatique du planificateur (Scheduler)
# On vérifie "WERKZEUG_RUN_MAIN" pour empêcher le planificateur de se lancer
# en double lorsque Flask redémarre automatiquement en mode debug (hot reload).
if os.environ.get("WERKZEUG_RUN_MAIN") == "true" or not app.debug:
    try:
        import scheduler
        print("[App] Scheduler chargé avec succès.")
    except ImportError:
        print("[App] Attention: scheduler.py non trouvé ou erreur d'importation.")


def verify_request_user():
    """
    Intercepteur de sécurité : vérifie le jeton d'authentification (JWT Token) de Firebase
    passé par le client (Frontend) dans les en-têtes HTTP de la requête.
    
    Retourne:
    - uid (str) : L'identifiant unique de l'utilisateur Firebase.
    - error_response (Response) : Une réponse JSON 401 si le token est manquant ou invalide.
    - status_code (int) : Le code d'état HTTP.
    """
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None, jsonify({"error": "No token provided"}), 401

    # Extrait la chaîne de caractères après 'Bearer '
    token = auth_header.split(" ")[1]
    try:
        # Décodage et vérification de la signature du token à l'aide de l'Admin SDK Firebase
        decoded_token = firebase_auth.verify_id_token(token)
        return decoded_token["uid"], None, 200
    except Exception as e:
        return None, jsonify({"error": f"Invalid token: {str(e)}"}), 401


@app.route("/search")
def search():
    """
    Route de recherche (ex: GET /search?q=iphone&site=all).
    Recherche un produit sur Ouedkniss, Echrily ou les deux, et retourne la liste des résultats.
    """
    query = request.args.get("q", "").strip()
    site = request.args.get("site", "all").lower()
    
    if not query:
        return jsonify([])

    results = []
    
    # Recherche sur Ouedkniss (via GraphQL API)
    if site == "oued" or site == "all":
        results.extend(search_ouedkniss(query))
        
    # Recherche sur Echrily (via scraping HTML)
    if site == "echrily" or site == "all":
        results.extend(search_echrily(query))

    return jsonify(results)


@app.route("/track", methods=["POST"])
def track():
    """
    Route pour démarrer le suivi d'un produit (ex: POST /track).
    Reçoit un objet JSON contenant les détails du produit et le seuil d'alerte.
    """
    # 1. Vérification de l'identité de l'utilisateur
    user_id, error_response, status = verify_request_user()
    if error_response:
        return error_response, status

    # 2. Lecture des paramètres envoyés dans le corps de la requête (JSON)
    data = request.get_json(silent=True) or {}
    product_url = (data.get("url") or "").strip()
    threshold = int(data.get("threshold", 0) or 0)
    name = (data.get("name") or "").strip()
    frontend_price = int(data.get("price", 0) or 0)
    user_email = (data.get("user_email") or "").strip()
    image = (data.get("image") or "").strip()
    site = (data.get("site") or "").strip()

    if not product_url:
        return jsonify({"error": "missing url"}), 400

    # 3. Vérification si l'utilisateur suit déjà cette URL exacte
    existing = find_product_by_url(user_id, product_url)
    if existing:
        return jsonify({"status": "already_tracked", "product": existing}), 200

    # 4. Si le nom ou le site du produit est manquant, on exécute une recherche rapide en ligne (Scraping)
    final_name = name
    final_site = site
    if not final_name or not final_site:
        try:
            scraped = scrape_product_price(product_url)
            if scraped:
                if not final_name: final_name = scraped.get("name")
                if not final_site: final_site = scraped.get("site")
        except: pass

    # 5. Préparation des données pour l'enregistrement
    product_data = {
        "user_id": user_id,
        "user_email": user_email,
        "name": final_name or "Produit",
        "url": product_url,
        "price": frontend_price,
        "threshold": threshold,
        "alert_on": bool(threshold > 0),
        "history": [frontend_price],
        "image": image,
        "site": final_site or "oued"
    }

    # 6. Sauvegarde du produit dans Firestore
    product = save_product(product_data)
    return jsonify({"status": "ok", "product": product})


@app.route("/products")
def products():
    """
    Route pour lister les produits suivis par l'utilisateur connecté (GET /products).
    """
    user_id, error_response, status = verify_request_user()
    if error_response: return error_response, status

    return jsonify(get_products_by_user(user_id))


@app.route("/products/<product_id>", methods=["DELETE"])
def delete_product(product_id):
    """
    Route pour supprimer un produit de la liste de suivi (DELETE /products/<id>).
    """
    user_id, error_response, status = verify_request_user()
    if error_response: return error_response, status

    res = delete_product_by_id(user_id, product_id)
    if res:
        return jsonify({"status": "deleted"})
    return jsonify({"error": "not found"}), 404


@app.route("/products/<product_id>", methods=["PUT"])
def update_threshold(product_id):
    """
    Route pour modifier le seuil d'alerte d'un produit existant (PUT /products/<id>).
    Reçoit un JSON { "threshold": 12000 }.
    """
    user_id, error_response, status = verify_request_user()
    if error_response: return error_response, status

    data = request.get_json()
    new_threshold = data.get("threshold")
    
    res = update_product_threshold(user_id, product_id, new_threshold)
    if res:
        return jsonify({"status": "updated", "product": res})
    return jsonify({"error": "not found"}), 404


@app.route("/refresh-my-prices", methods=["POST"])
def refresh_my_prices():
    """
    Route déclenchée manuellement par l'utilisateur (via le bouton "Update prices" du dashboard)
    pour forcer la mise à jour immédiate de tous ses prix.
    
    Parcourt ses produits, les scrape en parallèle, met à jour Firestore, et envoie un mail
    si une nouvelle baisse est détectée.
    """
    user_id, error_response, status = verify_request_user()
    if error_response: return error_response, status

    # Liste des produits suivis par l'utilisateur connecté
    products_list = get_products_by_user(user_id)
    
    def process_single_product(p):
        """
        Fonction de traitement asynchrone pour un seul produit.
        """
        p_id = p.get("id")
        p_url = p.get("url")
        p_name = p.get("name", "Produit")
        user_email = p.get("user_email")
        threshold = int(p.get("threshold", 0) or 0)

        if not p_id or not p_url: return None

        try:
            # Scraping du site
            scraped = scrape_product_price(p_url)
            if scraped and scraped.get("price", 0) > 0:
                new_price = scraped["price"]
                
                # Mise à jour dans Firestore et récupération de l'état
                updated = update_product_price(p_id, new_price, user_id=user_id)
                
                alert_sent = False
                # Si le prix franchit le seuil, on envoie le courriel
                if updated and updated.get("_alert_triggered"):
                    if user_email:
                        try:
                            send_alert_email(
                                to_email=user_email,
                                product_name=p_name,
                                current_price=new_price,
                                threshold=threshold,
                                product_url=p_url
                            )
                            alert_sent = True
                        except: pass
                return {"updated": True, "alert_sent": alert_sent}
        except Exception as e:
            print(f"Error refreshing {p_id}: {e}")
        return None

    # Utilisation d'un pool de 5 threads pour accélérer le processus de rafraîchissement
    # sans saturer le serveur (notamment si Selenium doit s'exécuter en secours)
    with ThreadPoolExecutor(max_workers=5) as executor:
        results = list(executor.map(process_single_product, products_list))

    # Calcul des statistiques de mise à jour pour le retour API
    updated_count = sum(1 for r in results if r and r.get("updated"))
    alerts_sent = sum(1 for r in results if r and r.get("alert_sent"))

    return jsonify({
        "status": "ok",
        "updated": updated_count,
        "alerts_sent": alerts_sent
    })


# Point de démarrage du serveur de développement local Flask
if __name__ == "__main__":
    app.run(debug=True, port=5000)