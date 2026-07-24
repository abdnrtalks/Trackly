import os
from typing import Any
import firebase_admin
from firebase_admin import credentials, firestore

# Initialisation de Firebase Admin SDK
# On vérifie si Firebase n'est pas déjà initialisé dans l'application pour éviter les erreurs de duplication.
if not firebase_admin._apps:
    # Récupération du chemin absolu du dossier Backend pour localiser la clé secrète
    base_dir = os.path.dirname(os.path.abspath(__file__))
    json_path = os.path.join(base_dir, "serviceAccountKey.json")
    
    # Chargement du certificat d'identification Firebase Admin
    cred = credentials.Certificate(json_path)
    firebase_admin.initialize_app(cred)

# Instanciation du client Firestore pour interagir avec la base de données NoSQL
db = firestore.client()
PRODUCTS_COLLECTION = "products"


def save_product(product_data):
    """
    Enregistre un nouveau produit dans la base de données Firestore sous la collection de l'utilisateur.
    Structure dans Firestore : users (collection) -> {userId} (document) -> products (sous-collection) -> {productId} (document)
    """
    user_id = product_data["user_id"]
    # Génère une référence de document unique vide dans la sous-collection "products" de l'utilisateur
    doc_ref = db.collection("users").document(user_id).collection(PRODUCTS_COLLECTION).document()

    # Structuration du document produit
    data = {
        "id":               doc_ref.id, # L'identifiant généré par Firestore
        "user_id":          product_data["user_id"],
        "user_email":       product_data.get("user_email", ""),
        "name":             product_data["name"],
        "url":              product_data["url"],
        "price":            int(product_data.get("price", 0)),
        "threshold":        int(product_data.get("threshold", 0)),
        "alert_on":         bool(product_data.get("alert_on", False)), # True si un seuil > 0 est défini
        "history":          product_data.get("history", []), # Historique des variations de prix
        "image":            product_data.get("image", ""),
        "site":             product_data.get("site", "oued"),
        "last_alert_sent":  False,  # Indique si un email d'alerte a déjà été envoyé pour la baisse actuelle
        "last_alert_price": None,  # Prix lors de la dernière alerte envoyée
    }

    # Enregistrement effectif dans Firestore
    doc_ref.set(data)
    return data


def get_products_by_user(user_id):
    """
    Récupère la liste de tous les produits suivis par un utilisateur spécifique.
    """
    docs = (
        db.collection("users").document(user_id).collection(PRODUCTS_COLLECTION)
        .stream()
    )
    products = []
    for doc in docs:
        item = doc.to_dict()
        # Sécurité de typage : on s'assure que le dictionnaire n'est pas None (document inexistant)
        if item is not None:
            if "id" not in item: 
                item["id"] = doc.id
            products.append(item)
    return products


def get_all_products():
    """
    Récupère l'ensemble des produits suivis par TOUS les utilisateurs du système.
    Utilise 'collection_group' pour interroger toutes les sous-collections nommées "products".
    """
    docs = db.collection_group(PRODUCTS_COLLECTION).stream()
    products = []
    for doc in docs:
        item = doc.to_dict()
        if item is not None:
            if "id" not in item: 
                item["id"] = doc.id
            products.append(item)
    return products


def find_product_by_url(user_id, url):
    """
    Recherche si un produit avec la même URL est déjà suivi par l'utilisateur.
    Évite les doublons de tracking pour un même compte.
    """
    docs = (
        db.collection("users").document(user_id).collection(PRODUCTS_COLLECTION)
        .where("url", "==", url)
        .limit(1)
        .stream()
    )
    for doc in docs:
        return doc.to_dict()
    return None


def delete_product_by_id(user_id, product_id):
    """
    Supprime un produit spécifique de la liste de suivi d'un utilisateur.
    """
    doc_ref = db.collection("users").document(user_id).collection(PRODUCTS_COLLECTION).document(str(product_id))
    doc = doc_ref.get()
    if not doc.exists: 
        return None
    data = doc.to_dict()
    # Double vérification de sécurité : s'assurer que le produit appartient bien à l'utilisateur
    if data and data.get("user_id") != user_id: 
        return None
    doc_ref.delete()
    return data


