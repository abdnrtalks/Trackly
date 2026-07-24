/* ============================================================
   ui.js — ÉLÉMENTS DE L'INTERFACE UTILISATEUR
   Ce fichier gère les composants visuels transversaux : 
   notifications (toasts), écrans de chargement et barre de progression.
   ============================================================ */


/* ════════════════════════════════════════
   TOAST — NOTIFICATIONS ÉPHÉMÈRES
   ════════════════════════════════════════ */

/**
 * Affiche une petite notification flottante qui disparaît après quelques secondes.
 * @param {string} msg - Le texte à afficher.
 * @param {'success'|'error'|'info'} type - Le style visuel (vert pour succès, rouge pour erreur, bleu pour info).
 */
function toast(msg, type = 'info') {
  const container = document.getElementById('toastContainer');
  const icons = { success: '✓', error: '✕', info: 'i' };

  // Création de l'élément HTML du toast
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `
    <div class="toast-icon">${icons[type] || 'i'}</div>
    <div class="toast-msg">${msg}</div>
  `;

  container.appendChild(t);

  // Animation de sortie et suppression automatique
  setTimeout(() => {
    t.classList.add('fadeout');
    setTimeout(() => t.remove(), 300); // Laisse le temps à l'animation CSS de se terminer
  }, 3500);
}


/* ════════════════════════════════════════
   LOADER — ÉCRAN DE CHARGEMENT
   ════════════════════════════════════════ */

/**
 * Affiche un écran de chargement par-dessus l'interface.
 * Bloque les interactions utilisateur pendant une opération longue (ex: appel API).
 */
function showLoader(txt = 'Récupération du prix en cours…') {
  document.getElementById('loaderText').textContent = txt;
  document.getElementById('loader').classList.add('show');
}

/**
 * Cache l'écran de chargement.
 */
function hideLoader() {
  document.getElementById('loader').classList.remove('show');
}
