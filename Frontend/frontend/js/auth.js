/* ============================================================
   auth.js — GESTION DE L'AUTHENTIFICATION
   Ce fichier gère tout ce qui concerne l'utilisateur : 
   connexion, inscription, profil et menus déroulants.
   ============================================================ */

/**
 * Fermeture automatique du menu utilisateur si on clique en vide
 */
document.addEventListener('click', function(e) {
  if (!e.target.closest('.user-avatar-wrap')) closeUserDropdown();
});


/**
 * Met à jour dynamiquement la barre de navigation selon l'état de l'utilisateur.
 * Affiche soit le bouton de connexion, soit l'avatar de l'utilisateur.
 */
function renderNavAuth() {
  const navRight = document.getElementById('navRight');
  const themeBtn = navRight.querySelector('.theme-btn');

  // On nettoie les éléments d'authentification précédents pour éviter les doublons
  navRight.querySelectorAll('[data-auth]').forEach(el => el.remove());

  if (currentUser) {
    // Si l'utilisateur est connecté, on crée son avatar et son menu déroulant
    const initials = (currentUser.displayName || currentUser.email || '?')[0].toUpperCase();
    const photoURL  = currentUser.photoURL;

    const wrap = document.createElement('div');
    wrap.className = 'user-avatar-wrap';
    wrap.setAttribute('data-auth', '');
    wrap.innerHTML = `
      <button class="user-avatar-btn" onclick="toggleUserDropdown(this.parentElement)">
        ${photoURL
          ? `<img class="avatar-img" src="${photoURL}" alt="avatar">`
          : `<div class="avatar-initials">${initials}</div>`}
        <span class="avatar-name">${currentUser.displayName || currentUser.email.split('@')[0]}</span>
        <svg class="avatar-chevron" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5z"/></svg>
      </button>
      <div class="user-dropdown">
        <div class="user-dropdown-header">
          <div class="user-dropdown-name">${currentUser.displayName || 'Utilisateur'}</div>
          <div class="user-dropdown-email">${currentUser.email}</div>
        </div>
        <button class="dropdown-item" onclick="closeUserDropdown();document.getElementById('dashboard').scrollIntoView({behavior:'smooth'})">
          <svg viewBox="0 0 24 24"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/></svg>
          Mon dashboard
        </button>
        <div class="dropdown-divider"></div>
        <button class="dropdown-item danger" onclick="logoutUser()">
          <svg viewBox="0 0 24 24"><path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/></svg>
          Se déconnecter
        </button>
      </div>`;

    navRight.insertBefore(wrap, themeBtn.nextSibling);

  } else {
    // Si l'utilisateur est déconnecté, on affiche le bouton "Se connecter"
    const e = document.createElement('button');
    e.className = 'btn-signin-email';
    e.setAttribute('data-auth', '');
    e.textContent = t('nav.signin');
    e.onclick = openAuthModal;
    navRight.insertBefore(e, themeBtn.nextSibling);
  }
}

/** Bascule l'affichage du menu déroulant de l'utilisateur. */
function toggleUserDropdown(wrap) { wrap.classList.toggle('open'); }

/** Ferme tous les menus déroulants d'utilisateurs ouverts. */
function closeUserDropdown() {
  document.querySelectorAll('.user-avatar-wrap').forEach(w => w.classList.remove('open'));
}


/* ════════════════════════════════════════
   MODAL AUTH (Connexion / Inscription)
   ════════════════════════════════════════ */

/** Ouvre la fenêtre d'authentification. */
function openAuthModal(defaultTab = 'login', context = null) {

  const tab = (typeof defaultTab === 'string') ? defaultTab : 'login';
  //swich
  document.getElementById('authOverlay').classList.add('show');
  if (typeof closeLoginModal === 'function') closeLoginModal();
  
  switchAuthTab(tab);

  const msgEl = document.getElementById('authCustomMessage');
  if (msgEl) {
    if (context === 'track_product') {
      msgEl.style.display = 'flex';
      if (typeof t === 'function') {
        msgEl.textContent = t('auth.message.track');
      } else {
        msgEl.textContent = '🔐 Créez un compte ou connectez-vous pour suivre des produits et recevoir des alertes.';
      }
    } else {
      msgEl.style.display = 'none';
      msgEl.textContent = '';
    }
  }
}

