// Détection "best effort" des mentions dans les stories Instagram (notifications).
//
// IMPORTANT : Instagram n'offre aucune API pour ça, donc on observe le texte
// des notifications affichées sur la page (en français et en anglais). Si
// Instagram change la formulation de ses notifications, ajuste les regex
// PATTERNS ci-dessous avec le texte exact observé. En attendant, les boutons
// manuels de l'extension (popup) fonctionnent toujours.
(function () {
  const STORAGE_KEY = 'arena18_seen_mentions';
  const PATTERNS = [
    /mentioned you in (their|her|his) story/i,
    /vous a mentionné(e)? dans (sa|leur) story/i,
    /a ajouté une story (qui vous mentionne|vous mentionnant)/i,
  ];
  let scanTimer = null;

  async function getSeen() {
    const data = await chrome.storage.local.get(STORAGE_KEY);
    return new Set(data[STORAGE_KEY] || []);
  }
  async function saveSeen(set) {
    await chrome.storage.local.set({ [STORAGE_KEY]: Array.from(set).slice(-300) });
  }

  function simpleHash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
    return h.toString(36);
  }

  async function scan(alertOnNew) {
    const seen = await getSeen();
    let changed = false;
    const nodes = document.querySelectorAll('a, div[role="button"], div[role="menuitem"]');
    nodes.forEach((node) => {
      const text = (node.innerText || '').trim();
      if (!text || text.length > 200) return;
      if (!PATTERNS.some((re) => re.test(text))) return;
      const id = simpleHash(text + '|' + (node.getAttribute('href') || ''));
      if (seen.has(id)) return;
      seen.add(id);
      changed = true;
      if (!alertOnNew) return; // passe de démarrage : on mémorise sans alerter
      chrome.runtime.sendMessage({ type: 'DETECTED', kind: 'story', dedupeId: id, seconds: 900 });
    });
    if (changed) saveSeen(seen);
  }

  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = setTimeout(() => { scanTimer = null; scan(true); }, 500);
  }

  // Marque tout ce qui est déjà affiché comme "déjà vu" au chargement (sans
  // alerter), puis ne réagit qu'aux NOUVELLES mentions qui apparaissent
  // ensuite — sinon, à chaque installation, toutes les anciennes
  // notifications déjà présentes déclencheraient une alerte d'un coup.
  scan(false).then(() => {
    new MutationObserver(scheduleScan).observe(document.body, { childList: true, subtree: true });
  });
})();
