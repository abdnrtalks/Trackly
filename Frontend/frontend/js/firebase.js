// Variables globales pour gérer l'état de l'application
var products              = []; // Liste des produits suivis..
var currentUser           = null; // Utilisateur actuellement connecté (Firebase Auth)..
var firestoreUnsubscribe  = null; // Fonction pour arrêter l'écoute en temps réel de Firestore
var firebaseReady         = false; // Indicateur que Firebase est bien chargé


/**
 * Attend que le SDK Firebase soit prêt avant d'exécuter un callback.
 * Firebase étant chargé via un script module dans le HTML, on vérifie périodiquement sa présence.
 */
function waitFirebase(cb, tries = 0) {
  if (window._firebaseAuth && window._fbFns) {
    firebaseReady = true;
    cb();
  } else if (tries < 40) {
    setTimeout(() => waitFirebase(cb, tries + 1), 100);
  } else {
    console.warn('Firebase not configured — demo mode');
    cb();
  }
}

/**
 * Gère le changement d'état de l'authentification (connexion/déconnexion).
 * Appelé automatiquement par Firebase via le script dans index.html.
 * update the navbar, load products, show/hide the guest banner.
 */
window._onAuthChange = function(user) {
  if (user && !user.emailVerified) {
    window._fbFns.signOut(window._firebaseAuth);
    toast('Votre email n\'est pas encore vérifié. Consultez votre boîte mail.', 'error');
    return;
  }
  currentUser = user;
  renderNavAuth(); // Met à jour l'affichage de la barre de navigation

  // Si on change d'utilisateur, on arrête l'écoute précédente sur Firestore
  if (firestoreUnsubscribe) {
    firestoreUnsubscribe();
    firestoreUnsubscribe = null;
  }

  if (user) {
    // Utilisateur connecté
    loadTrackedProductsFromBackend(); // Charge les produits depuis l'API Python
    updateSyncBadge(true); // Affiche le badge "Cloud"

    // Gestion du message de bienvenue
    const pendingProduct = sessionStorage.getItem('pendingProduct');
    if (pendingProduct) {
      sessionStorage.removeItem('pendingProduct');
    } else {
      toast(`${currentLang === 'en' ? 'Welcome' : 'Bienvenue'}, ${user.displayName || user.email} 👋`, 'success');
    }

    updateQuickStats();
    removeBrowsingBanner();

  } else {
    // Utilisateur déconnecté
    products = [];
    clearTrackedProductsSection();
    updateQuickStats();//
    updateSyncBadge(false); // Affiche le badge "Mode navigation"
    showBrowsingMessage(); // Affiche la bannière d'invitation à se connecter
  }
};

/**
 * Affiche une bannière demende l'utilisateur à se connecter.
 */
function showBrowsingMessage() {
  removeBrowsingBanner();
  const banner = document.createElement('div');
  banner.className = 'browsing-banner';
  banner.id = 'browsingBanner';
  banner.innerHTML = `
    <div class="banner-content">
      <span data-i18n="banner.text">${t('banner.text')}</span>
      <button onclick="openAuthModal()" class="banner-login-btn" data-i18n="banner.btn">
        ${t('banner.btn')}
      </button>
    </div>
  `;
  const nav = document.querySelector('nav');
  nav.parentNode.insertBefore(banner, nav.nextSibling);
}

/**
 * Supprime la bannière de navigation invité.
 */
function removeBrowsingBanner() {
  const banner = document.getElementById('browsingBanner');
  if (banner) banner.remove();
}


/**
 * Synchronise les produits suivis avec Firestore en temps réel. '/(automatique update)
 */
function syncFromFirestore(uid) {
  if (!firebaseReady || !window._fbFns) return;
  const { collection, onSnapshot, orderBy, query } = window._fbFns;
  const db = window._firebaseDB;
  
  // Requête vers la sous-collection 'products' de l'utilisateur
  const q = query(collection(db, `users/${uid}/products`), orderBy('addedAt', 'desc'));
  
  // Écoute les modifications dans la base de données
  firestoreUnsubscribe = onSnapshot(q, (snap) => {
    products = snap.docs.map(d => ({ ...d.data(), id: d.id }));
    if (!searchQuery) showAllProducts();
    updateQuickStats();
  }, (err) => {
    console.error('Firestore error:', err);
    showAllProducts();
    updateQuickStats();
  });
}



/**
 * Met à jour le badge de synchronisation (Nuage vs Localisation).
 */
function updateSyncBadge(cloud) {
  const b = document.getElementById('syncBadge');
  if (!b) return;
  if (cloud) {
    b.className = 'sync-badge cloud';
    b.innerHTML = `<svg viewBox="0 0 24 24"><path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z"/></svg> ${t('dash.badge.cloud')}`;
  } else {
    b.className = 'sync-badge local';
    b.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/></svg> ${t('dash.badge.local')}`;
  }
}