/** Ferme la fenêtre d'authentification. */
function closeAuthModal() {
  document.getElementById('authOverlay').classList.remove('show');
  clearAuthErrors();
  
  const msgEl = document.getElementById('authCustomMessage');
  if (msgEl) {
    msgEl.style.display = 'none';
    msgEl.textContent = '';
  }
}

/** Ferme la modal si on clique sur l'overlay (fond sombre). */
document.getElementById('authOverlay').addEventListener('click', function(e) {
  if (e.target === this) closeAuthModal();
});

/** Alterne entre l'onglet "Connexion" et "Inscription". */
function switchAuthTab(tab) {
  document.getElementById('tabLogin').classList.toggle('active', tab === 'login');
  document.getElementById('tabRegister').classList.toggle('active', tab === 'register');
  document.getElementById('loginPanel').classList.toggle('active', tab === 'login');
  document.getElementById('registerPanel').classList.toggle('active', tab === 'register');
  clearAuthErrors();
}

/** Efface tous les messages d'erreur et les bordures rouges du formulaire. */
function clearAuthErrors() {
  document.querySelectorAll('.field-error').forEach(el => { el.textContent = ''; el.classList.remove('show'); });
  document.querySelectorAll('.form-input').forEach(el => el.classList.remove('error'));
}

/** Affiche un message d'erreur sous un champ spécifique. */
function showFieldError(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.classList.add('show'); }
}

/** Applique un style d'erreur (bordure rouge) à un champ. */
function markError(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('error');
}


/**
 * Calcule et affiche visuellement la force du mot de passe.
 * Score basé sur la longueur, les majuscules, les chiffres et caractères spéciaux.
 */
function checkPwStrength(pw) {
  const bar = document.getElementById('pwStrengthBar');
  if (!bar) return;
  let score = 0;
  if (pw.length >= 8)          score++;
  if (/[A-Z]/.test(pw))        score++;
  if (/[0-9]/.test(pw))        score++;
  if (/[^a-zA-Z0-9]/.test(pw)) score++;
  bar.style.width      = (score / 4 * 100) + '%';
  bar.style.background = ['#f87171', '#f59e0b', '#3b82f6', '#10b981'][score - 1] || 'transparent';
}


/* ════════════════════════════════════════
   MÉTHODES DE CONNEXION
   ════════════════════════════════════════ */

/**
 * Connexion via Google (Popup Firebase).
 */
async function signInWithGoogle() {
  if (!firebaseReady) {
    toast('Firebase non configuré — mode démo actif', 'info');
    return;
  }
  try {
    showLoader('Connexion Google…');
    await window._fbFns.signInWithPopup(window._firebaseAuth, window._googleProvider);
    closeAuthModal();
  } catch (e) {
    toast(mapAuthError(e.code), 'error');
  } finally {
    hideLoader();
  }
}

/**
 * Version spécifique pour le bouton de "retry" dans la modal de blocage.
 */
async function signInWithGoogleAndRetry() {
  if (!firebaseReady) {
    toast('Service de connexion temporairement indisponible', 'error');
    return;
  }
  try {
    showLoader('Connexion Google en cours...');
    await window._fbFns.signInWithPopup(window._firebaseAuth, window._googleProvider);
    closeLoginModal();
  } catch (e) {
    toast(mapAuthError(e.code), 'error');
  } finally {
    hideLoader();
  }
}

/**
 * Connexion classique par Email et Mot de passe.
 */
