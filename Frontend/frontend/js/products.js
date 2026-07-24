/* ============================================================
   products.js — GESTION DES PRODUITS ET RECHERCHE
   Ce fichier contient toute la logique pour rechercher des produits,
   les afficher, et gérer le suivi des prix (tracking).
   ============================================================ */

// URL de base de l'API Backend
const API_BASE = window.API_BASE || 'http://127.0.0.1:5000';


/**
 * Sécurise une chaîne de caractères en échappant les caractères HTML.
 * Empêche les failles XSS lors de l'insertion de texte dynamique.
 */
function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}


/* ── État global de la recherche ── */
let searchQuery   = ''; // Mot-clé actuel
let searchSite    = 'all'; // Site filtré (Ouedkniss par défaut)
let sortOrder     = 'price-asc'; // Ordre de tri (Prix croissant par défaut)
let searchResults = []; // Résultats de la dernière recherche API
let priceMin      = null; // Filtre prix minimum
let priceMax      = null; // Filtre prix maximum






/* ════════════════════════════════════════
   LOGIQUE DE RECHERCHE
   ════════════════════════════════════════ */

/**
 * Déclenchée lors du clic sur le bouton de recherche de la page d'accueil (Hero).
 */
async function heroSearch() {
  const q      = (document.getElementById('heroSearch')   || {}).value || '';
  const site   = (document.getElementById('heroSite')     || {}).value || 'all';
  const minVal = (document.getElementById('heroPriceMin') || {}).value;
  const maxVal = (document.getElementById('heroPriceMax') || {}).value;
  //get

  searchQuery = q.trim();
  searchSite  = site;
  priceMin    = minVal !== '' ? parseInt(minVal, 10) : null;
  priceMax    = maxVal !== '' ? parseInt(maxVal, 10) : null;

  // Met à jour le champ de recherche du dashboard pour rester synchronisé
  const dashInput = document.getElementById('dashSearch');
  if (dashInput) dashInput.value = searchQuery;

  // Scroll fluide vers la section dashboard pour voir les résultats
  document.getElementById('dashboard').scrollIntoView({ behavior: 'smooth' });
  await runSearch();
  return false;
}

/**
 * Recherche en temps réel appelée à chaque modification du champ dans le dashboard.
 */
async function liveSearch(val) {
  searchQuery = val;
  await runSearch();
  return false;
}

/** Filtre par site. */
async function setSearchSite(site, el) {
  searchSite = site;
  document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
  if (el) el.classList.add('active');
  await runSearch();
  return false;
}

/** Change l'ordre de tri. */
async function setSortOrder(order, el) {
  sortOrder = order;
  document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');
  await runSearch();
  return false;
}

/**
 * Exécute la requête de recherche vers l'API Backend.
 */
