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
      const m = label.match(/([0-5])([.,]\d)?\s*(toile|star)/i);
      if (m) return parseFloat(m[1] + (m[2] ? m[2].replace(',', '.') : ''));
    }
    return null;
  }

  async function scan() {
    const seen = await getSeen();
    let changed = false;
    document.querySelectorAll('[data-review-id]').forEach((node) => {
      const id = node.getAttribute('data-review-id');
      if (!id || seen.has(id)) return;
      seen.add(id);
      changed = true;
      const rating = extractRating(node);
      if (rating !== null && rating >= 5) {
        chrome.runtime.sendMessage({ type: 'DETECTED', kind: 'review', dedupeId: id, seconds: 600 });
      }
    });
    if (changed) saveSeen(seen);
  }

  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = setTimeout(() => { scanTimer = null; scan(); }, 500);
  }

  // Marque tout ce qui est déjà affiché comme "déjà vu" au chargement, pour ne
  // réagir qu'aux NOUVEAUX avis qui apparaissent pendant la surveillance.
  scan();
  new MutationObserver(scheduleScan).observe(document.body, { childList: true, subtree: true });
})();
