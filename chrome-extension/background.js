importScripts('supabase-config.js');

// Évite de notifier deux fois pour le même avis/mention si le content script
// se déclenche plusieurs fois (rechargement de page, nouvelle observation...).
const seenKeys = new Set();

// id de notification -> { kind, seconds } en attente de confirmation du staff.
const pendingNotifications = {};

function labelFor(kind) {
  if (kind === 'review') return 'avis 5★ Google';
  if (kind === 'story') return 'story Instagram';
  if (kind === 'follow') return 'abonnement Instagram';
  return kind;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'DETECTED') {
    const dedupeKey = msg.kind + ':' + msg.dedupeId;
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);

    const notifId = 'bonus-' + Date.now() + '-' + Math.random().toString(36).slice(2);
    pendingNotifications[notifId] = { kind: msg.kind, seconds: msg.seconds };
    chrome.notifications.create(notifId, {
      type: 'basic',
      iconUrl: 'icon128.png',
      title: '🎉 Nouvelle ' + labelFor(msg.kind) + ' détectée !',
      message: 'Confirmer pour ajouter ' + Math.round(msg.seconds / 60) + ' min au happy hour ?',
      buttons: [{ title: 'Confirmer +' + Math.round(msg.seconds / 60) + ' min' }, { title: 'Ignorer' }],
      requireInteraction: true,
    });
  }

  if (msg.type === 'MANUAL_ADD') {
    addBonusEvent(msg.kind, msg.seconds)
      .then(() => sendResponse({ ok: true }))
      .catch((e) => sendResponse({ ok: false, error: String(e) }));
    return true; // réponse asynchrone
  }
});

chrome.notifications.onButtonClicked.addListener((notifId, buttonIndex) => {
  const pending = pendingNotifications[notifId];
  if (!pending) return;
  if (buttonIndex === 0) {
    addBonusEvent(pending.kind, pending.seconds).catch(() => {});
  }
  delete pendingNotifications[notifId];
  chrome.notifications.clear(notifId);
});

chrome.notifications.onClosed.addListener((notifId) => {
  delete pendingNotifications[notifId];
});