async function runSearch() {
  const q = searchQuery.trim();

  // Si le champ est vide, on vide les résultats
  if (!q) {
    showAllProducts();
    return;
  }

  showLoader('Recherche en cours...');

  try {
    // Appel à la route /search du backend Python GET
    const res  = await fetch(`${API_BASE}/search?q=${encodeURIComponent(q)}&site=${searchSite}`);
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Erreur serveur (${res.status})`);
    }
    const data = await res.json();
    
    // Transformation des données reçues en objets "produit" uniformes
    searchResults = data.map((item, i) => ({
      id:        `api_${i}`,
      name:      item.title || 'Produit',
      site:      item.site || 'oued',
      url:       item.link  || '#',
      price:     item.price || 0,
      oldPrice:  item.price || 0,
      threshold: 0,
      alertOn:   false,
      image:     item.image || '',
      history:   [],
      tags:      [],
      addedAt:   Date.now()
    }));

    // Application des filtres de prix locaux
    searchResults = searchResults.filter(item => {
      const matchesMin = priceMin === null || item.price >= priceMin;
      const matchesMax = priceMax === null || item.price <= priceMax;
      return matchesMin && matchesMax;
    });

    // Application du tri ascending descending
    if (sortOrder === 'price-asc')  searchResults.sort((a, b) => a.price - b.price);
    if (sortOrder === 'price-desc') searchResults.sort((a, b) => b.price - a.price);
    if (sortOrder === 'name')       searchResults.sort((a, b) => a.name.localeCompare(b.name));

    // Rendu visuel des résultats
    renderResults(q);

  } catch (e) {
    console.error(e);
    toast('Erreur de connexion au backend', 'error');
    searchResults = [];
    renderResults(q);
  } finally {
    hideLoader();
  }
}


/* ════════════════════════════════════════
   RENDU VISUEL DES RÉSULTATS
   ════════════════════════════════════════ */

/**
 * Génère le HTML pour afficher la grille de produits trouvés.
 */
function renderResults(query) {
  const container = document.getElementById('productsList');
  const empty     = document.getElementById('emptyState');
  const title     = document.getElementById('searchResultTitle');
  const statProds = document.getElementById('statProducts');

  if (statProds) statProds.textContent = searchResults.length;

  if (title) {
    title.textContent = query
      ? `"${query}" — ${searchResults.length} résultat${searchResults.length !== 1 ? 's' : ''}`
      : 'Recherchez un produit';
  }

  // État vide si aucune recherche ou aucun résultat
  if (!query || searchResults.length === 0) {
    container.innerHTML = '';
    empty.style.display = 'block';
    empty.innerHTML = !query
      ? `<div style="font-size:56px;margin-bottom:16px">🔍</div>
         <div style="font-weight:800;font-size:20px;color:var(--text);margin-bottom:8px" data-i18n="dash.empty.title">Lancez une recherche</div>
      <div style="font-size:14px;line-height:1.6;color:var(--text2)" data-i18n="dash.empty.sub">Tapez un nom de produit pour voir les offres<br>sur Ouedkniss et Echrily</div>`
      : `<div style="font-size:56px;margin-bottom:16px">😕</div>
         <div style="font-weight:800;font-size:20px;color:var(--text);margin-bottom:8px">Aucun résultat</div>
         <div style="font-size:14px;color:var(--text2)">Essayez d'autres mots-clés</div>`;
    updateQuickStats();
    return;
  }

  empty.style.display = 'none';

  // Génération des cartes produits
  container.innerHTML = searchResults.map((p, i) => {
    const idStr      = String(p.id);
    const isTracked  = products.some(x => String(x.id) === idStr);

    const safeName = esc(p.name);
    const safeUrl  = esc(p.url);
    const safeImg  = esc(p.image || p.img);

    return `
    <div class="prod-card" style="animation-delay:${i * 0.06}s" id="card_${esc(idStr)}">
      <div class="prod-img-wrap">
        ${safeImg
          ? `<img src="${safeImg}" alt="${safeName}" loading="lazy" onerror="this.src='https://placehold.co/400x400/1e293b/white?text=Pas+d\\'image';this.onerror=null;">`
          : `<div style="height:100%;display:flex;align-items:center;justify-content:center;color:var(--text3);font-size:13px;">📷 Pas d'image</div>`}
        <span class="prod-site-badge ${p.site === 'echrily' ? 'echrily' : 'oued'}">${p.site === 'echrily' ? 'ECHRILY' : 'OUEDKNISS'}</span>
      </div>
      <div class="prod-body" style="display:flex;flex-direction:column;min-height:130px;">
        <div class="prod-name" style="flex:1;">${highlightQuery(safeName, query)}</div>
        <div class="price-block" style="margin-bottom:12px;">
          <div class="price-now" id="price_${idStr}">
            ${p.price > 0
              ? `${p.price.toLocaleString('fr-DZ')} <span style="font-family:'Outfit',sans-serif;font-size:12px;color:var(--text2)">DA</span>`
              : `<span style="font-size:14px;color:var(--text3);font-family:'Outfit',sans-serif">Prix non disponible</span>`
            }
          </div>
        </div>
        <div class="prod-actions" style="margin-top:auto;">
          <a class="btn-view-item" href="${safeUrl}" target="_blank" rel="noopener" style="text-decoration:none;">
            🔗 Voir l'article
          </a>
          <button class="btn-tracker ${isTracked ? 'on' : ''}" id="toggle_${idStr}"
            onclick="trackProductFromSearch('${esc(idStr)}')">
            ${isTracked ? '✓ Tracké' : '🔔 Tracker'}
          </button>
        </div>
      </div>
    </div>`;
  }).join('');

  updateQuickStats();
}

/** Surligne les mots de la recherche dans le titre du produit. */
function highlightQuery(name, query) {
  if (!query) return name;
  const words = query.split(/\s+/).filter(Boolean);
  let result = name;
  words.forEach(w => {
    const re = new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    result = result.replace(re, '<mark style="background:var(--emeraldGlow);color:var(--emerald2);border-radius:3px;padding:0 2px">$1</mark>');
  });
  return result;
}


/* ════════════════════════════════════════
   LOGIQUE DE TRACKING (SUIVI)
   ════════════════════════════════════════ */

let pendingTrackedProduct = null;

/**
 * Appelé quand on clique sur "Tracker" dans les résultats de recherche.
 * Ouvre la modal pour définir le seuil d'alerte.
 */
function trackProductFromSearch(id) {
  if (!currentUser) {
    openAuthModal('login', 'track_product');
    return;
  }
  const product = searchResults.find(p => String(p.id) === String(id));
  if (!product) {
    toast('Produit introuvable', 'error');
    return;
  }

  pendingTrackedProduct = product;

  // Remplit la modal avec les infos du produit
  document.getElementById('threshModalName').textContent = product.name;
  document.getElementById('threshModalPrice').textContent =
    `${Number(product.price || 0).toLocaleString('fr-DZ')} DA`;

  const input = document.getElementById('thresholdInput');
  input.value = product.price > 0 ? String(product.price) : '';
  input.focus();

  document.getElementById('thresholdModal').classList.add('show');
}

/** Ferme la modal de seuil. */
function closeThresholdModal() {
  document.getElementById('thresholdModal').classList.remove('show');
  pendingTrackedProduct = null;
}

/**
 * Envoie la demande de tracking au backend Python.
 */
async function confirmTrackWithThreshold() {
  if (!pendingTrackedProduct) {
    toast('Aucun produit sélectionné', 'error');
    return;
  }
  if (!currentUser) {
    toast('Vous devez être connecté', 'error');
    openAuthModal();
    return;
  }

  const threshold = parseInt(document.getElementById('thresholdInput').value, 10);
  if (isNaN(threshold) || threshold < 0) {
    toast('Seuil invalide', 'error');
    return;
  }

  showLoader('Ajout du produit...');

  try {
    const token = await currentUser.getIdToken();

    // Appel à la route /track du backend (POST)
    const res = await fetch(`${API_BASE}/track`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        url: pendingTrackedProduct.url,
        name: pendingTrackedProduct.name,
        price: pendingTrackedProduct.price,
        threshold: threshold,
        user_email: currentUser.email || '',
        image: pendingTrackedProduct.image || pendingTrackedProduct.img || '',
        site: pendingTrackedProduct.site || 'oued'
      })
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.error || 'Erreur backend');

    if (data.status === 'already_tracked') {
      toast('Produit déjà suivi', 'info');
      closeThresholdModal();
      return;
    }

    toast('Produit ajouté au suivi ✅', 'success');
    closeThresholdModal();
    // Rafraîchit la liste des produits suivis
    await loadTrackedProductsFromBackend();

  } catch (e) {
    console.error("TRACK ERROR:", e);
    toast(`Erreur lors du suivi: ${e.message}`, 'error');
  } finally {
    hideLoader();
  }
}


/**
 * Met à jour le seuil d'alerte pour un produit déjà suivi.
 */
async function updateProductThreshold(productId, newThreshold) {
  if (!currentUser) {
    toast('Vous devez être connecté', 'error');
    return;
  }

  try {
    const token = await currentUser.getIdToken();

    // Appel à la route /products/<id> du backend (PUT)
    const res = await fetch(`${API_BASE}/products/${productId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ threshold: newThreshold })
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.error || 'Erreur mise à jour');

    toast('Seuil mis à jour ✅', 'success');
    await loadTrackedProductsFromBackend();

  } catch (e) {
    console.error("UPDATE ERROR:", e);
    toast(`Erreur: ${e.message}`, 'error');
  }
}

