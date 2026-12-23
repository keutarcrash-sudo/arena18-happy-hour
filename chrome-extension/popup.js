const statusEl = document.getElementById('status');

document.querySelectorAll('button[data-kind]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const kind = btn.dataset.kind;
    const seconds = parseInt(btn.dataset.seconds, 10);
    document.querySelectorAll('button').forEach((b) => (b.disabled = true));
    statusEl.textContent = 'Envoi...';
    statusEl.className = 'status';

    chrome.runtime.sendMessage({ type: 'MANUAL_ADD', kind, seconds }, (res) => {
      document.querySelectorAll('button').forEach((b) => (b.disabled = false));
      if (res && res.ok) {
        statusEl.textContent = '✅ +' + Math.round(seconds / 60) + ' min ajoutées au chrono.';
        statusEl.className = 'status ok';
      } else {
        statusEl.textContent = '❌ Échec de l\'envoi. Vérifie la connexion.';
        statusEl.className = 'status err';
      }
    });
  });
});
