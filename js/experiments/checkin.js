(function (root) {
  const RK = root.RK = root.RK || {};
  const choices = ['Tenang', 'Bersemangat', 'Lelah', 'Campur aduk', 'Pelan-pelan'];
  function today() { return RK.ui.localDateKey(); }
  function render(host) {
    if (!host) return;
    const date = today(), items = RK.store.get('checkins', []), current = items.find((item) => item.date === date);
    host.innerHTML = '<section class="room-card checkin"><p class="room-kicker">Eksperimen · Check-in</p><h2>Hari ini rasanya…</h2><p class="room-lead">Semua rasa boleh hadir. Pilih yang paling dekat, atau lewati saja.</p><div class="mood-list"></div><div class="mood-history" aria-label="Riwayat tujuh hari"></div></section>';
    const list = host.querySelector('.mood-list');
    choices.forEach((choice) => { const button = document.createElement('button'); button.type = 'button'; button.className = 'mood-choice'; button.textContent = choice; button.setAttribute('aria-pressed', String(current?.mood === choice)); button.addEventListener('click', () => { const entry = { date, mood: choice, updatedAt: new Date().toISOString() }; RK.store.update('checkins', (all) => [...all.filter((item) => item.date !== date), entry], []); render(host); }); list.append(button); });
    const history = host.querySelector('.mood-history');
    for (let offset = 0; offset < 7; offset += 1) { const d = new Date(); d.setDate(d.getDate() - offset); const key = RK.ui.localDateKey(d), entry = items.find((item) => item.date === key); const pill = document.createElement('span'); pill.className = 'mood-day'; pill.textContent = (offset === 0 ? 'Hari ini' : new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(d)) + ': ' + (entry?.mood || 'belum diisi'); history.append(pill); }
  }
  RK.experiments = RK.experiments || {}; RK.experiments.checkin = { render };
})(window);