def update_product_threshold(user_id, product_id, new_threshold):
    """
    Met à jour le seuil d'alerte prix d'un produit et réactive le mécanisme d'alerte.
    """
    doc_ref = db.collection("users").document(user_id).collection(PRODUCTS_COLLECTION).document(str(product_id))
    doc = doc_ref.get()
    if not doc.exists: 
        return None
    data = doc.to_dict()
    if data and data.get("user_id") != user_id: 
        return None
        
    doc_ref.update({
        "threshold": int(new_threshold),
        "alert_on":  bool(new_threshold > 0),
        "last_alert_sent": False, # On réinitialise l'alerte pour permettre un nouvel envoi de mail
    })
    
    updated_snap = doc_ref.get()
    if not updated_snap.exists:
        return None
        
    updated = updated_snap.to_dict() or {}
    if "id" not in updated: 
        updated["id"] = product_id
    return updated


def update_product_price(product_id, new_price, user_id=None):
    """
    Met à jour le prix actuel d'un produit, l'ajoute à son historique, et détermine
    si le seuil d'alerte configuré par l'utilisateur a été franchi.
    
    Retourne le dictionnaire du produit mis à jour avec un indicateur caché '_alert_triggered'.
    """
    # Étape 1 : Récupération de la référence du document
    if user_id:
        doc_ref = db.collection("users").document(user_id).collection(PRODUCTS_COLLECTION).document(str(product_id))
    else:
        # Recherche globale par identifiant de produit (quand le scheduler met à jour les prix sans connaître l'utilisateur)
        # On évite collection_group().where("id") qui nécessite un index composite Firestore non créé.
        # À la place, on parcourt tous les documents de collection_group et on filtre manuellement.
        all_docs = db.collection_group(PRODUCTS_COLLECTION).stream()
        doc_ref = None
        for d in all_docs:
            item = d.to_dict()
            if item and str(item.get("id", "")) == str(product_id):
                doc_ref = d.reference
                break
        if doc_ref is None:
            return None
    
    # Cast en Any pour contourner les faux positifs de typage Awaitable de Pylance
    doc: Any = doc_ref.get()
    if not doc.exists: 
        return None

    data    = doc.to_dict() or {}
    
    # Étape 2 : Mise à jour de l'historique des prix (maximum 30 entrées)
    history = data.get("history", [])
    history.append(int(new_price))
    history = history[-30:] # Conserve uniquement les 30 derniers prix

    threshold       = int(data.get("threshold", 0) or 0)
    alert_on        = bool(data.get("alert_on", False))
    previous_price  = int(data.get("price", 0) or 0)
    last_alert_sent = bool(data.get("last_alert_sent", False))

    alert_triggered = False

    # Étape 3 : Logique de déclenchement d'alerte
    if alert_on and threshold > 0:
        # Conditions pour déclencher l'alerte :
        # - Le nouveau prix est inférieur ou égal au seuil défini par l'utilisateur.
        # - ET SOIT l'alerte n'a jamais été envoyée (last_alert_sent est False),
        #   SOIT le prix précédent était repassé au-dessus du seuil (ce qui signifie que le prix vient de re-baisser).
        if new_price <= threshold and (not last_alert_sent or previous_price > threshold):
            alert_triggered = True
            doc_ref.update({
                "price": int(new_price),
                "history": history,
                "last_alert_sent": True, # On verrouille pour éviter d'envoyer 50 mails par jour si le prix reste bas
                "last_alert_price": int(new_price),
            })
        elif new_price > threshold:
            # Si le prix remonte au-dessus du seuil, on déverrouille l'alerte pour les prochaines baisses
            doc_ref.update({
                "price": int(new_price),
                "history": history,
                "last_alert_sent": False,
            })
        else:
            # Le prix reste bas mais le mail a déjà été envoyé, on met à jour le prix sans renvoyer de mail
            doc_ref.update({"price": int(new_price), "history": history})
    else:
        # Les alertes ne sont pas activées pour ce produit
        doc_ref.update({"price": int(new_price), "history": history})

    # Étape 4 : Récupération et retour du document final mis à jour
    updated_snap: Any = doc_ref.get()
    updated = updated_snap.to_dict() if updated_snap.exists else None
    
    if updated is not None:
        # Injection temporaire de l'état du trigger pour informer le script appelant (scheduler ou API)
        updated["_alert_triggered"] = alert_triggered
        
    return updated