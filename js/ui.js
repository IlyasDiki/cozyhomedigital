(function (root) {
  const RK = root.RK = root.RK || {};
  const toastRegion = document.getElementById('toast-region');
  const backdrop = document.getElementById('dialog-backdrop');
  let toastTimer;

  function toast(message, action) {
    if (!toastRegion) return;
    toastRegion.replaceChildren();
    const item = document.createElement('div');
    item.className = 'toast';
    const text = document.createElement('span');
    text.textContent = message;
    item.append(text);
    if (action && typeof action.run === 'function') {
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = action.label || 'Urungkan';
      button.addEventListener('click', () => { action.run(); item.remove(); });
      item.append(button);
    }
    toastRegion.append(item);
    root.clearTimeout(toastTimer);
    toastTimer = root.setTimeout(() => item.remove(), action ? 5000 : 3600);
  }

  function confirm(message, title) {
    return new Promise((resolve) => {
      const titleNode = document.getElementById('dialog-title');
      const messageNode = document.getElementById('dialog-message');
      const yes = document.getElementById('dialog-confirm');
      const no = document.getElementById('dialog-cancel');
      const previousFocus = document.activeElement;
      let done = false;
      function finish(result) {
        if (done) return;
        done = true; backdrop.hidden = true;
        yes.removeEventListener('click', onYes); no.removeEventListener('click', onNo);
        backdrop.removeEventListener('click', onBackdrop); root.removeEventListener('keydown', onKey);
        previousFocus?.focus?.(); resolve(result);
      }
      function onYes() { finish(true); }
      function onNo() { finish(false); }
      function onBackdrop(event) { if (event.target === backdrop) finish(false); }
      function onKey(event) { if (event.key === 'Escape') finish(false); }
      titleNode.textContent = title || 'Sebelum melanjutkan';
      messageNode.textContent = message;
      yes.addEventListener('click', onYes); no.addEventListener('click', onNo);
      backdrop.addEventListener('click', onBackdrop); root.addEventListener('keydown', onKey);
      backdrop.hidden = false; yes.focus();
    });
  }

  function localDateKey(date) {
    const d = date || new Date();
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  }

  RK.ui = { toast, confirm, localDateKey };
})(window);