/** Ouvre un prompt simple pour modifier le seuil. */
function openEditThresholdModal(productId, currentThreshold) {
  const newVal = prompt(
    `Nouveau seuil d'alerte (DA)\nSeuil actuel : ${Number(currentThreshold).toLocaleString('fr-DZ')} DA`,
    currentThreshold
  );
  if (newVal === null) return;
  const parsed = parseInt(newVal, 10);
  if (isNaN(parsed) || parsed < 0) {
    toast('Seuil invalide', 'error');
    return;
  }
  updateProductThreshold(productId, parsed);
}


/**
 * Déclenche manuellement la mise à jour des prix via le backend.
 */
async function refreshMyPrices() {
  if (!currentUser) {
    toast('Vous devez être connecté', 'error');
    return;
  }

  try {
    showLoader('Mise à jour des prix...');
    const token = await currentUser.getIdToken();

    // Appel à la route /refresh-my-prices (POST)
    const res = await fetch(`${API_BASE}/refresh-my-prices`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.error || 'Erreur lors de la mise à jour');

    toast(`Prix mis à jour (${data.updated || 0}) • Alertes envoyées (${data.alerts_sent || 0}) ✅`, 'success');
    await loadTrackedProductsFromBackend();

  } catch (e) {
    console.error('REFRESH ERROR:', e);
    toast(`Erreur: ${e.message}`, 'error');
  } finally {
    hideLoader();
  }
}


