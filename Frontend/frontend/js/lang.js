/* ============================================================
   lang.js — GESTION DES TRADUCTIONS (I18N)
   Ce fichier gère le passage entre le Français et l'Anglais.
   Toutes les chaînes de caractères visibles sont répertoriées ici.
   ============================================================ */

// Langue actuelle, récupérée du stockage local ou 'fr' par défaut
var currentLang = localStorage.getItem('trackly_lang') || 'fr';

// Dictionnaire des traductions
const TRANSLATIONS = {
  fr: {
    /* ── Navbar ── */
    'nav.features':    'Fonctionnalités',
    'nav.dashboard':   'Dashboard',
    'nav.history':     'Suivis',
    'nav.contact':     'Contact',
    'nav.signin':      'Se connecter',
    'nav.google':      'Google',

    /* ── Hero ── */
    'hero.badge':      'Lancé en 2026 · Algérie',
    'hero.title1':     'Surveillez les prix sur',
    'hero.title2':     'vos sites préférés en Algérie',
    'hero.sub':        'Trouvez les meilleures offres automatiquement. Définissez vos seuils de prix, recevez des alertes instantanées et ne ratez plus jamais une bonne affaire.',
    'hero.placeholder':'iPhone 14, Samsung S24, MacBook Air…',
    'hero.minprice':   'Min DA',
    'hero.maxprice':   'Max DA',
    'hero.site.all':   'Tous les sites',
    'hero.site.oued':  'Ouedkniss',
    'hero.site.echrily': 'Echrily',


    'hero.btn':        '⚡ Rechercher',
    'hero.stat1':      'RÉSULTATS TROUVÉS',
    'hero.stat2':      'SITES SUPPORTÉS',
    'hero.stat3':      'GRATUIT',

    /* ── Features ── */
    'feat.tag':        'Fonctionnalités',
    'feat.title':      'Tout ce dont vous avez besoin',
    'feat.sub':        'Un outil simple, puissant, conçu pour les acheteurs algériens.',
    'feat.soon':       'Soon…',
    'feat1.title':     'Suivi de produits',
    'feat1.desc':      'Suivez autant de produits que vous voulez. Définissez un seuil par produit et soyez alerté automatiquement.',
    'feat2.title':     'Alertes email',
    'feat2.desc':      'Recevez un email immédiatement dès que le prix passe sous votre seuil défini. Ne ratez plus aucune bonne affaire.',
    'feat3.title':     'Sync cloud temps réel',
    'feat3.desc':      'Données sauvegardées dans Firebase Firestore. Accédez à vos alertes depuis n\'importe quel appareil, toujours synchronisées.',
    'feat4.title':     'Sites supportés',
    'feat4.desc':      'Surveillance active sur les principales plateformes algériennes.',

    /* ── Dashboard ── */
    'dash.search.placeholder': 'Affiner la recherche…',
    'dash.filter.all':   'Tous',
    'dash.filter.oued':  'Ouedkniss',
    'dash.filter.echrily': 'Echrily',

    'dash.tag':          'Résultats',
    'dash.title':        'Recherchez un produit',
    'dash.sort':         'Trier :',
    'dash.sort.asc':     'Prix ↑',
    'dash.sort.desc':    'Prix ↓',
    'dash.sort.name':    'Nom A→Z',
    'dash.stat1':        'Résultats',
    'dash.stat2':        'Alertes actives',
    'dash.stat3':        'Seuils atteints',
    'dash.empty.title':  'Lancez une recherche',
    'dash.empty.sub':    'Tapez un nom de produit dans la barre de recherche pour voir les offres sur Ouedkniss et Echrily',
    'dash.badge.cloud':  'Cloud (connecté)',
    'dash.badge.local':  'Mode navigation (non connecté)',

    /* ── Tracked Products Section ── */
    'tracked.tag':   'Suivi',
    'tracked.title': 'Produits suivis',
    'tracked.sub':   'Retrouvez ici tous les produits que vous avez ajoutés au suivi.',

    /* ── Product card ── */
    'card.see':          'Voir l\'article',
    'card.track':        'Tracker',
    'card.tracked':      'Tracké ✓',
    'card.threshold':    'Seuil',
    'card.alert':        'Alerte',
    'card.alert.on':     'Activée ✓',
    'card.alert.off':    'Désactivée',
    'card.alert.sent':   'Alerte envoyée',
    'card.view':         'Voir l\'annonce',
    'card.edit':         'Modifier seuil',
    'card.delete':       'Supprimer',
    'card.noimage':      'Pas d\'image',

    /* ── Threshold Modal ── */
    'thresh.title':    'Définir votre seuil d\'alerte',
    'thresh.sub':      'Vous serez alerté par email quand le prix passe en dessous de ce seuil.',
    'thresh.product':  'Produit',
    'thresh.current':  'Prix actuel :',
    'thresh.label':    'Seuil d\'alerte (DA)',
    'thresh.placeholder': 'ex: 150 000',
    'thresh.hint':     'Entrez un montant inférieur au prix actuel',
    'thresh.cancel':   'Annuler',
    'thresh.confirm':  '🔔 Tracker ce produit',
    'thresh.note':     'Vous pouvez modifier ce seuil à tout moment depuis votre liste.',

    /* ── Banner ── */
    'banner.text':   '👋 Vous naviguez en mode invité',
    'banner.btn':    '🔐 Connectez-vous pour suivre des produits et recevoir des alertes',

    /* ── Auth modal ── */
    'auth.message.track':   '🔐 Créez un compte ou connectez-vous pour suivre des produits et recevoir des alertes.',
    'auth.login':           'Connexion',
    'auth.register':        'Inscription',
    'auth.google':          'Continuer avec Google',
    'auth.or':              'ou',
    'auth.email.lbl':       'Email',
    'auth.email.placeholder': 'vous@exemple.com',
    'auth.pw.lbl':          'Mot de passe',
    'auth.pw.placeholder':  'Min. 8 caractères',
    'auth.pw.confirm':      'Confirmer',
    'auth.name.lbl':        'Nom complet',
    'auth.name.placeholder':'Votre nom',
    'auth.forgot':          'Mot de passe oublié ?',
    'auth.btn.login':       'Se connecter',
    'auth.btn.register':    'Créer mon compte',
    'auth.no.account':      'Pas de compte ?',
    'auth.has.account':     'Déjà un compte ?',
    'auth.signup':          'S\'inscrire',
    'auth.signin':          'Se connecter',

    /* ── Forgot password ── */
    'forgot.title': 'Mot de passe oublié ?',
    'forgot.sub':   'Entrez votre email pour recevoir un lien de réinitialisation',
    'forgot.btn':   'Envoyer le lien',
    'forgot.back':  '← Retour à la connexion',

    /* ── Login required modal ── */
    'lrm.title':  'Connexion requise pour suivre ce produit',
    'lrm.sub':    'Pour recevoir des alertes quand le prix baisse, nous avons besoin de votre email.',
    'lrm.b1':     'Vos produits sauvegardés dans le cloud',
    'lrm.b2':     'Alertes par email en temps réel',
    'lrm.b3':     'Accès depuis n\'importe quel appareil',
    'lrm.google': 'Continuer avec Google',
    'lrm.email':  '📧 Utiliser un autre email',
    'lrm.skip':   'Continuer sans suivre',

    /* ── Alert popup ── */
    'alert.title': 'Prix en baisse !',
    'alert.sub':   'Le prix est passé sous votre seuil.',

    /* ── Footer ── */
    'footer.tagline': 'Votre assistant prix intelligent pour les achats en Algérie. Économisez plus, dépensez mieux.',
    'footer.product': 'Produit',
    'footer.sites':   'Sites supportés',
    'footer.soon':    '+ bientôt',
    'footer.help':    'Aide',
    'footer.how':     'Comment ça marche',
    'footer.contact': 'Contact',
    'footer.bug':     'Signaler un bug',
    'footer.copy':    '© 2026 Trackly — Tous droits réservés',
    'footer.made':    'Fait avec ♥ pour les acheteurs algériens 🇩🇿',

    /* ── Loader ── */
    'loader.default': 'Récupération du prix en cours…',

    /* ── Toast ── */
    'toast.mode':    'Mode navigation - Connectez-vous pour suivre des produits et recevoir des alertes',
    'toast.removed': 'Produit retiré du suivi',
    'toast.added':   'ajouté au suivi 🔔',

    /* ── Sync badge ── */
    'dash.badge.cloud': 'Cloud (connecté)',
    'dash.badge.local': 'Mode navigation (non connecté)',

    /* ── Delete Confirmation Modal ── */
    'delete.confirm.title': 'Supprimer le produit ?',
    'delete.confirm.sub':   'Êtes-vous sûr de vouloir retirer ce produit de votre liste de suivi ?',
    'delete.confirm.yes':   'Oui, supprimer',
    'delete.confirm.no':    'Non',
  },

  en: {
    /* ── Navbar ── */
    'nav.features':    'Features',
    'nav.dashboard':   'Dashboard',
    'nav.history':     'Tracked',
    'nav.contact':     'Contact',
    'nav.signin':      'Sign in',
    'nav.google':      'Google',

    /* ── Hero ── */
    'hero.badge':      'Launched in 2026 · Algeria',
    'hero.title1':     'Track prices on',
    'hero.title2':     'your favorite sites in Algeria',
    'hero.sub':        'Find the best deals automatically. Set your price thresholds, receive instant alerts and never miss a great deal again.',
    'hero.placeholder':'iPhone 14, Samsung S24, MacBook Air…',
    'hero.minprice':   'Min DA',
    'hero.maxprice':   'Max DA',
    'hero.site.all':   'All sites',
    'hero.site.oued':  'Ouedkniss',
    'hero.site.echrily': 'Echrily',


    'hero.btn':        '⚡ Search',
    'hero.stat1':      'RESULTS FOUND',
    'hero.stat2':      'SUPPORTED SITES',
    'hero.stat3':      'FREE',

    /* ── Features ── */
    'feat.tag':        'Features',
    'feat.title':      'Everything you need',
    'feat.sub':        'A simple, powerful tool built for Algerian shoppers.',
    'feat.soon':       'Soon…',
    'feat1.title':     'Product tracking',
    'feat1.desc':      'Track as many products as you want. Set a threshold per product and get alerted automatically.',
    'feat2.title':     'Email alerts',
    'feat2.desc':      'Get an email instantly when the price drops below your threshold. Never miss a deal again.',
    'feat3.title':     'Real-time cloud sync',
    'feat3.desc':      'Data saved in Firebase Firestore. Access your alerts from any device, always in sync.',
    'feat4.title':     'Supported sites',
    'feat4.desc':      'Active monitoring on Algeria\'s main e-commerce platforms.',

    /* ── Dashboard ── */
    'dash.search.placeholder': 'Refine search…',
    'dash.filter.all':   'All',
    'dash.filter.oued':  'Ouedkniss',
    'dash.filter.echrily': 'Echrily',

    'dash.tag':          'Results',
    'dash.title':        'Search for a product',
    'dash.sort':         'Sort:',
    'dash.sort.asc':     'Price ↑',
    'dash.sort.desc':    'Price ↓',
    'dash.sort.name':    'Name A→Z',
    'dash.stat1':        'Results',
    'dash.stat2':        'Active alerts',
    'dash.stat3':        'Thresholds hit',
    'dash.empty.title':  'Start a search',
    'dash.empty.sub':    'Type a product name in the search bar to see offers on Ouedkniss and Echrily',
    'dash.badge.cloud':  'Cloud (connected)',
    'dash.badge.local':  'Browse mode (not connected)',

    /* ── Tracked Products Section ── */
    'tracked.tag':   'Tracked',
    'tracked.title': 'Tracked Products',
    'tracked.sub':   'Find all the products you have added to your tracking list.',

    /* ── Product card ── */
    'card.see':          'View item',
    'card.track':        'Track',
    'card.tracked':      'Tracked ✓',
    'card.threshold':    'Threshold',
    'card.alert':        'Alert',
    'card.alert.on':     'Enabled ✓',
    'card.alert.off':    'Disabled',
    'card.alert.sent':   'Alert sent',
    'card.view':         'View listing',
    'card.edit':         'Edit threshold',
    'card.delete':       'Delete',
    'card.noimage':      'No image',

    /* ── Threshold Modal ── */
    'thresh.title':    'Set your alert threshold',
    'thresh.sub':      'You will be alerted by email when the price drops below this threshold.',
    'thresh.product':  'Product',
    'thresh.current':  'Current price:',
    'thresh.label':    'Alert threshold (DA)',
    'thresh.placeholder': 'e.g. 150 000',
    'thresh.hint':     'Enter an amount below the current price',
    'thresh.cancel':   'Cancel',
    'thresh.confirm':  '🔔 Track this product',
    'thresh.note':     'You can edit this threshold at any time from your list.',

    /* ── Banner ── */
    'banner.text':   '👋 You are browsing as a guest',
    'banner.btn':    '🔐 Sign in to track products and receive alerts',

    /* ── Auth modal ── */
    'auth.message.track':   '🔐 Create an account or sign in to track products and receive alerts.',
    'auth.login':           'Sign in',
    'auth.register':        'Sign up',
    'auth.google':          'Continue with Google',
    'auth.or':              'or',
    'auth.email.lbl':       'Email',
    'auth.email.placeholder': 'you@example.com',
    'auth.pw.lbl':          'Password',
    'auth.pw.placeholder':  'Min. 8 characters',
    'auth.pw.confirm':      'Confirm',
    'auth.name.lbl':        'Full name',
    'auth.name.placeholder':'Your name',
    'auth.forgot':          'Forgot password?',
    'auth.btn.login':       'Sign in',
    'auth.btn.register':    'Create account',
    'auth.no.account':      'No account?',
    'auth.has.account':     'Already have an account?',
    'auth.signup':          'Sign up',
    'auth.signin':          'Sign in',

    /* ── Forgot password ── */
    'forgot.title': 'Forgot password?',
    'forgot.sub':   'Enter your email to receive a reset link',
    'forgot.btn':   'Send reset link',
    'forgot.back':  '← Back to sign in',

    /* ── Login required modal ── */
    'lrm.title':  'Sign in required to track this product',
    'lrm.sub':    'To receive price drop alerts, we need your email.',
    'lrm.b1':     'Your products saved in the cloud',
    'lrm.b2':     'Real-time email alerts',
    'lrm.b3':     'Access from any device',
    'lrm.google': 'Continue with Google',
    'lrm.email':  '📧 Use another email',
    'lrm.skip':   'Continue without tracking',

    /* ── Alert popup ── */
    'alert.title': 'Price dropped!',
    'alert.sub':   'The price has gone below your threshold.',

    /* ── Footer ── */
    'footer.tagline': 'Your smart price assistant for shopping in Algeria. Save more, spend less.',
    'footer.product': 'Product',
    'footer.sites':   'Supported sites',
    'footer.soon':    '+ coming soon',
    'footer.help':    'Help',
    'footer.how':     'How it works',
    'footer.contact': 'Contact',
    'footer.bug':     'Report a bug',
    'footer.copy':    '© 2026 Trackly — All rights reserved',
    'footer.made':    'Made with ♥ for Algerian shoppers 🇩🇿',

    /* ── Loader ── */
    'loader.default': 'Fetching price…',

    /* ── Toast ── */
    'toast.mode':    'Browse mode - Sign in to track products and receive alerts',
    'toast.removed': 'Product removed from tracking',
    'toast.added':   'added to tracking 🔔',

    /* ── Delete Confirmation Modal ── */
    'delete.confirm.title': 'Remove product?',
    'delete.confirm.sub':   'Are you sure you want to stop tracking this product?',
    'delete.confirm.yes':   'Yes, delete',
    'delete.confirm.no':    'No',
  }
};

