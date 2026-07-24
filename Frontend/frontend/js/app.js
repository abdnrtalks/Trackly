/* ============================================================
   app.js — POINT D'ENTRÉE DE L'APPLICATION
   Ce fichier initialise les composants principaux au chargement
   et gère les interactions visuelles globales (thème, animations).
   ============================================================ */

// État du thème (sombre par défaut)
let isDark = false;

/**
 * Bascule entre le mode sombre et le mode clair.
 */
function toggleTheme() {
  isDark = !isDark;
  document.body.classList.toggle('light-mode', !isDark);
  const icon = document.getElementById('themeIcon');
  
  // Mise à jour de l'icône SVG (Lune vs Soleil)
  icon.innerHTML = isDark
    ? '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
    : '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';
}

/**
 * Initialise l'effet de révélation au scroll (Scroll Reveal).
 * Utilise l'API IntersectionObserver pour plus de performance.
 */
function initReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      // Si l'élément devient visible à l'écran, on lui ajoute la classe 'visible'
      if (entry.isIntersecting) entry.target.classList.add('visible');
    });
  }, { threshold: 0.12 }); // Déclenchement quand 12% de l'élément est visible

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

/**
 * Bloc principal exécuté une fois que le DOM est complètement chargé.
 */
document.addEventListener('DOMContentLoaded', () => {

  // 1. Initialise les boutons de connexion/profil dans la navbar
  renderNavAuth();

  // 2. Tente de charger les produits suivis
  if (currentUser) {
    loadTrackedProductsFromBackend();
  } else {
    clearTrackedProductsSection();
  }

  // Affiche le message de bienvenue/navigation invité
  showBrowsingMessage();

  // 3. Attend que Firebase soit prêt pour gérer l'auth en arrière-plan
  waitFirebase(() => {
    // Le callback _onAuthChange (dans firebase.js) prendra le relais
  });

  // 4. Active les animations au scroll
  initReveal();


  // 6. Gestion globale du clavier (fermeture des modals avec Echap)
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeAuthModal();
      closeUserDropdown();
      closeLoginModal();
    }
  });

});