async function loginEmail() {
  clearAuthErrors();
  const email = document.getElementById('loginEmail').value.trim();
  const pw    = document.getElementById('loginPassword').value;
  let valid   = true;

  // Validation basique côté client
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showFieldError('loginEmailErr', 'Email invalide'); markError('loginEmail'); valid = false;
  }
  if (pw.length < 6) {
    showFieldError('loginPasswordErr', 'Mot de passe trop court'); markError('loginPassword'); valid = false;
  }
  if (!valid) return;

  if (!firebaseReady) {
    toast('Firebase non configuré — mode démo actif', 'info');
    closeAuthModal();
    return;
  }

  const btn = document.getElementById('btnLogin');
  btn.classList.add('loading');
  btn.disabled = true;

  try {
    const userCredential = await window._fbFns.signInWithEmailAndPassword(window._firebaseAuth, email, pw);
    if (!userCredential.user.emailVerified) {
      await window._fbFns.signOut(window._firebaseAuth);
      toast('Email non vérifié. Consultez votre boîte mail.', 'error');
      return;
    }
    closeAuthModal();
  } catch (e) {
    toast(mapAuthError(e.code), 'error');
    if (['auth/user-not-found', 'auth/invalid-email'].includes(e.code)) markError('loginEmail');
    if (e.code === 'auth/wrong-password') markError('loginPassword');
  } finally {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}


/**
 * Inscription d'un nouvel utilisateur.
 */
