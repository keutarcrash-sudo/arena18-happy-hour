// Détection "best effort" de nouveaux avis 5 étoiles sur une fiche Google Maps.
//
// IMPORTANT : Google change régulièrement la structure de sa page. Cette
// détection se base sur l'attribut data-review-id (qui identifie chaque avis)
// et sur les aria-label contenant "étoiles"/"star" pour lire la note — ce sont
// les éléments les plus stables dans le temps, mais rien ne garantit qu'ils ne
// changent jamais. Si l'alerte ne se déclenche plus un jour, les boutons
// manuels de l'extension (popup) continuent de fonctionner sans rien de tout
// ceci.
(function () {
  const STORAGE_KEY = 'arena18_seen_reviews';
  let scanTimer = null;

  async function getSeen() {
    const data = await chrome.storage.local.get(STORAGE_KEY);
    return new Set(data[STORAGE_KEY] || []);
  }
  async function saveSeen(set) {
    await chrome.storage.local.set({ [STORAGE_KEY]: Array.from(set).slice(-300) });
  }

  function extractRating(el) {
    const candidates = el.querySelectorAll('[aria-label*="toile"], [aria-label*="star"]');
    for (const c of candidates) {
      const label = c.getAttribute('aria-label') || '';
      // Le sélecteur ci-dessus a déjà vérifié la présence de "toile"/"star" ;
      // ici on extrait juste le chiffre (ex. "5 étoiles", "Rated 5 out of 5 stars").
      const m = label.match(/([0-5])([.,]\d)?/);
      if (m) return parseFloat(m[1] + (m[2] ? m[2].replace(',', '.') : ''));
    }
    return null;
  }

  async function scan(alertOnNew) {
    const seen = await getSeen();
    let changed = false;
    document.querySelectorAll('[data-review-id]').forEach((node) => {
      const id = node.getAttribute('data-review-id');
      if (!id || seen.has(id)) return;
      seen.add(id);
      changed = true;
      if (!alertOnNew) return; // passe de démarrage : on mémorise sans alerter
      const rating = extractRating(node);
      if (rating !== null && rating >= 5) {
        chrome.runtime.sendMessage({ type: 'DETECTED', kind: 'review', dedupeId: id, seconds: 600 });
      }
    });
    if (changed) saveSeen(seen);
  }

  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = setTimeout(() => { scanTimer = null; scan(true); }, 500);
  }

  // Marque tout ce qui est déjà affiché comme "déjà vu" au chargement (sans
  // alerter), puis ne réagit qu'aux NOUVEAUX avis qui apparaissent ensuite —
  // sinon, à chaque installation, tous les vieux avis 5★ déjà sur la page
  // déclencheraient une alerte d'un coup.
  scan(false).then(() => {
    new MutationObserver(scheduleScan).observe(document.body, { childList: true, subtree: true });
  });
})();