/* ════════════════════════════════════════
   CHARGEMENT ET RENDU DES PRODUITS SUIVIS
   ════════════════════════════════════════ */

/**
 * Récupère la liste des produits suivis par l'utilisateur connecté depuis le backend.
 */
async function loadTrackedProductsFromBackend() {
  if (!currentUser) {
    products = [];
    clearTrackedProductsSection();
    updateQuickStats();
    return;
  }

  try {
    const token = await currentUser.getIdToken();

    const res = await fetch(`${API_BASE}/products`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();

    if (!Array.isArray(data)) throw new Error('Invalid products response');

    // On transforme les données du backend en format compatible frontend
    products = data.map(item => {
      let inferredSite = item.site;
      if (!inferredSite) {
        if (item.url && item.url.includes('echrily.com')) inferredSite = 'echrily';
        else inferredSite = 'oued';
      }
      
      return {
        id:             item.id,
        name:           item.name || 'Produit',
        site:           inferredSite,
        url:            item.url || '#',
        price:          item.price || 0,
        oldPrice:       item.price || 0,
        threshold:      item.threshold || 0,
        alertOn:        item.alert_on || false,
        img:            item.image || '',
        history:        Array.isArray(item.history) ? item.history : [],
        tags:           [],
        addedAt:        item.added_at || Date.now(),
        lastAlertSent:  item.last_alert_sent || false,
        lastAlertPrice: item.last_alert_price || null
      };
    });

    if (!searchQuery) showAllProducts();

    renderTrackedProductsSection();
    updateQuickStats();

  } catch (e) {
    console.error('Load tracked products error:', e);
    toast('Erreur chargement produits suivis', 'error');
  }
}

/**
 * Génère le HTML pour la section "Produits suivis".
 */
function renderTrackedProductsSection() {
  const trackedWrap = document.getElementById('trackedProductsList');
  if (!trackedWrap) return;

  if (!products || products.length === 0) {
    trackedWrap.innerHTML = `
      <div class="history-empty">
        📦 Aucun produit suivi pour le moment.
      </div>`;
    return;
  }

  trackedWrap.innerHTML = products.map(p => {
    const safeName  = esc(p.name);
    const safeUrl   = esc(p.url);
    const safeImg   = esc(p.image || p.img);
    const safeId    = esc(p.id);

    return `
    <div class="prod-card">
      <div class="prod-img-wrap">
        ${safeImg
          ? `<img src="${safeImg}" alt="${safeName}" onerror="this.src='https://placehold.co/400x400/1e293b/white?text=Pas+d\\'image';this.onerror=null;">`
          : `<div style="height:100%;display:flex;align-items:center;justify-content:center;color:var(--text3)">Pas d'image</div>`}
        <span class="prod-site-badge ${p.site === 'echrily' ? 'echrily' : 'oued'}">${esc(p.site === 'echrily' ? 'ECHRILY' : 'OUEDKNISS')}</span>
      </div>

      <div class="prod-body" style="padding:16px;">
        <h3 style="font-size:15px;font-weight:700;margin-bottom:10px;">${safeName}</h3>

        <div style="font-size:20px;font-weight:800;color:var(--emerald2);margin-bottom:6px;">
          ${Number(p.price || 0).toLocaleString('fr-DZ')} DA
        </div>

        <div style="font-size:13px;color:var(--text2);margin-bottom:4px;">
          Seuil : <strong>${Number(p.threshold || 0).toLocaleString('fr-DZ')} DA</strong>
        </div>

        <div style="font-size:13px;color:var(--text2);margin-bottom:12px;">
          Alerte : ${p.alertOn ? '<span style="color:var(--emerald)">Activée ✓</span>' : '<span style="color:var(--text3)">Désactivée</span>'}
        </div>

        ${p.lastAlertSent ? `
          <div style="margin-bottom:12px;padding:10px 12px;border-radius:10px;
               background:rgba(248,113,113,0.12);border:1px solid rgba(248,113,113,0.28);
               color:#f87171;font-size:13px;font-weight:700;">
            🚨 Alerte envoyée${p.lastAlertPrice ? ` — ${Number(p.lastAlertPrice).toLocaleString('fr-DZ')} DA` : ''}
          </div>` : ''}

        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="${safeUrl}" target="_blank" class="btn-add"
             style="text-decoration:none;padding:9px 14px;font-size:13px;">
            Voir l'annonce
          </a>

          <button class="btn-tracker"
            onclick="openEditThresholdModal('${safeId}', ${Number(p.threshold || 0)})"
            style="padding:9px 14px;font-size:13px;">
            ✏️ Modifier seuil
          </button>

          <button onclick="removeTrackedProduct('${safeId}')"
            style="padding:9px 14px;border-radius:9px;background:var(--redBg);
                   border:1px solid rgba(248,113,113,0.3);color:var(--red);
                   font-size:13px;font-weight:700;cursor:pointer;">
            ${t('card.delete')}
          </button>
        </div>
      </div>
    </div>`;
  }).join('');
}


let productToDeleteId = null;

/** Ouvre la modal de confirmation pour supprimer un produit. */
function removeTrackedProduct(id) {
  if (!currentUser) {
    toast('Vous devez être connecté', 'error');
    openAuthModal();
    return;
  }
  const product = products.find(p => String(p.id) === String(id));
  if (!product) {
    toast('Produit introuvable', 'error');
    return;
  }
  productToDeleteId = id;
  const nameEl = document.getElementById('deleteModalProdName');
  if (nameEl) nameEl.textContent = product.name;
  
  const modal = document.getElementById('deleteConfirmModal');
  if (modal) modal.classList.add('show');
}

/** Ferme la modal de confirmation de suppression. */
function closeDeleteConfirmModal() {
  const modal = document.getElementById('deleteConfirmModal');
  if (modal) modal.classList.remove('show');
  productToDeleteId = null;
}

/** Confirme la suppression et appelle l'API DELETE du backend. */
async function confirmDeleteProduct() {
  if (!productToDeleteId) return;
  const id = productToDeleteId;
  closeDeleteConfirmModal();

  showLoader('Suppression du produit...');
  try {
    const token = await currentUser.getIdToken();

    const res = await fetch(`${API_BASE}/products/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || 'Erreur suppression');

    toast(t('toast.removed') || 'Produit supprimé', 'success');
    await loadTrackedProductsFromBackend();

  } catch (e) {
    console.error(e);
    toast(`Erreur suppression : ${e.message}`, 'error');
  } finally {
    hideLoader();
  }
}

/** Nettoie la section des suivis lors de la déconnexion. */
function clearTrackedProductsSection() {
  const trackedWrap = document.getElementById('trackedProductsList');
  if (!trackedWrap) return;
  trackedWrap.innerHTML = `
    <div class="history-empty">
      🔐 Connectez-vous pour voir et gérer vos produits suivis.
    </div>`;
}




/* ════════════════════════════════════════
   STATISTIQUES ET UTILITAIRES
   ════════════════════════════════════════ */

/**
 * Met à jour les petits compteurs en haut du dashboard.
 */
function updateQuickStats() {
  const totalEl  = document.getElementById('statTotalProducts');
  const alertsEl = document.getElementById('statActiveAlerts');
  const trigEl   = document.getElementById('statTriggered');
  const statProd = document.getElementById('statProducts');
  if (totalEl)  totalEl.textContent  = searchResults.length;
  if (alertsEl) alertsEl.textContent = products.filter(p => p.alertOn).length;
  if (trigEl)   trigEl.textContent   = products.filter(p => p.alertOn && p.price <= p.threshold).length;
  if (statProd) statProd.textContent = searchResults.length;
}


/**
 * Réinitialise l'affichage pour montrer l'état initial sans recherche.
 */
function showAllProducts() {
  searchResults = [];
  const container = document.getElementById('productsList');
  const empty     = document.getElementById('emptyState');
  const title     = document.getElementById('searchResultTitle');
  const statProds = document.getElementById('statProducts');

  if (title) title.textContent = 'Recherchez un produit';
  if (statProds) statProds.textContent = '0';
  if (container) container.innerHTML = '';
  if (empty) {
    empty.style.display = 'block';
    empty.innerHTML = `<div style="font-size:56px;margin-bottom:16px">🔍</div>
      <div style="font-weight:800;font-size:20px;color:var(--text);margin-bottom:8px" data-i18n="dash.empty.title">Lancez une recherche</div>
      <div style="font-size:14px;line-height:1.6;color:var(--text2)" data-i18n="dash.empty.sub">Tapez un nom de produit pour voir les offres<br>sur Ouedkniss et Echrily</div>`;
  }
  updateQuickStats();
}


/**
 * Aide visuelle dans la modal de seuil d'alerte.
 */
function updateThresholdHint() {
  const input   = document.getElementById('thresholdInput');
  const hint    = document.getElementById('thresholdHint');
  const val     = parseInt(input.value, 10);
  const current = pendingTrackedProduct ? pendingTrackedProduct.price : 0;
  if (!hint) return;
  if (isNaN(val) || val <= 0) {
    hint.textContent = 'Entrez un montant en DA';
    hint.style.color = 'var(--text3)';
  } else if (val >= current) {
    hint.textContent = '⚠️ Le seuil devrait être inférieur au prix actuel';
    hint.style.color = 'var(--red)';
  } else {
    hint.textContent = `✓ Alerte déclenchée si le prix descend sous ${val.toLocaleString('fr-DZ')} DA`;
    hint.style.color = 'var(--emerald)';
  }
}