async function registerEmail() {
  clearAuthErrors();
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const pw    = document.getElementById('regPassword').value;
  const pwc   = document.getElementById('regPasswordConfirm').value;
  let valid   = true;

  if (name.length < 2)  { showFieldError('regNameErr', 'Nom requis (min 2 car.)'); markError('regName'); valid = false; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showFieldError('regEmailErr', 'Email invalide'); markError('regEmail'); valid = false; }
  if (pw.length < 8)    { showFieldError('regPasswordErr', 'Minimum 8 caractères'); markError('regPassword'); valid = false; }
  if (pw !== pwc)       { showFieldError('regPasswordConfirmErr', 'Mots de passe différents'); markError('regPasswordConfirm'); valid = false; }
  if (!valid) return;

  if (!firebaseReady) {
    toast('Firebase non configuré — mode démo actif', 'info');
    closeAuthModal();
    return;
  }

  const btn = document.getElementById('btnRegister');
  btn.classList.add('loading');
  btn.disabled = true;

  try {
    // Création du compte Firebase
    const cred = await window._fbFns.createUserWithEmailAndPassword(window._firebaseAuth, email, pw);
    // Mise à jour du nom de profil car createUserWithEmailAndPassword ne le prend pas en charge directement
    await window._fbFns.updateProfile(cred.user, { displayName: name });
    
    // Send email verification
    const { sendEmailVerification } = window._fbFns;
    await sendEmailVerification(cred.user);
    toast('Un email de vérification a été envoyé à ' + email, 'info');

    // Immediately sign the user out and close the modal so they cannot use the app before verifying
    await window._fbFns.signOut(window._firebaseAuth);
    closeAuthModal();
    toast('Vérifiez votre boîte mail puis reconnectez-vous', 'info');
  } catch (e) {
    toast(mapAuthError(e.code), 'error');
    if (e.code === 'auth/email-already-in-use') {
      showFieldError('regEmailErr', 'Email déjà utilisé');
      markError('regEmail');
    }
  } finally {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}


/**
 * Déconnexion de l'utilisateur.
 */
async function logoutUser() {
  try {
    showLoader('Déconnexion...');
    await window._fbFns.signOut(window._firebaseAuth);
    // On recharge la page pour réinitialiser tout l'état de l'application
    window.location.reload();
  } catch (e) {
    console.error(e);
    toast('Erreur lors de la déconnexion', 'error');
  } finally {
    hideLoader();
  }
}


/**
 * Traduction des codes d'erreur techniques de Firebase en messages lisibles par l'humain.
 */
function mapAuthError(code) {
  const map = {
    'auth/user-not-found':        'Aucun compte avec cet email',
    'auth/wrong-password':        'Mot de passe incorrect',
    'auth/email-already-in-use':  'Email déjà utilisé',
    'auth/weak-password':         'Mot de passe trop faible',
    'auth/invalid-email':         'Email invalide',
    'auth/popup-closed-by-user':  'Fenêtre fermée avant la connexion',
    'auth/network-request-failed':'Erreur réseau, réessayez',
    'auth/too-many-requests':     'Trop de tentatives, réessayez plus tard',
    'auth/invalid-credential':    'Identifiants incorrects',
  };
  return map[code] || `Erreur : ${code}`;
}


/* ════════════════════════════════════════
   MOT DE PASSE OUBLIÉ
   ════════════════════════════════════════ */

/** Affiche la modal de récupération de mot de passe. */
function showForgotPassword() {
  closeAuthModal();
  document.getElementById('forgotPasswordOverlay').classList.add('show');
  clearResetErrors();
}

/** Ferme la modal de récupération de mot de passe. */
function closeForgotPasswordModal() {
  document.getElementById('forgotPasswordOverlay').classList.remove('show');
  clearResetErrors();
}

/** Efface les erreurs du formulaire de récupération. */
function clearResetErrors() {
  const errEl   = document.getElementById('resetEmailErr');
  const inputEl = document.getElementById('resetEmail');
  if (errEl)   { errEl.textContent = ''; errEl.classList.remove('show'); }
  if (inputEl)   inputEl.classList.remove('error');
}

/**
 * Envoie un email de réinitialisation de mot de passe via Firebase.
 */
async function sendPasswordReset() {
  clearResetErrors();
  const email = document.getElementById('resetEmail').value.trim();

  if (!email) {
    showFieldError('resetEmailErr', 'Veuillez entrer votre email');
    markError('resetEmail');
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showFieldError('resetEmailErr', 'Email invalide');
    markError('resetEmail');
    return;
  }
  if (!firebaseReady || !window._fbFns) {
    toast('Service de réinitialisation temporairement indisponible', 'error');
    return;
  }

  const btn = document.getElementById('btnResetPassword');
  btn.classList.add('loading');
  btn.disabled = true;

  try {
    await window._fbFns.sendPasswordResetEmail(window._firebaseAuth, email);
    toast(`Lien de réinitialisation envoyé à ${email}`, 'success');
    closeForgotPasswordModal();
  } catch (e) {
    console.error('Password reset error:', e);
    switch(e.code) {
      case 'auth/user-not-found':
        showFieldError('resetEmailErr', 'Aucun compte associé à cet email');
        markError('resetEmail');
        break;
      case 'auth/invalid-email':
        showFieldError('resetEmailErr', 'Email invalide');
        markError('resetEmail');
        break;
      default:
        toast('Erreur lors de l\'envoi du lien', 'error');
    }
  } finally {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}

/**
 * Renvoyer l'email de vérification à l'utilisateur.
 */
async function resendVerificationEmail() {
  const email = document.getElementById('loginEmail').value.trim();
  const pw = document.getElementById('loginPassword').value;
  if (!email || !pw) {
    toast('Entrez votre email et mot de passe pour renvoyer le lien', 'error');
    return;
  }
  try {
    const cred = await window._fbFns.signInWithEmailAndPassword(window._firebaseAuth, email, pw);
    if (!cred.user.emailVerified) {
      const { sendEmailVerification } = window._fbFns;
      await sendEmailVerification(cred.user);
      toast('Email de vérification renvoyé à ' + email, 'success');
    } else {
      toast('Votre email est déjà vérifié', 'info');
    }
    await window._fbFns.signOut(window._firebaseAuth);
  } catch(e) {
    toast(mapAuthError(e.code), 'error');
  }
}