/**
 * Retourne la traduction associée à une clé.
 * @param {string} key - La clé de traduction (ex: 'nav.dashboard').
 */
function t(key) {
  return (TRANSLATIONS[currentLang] && TRANSLATIONS[currentLang][key])
    || (TRANSLATIONS['fr'] && TRANSLATIONS['fr'][key]) // Fallback vers le français
    || key; // Si rien n'est trouvé, on affiche la clé brute
}

/**
 * Parcourt le DOM et met à jour le texte de tous les éléments ayant l'attribut data-i18n.
 * C'est le coeur du système de traduction dynamique.
 */
function applyTranslations() {
  // Traduction des textes simples
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key  = el.getAttribute('data-i18n');
    const attr = el.getAttribute('data-i18n-attr');
    if (attr) {
      el.setAttribute(attr, t(key)); // Si un attribut spécifique est ciblé (ex: title)
    } else {
      el.textContent = t(key);
    }
  });

  // Traduction des placeholders des champs de saisie (inputs)
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    el.placeholder = t(el.getAttribute('data-i18n-placeholder'));
  });

  // Mise à jour visuelle des boutons de sélection de langue
  document.getElementById('langFR')?.classList.toggle('active', currentLang === 'fr');
  document.getElementById('langEN')?.classList.toggle('active', currentLang === 'en');

  // Mise à jour de la navbar (car elle est générée dynamiquement en JS)
  if (typeof renderNavAuth === 'function') renderNavAuth();

  // Mise à jour de la bannière invité
  if (document.getElementById('browsingBanner')) {
    if (typeof removeBrowsingBanner === 'function') removeBrowsingBanner();
    if (typeof showBrowsingMessage  === 'function') showBrowsingMessage();
  }

  // Met à jour l'attribut lang de la balise <html> pour le SEO
  document.documentElement.lang = currentLang;
}

/**
 * Change la langue active et rafraîchit l'interface.
 */
function setLang(lang) {
  currentLang = lang;
  localStorage.setItem('trackly_lang', lang);
  applyTranslations();
}

// Applique les traductions dès que la page est chargée
document.addEventListener('DOMContentLoaded', applyTranslations);