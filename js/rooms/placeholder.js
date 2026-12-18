(function (root) {
  const RK = root.RK = root.RK || {};
  const rooms = {
    keuangan: ['Keuangan', 'Catat pemasukan dan pengeluaran, lalu pahami kebiasaan belanjamu.', '◉'],
    catatan: ['Catatan', 'Simpan ide, tautan, dan hal kecil yang ingin kamu ingat.', '✎'],
    kalender: ['Kalender', 'Tempatkan janji dan rencana supaya waktumu terasa lebih lega.', '▦'],
    kebiasaan: ['Kebiasaan', 'Rawat rutinitas sederhana dengan kemajuan yang terasa realistis.', '❋']
  };
  function render(id) {
    return function (host) {
      const room = rooms[id];
      const wrap = document.createElement('section'); wrap.className = 'placeholder-wrap';
      const art = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      art.setAttribute('viewBox', '0 0 280 190'); art.setAttribute('role', 'img'); art.setAttribute('aria-label', 'Ilustrasi ruang yang sedang dirapikan'); art.classList.add('placeholder-art');
      art.innerHTML = '<rect x="22" y="24" width="236" height="142" rx="5" fill="#e8e0d1"/><rect x="43" y="42" width="86" height="94" rx="2" fill="#596b50"/><rect x="51" y="50" width="70" height="78" fill="#f4efe7"/><path d="M86 50v78M51 89h70" stroke="#c9b99e" stroke-width="4"/><rect x="151" y="104" width="75" height="32" rx="3" fill="#fbf9f4"/><path d="M161 104v-22h55v22M169 136v11m39-11v11" fill="none" stroke="#89734c" stroke-width="4"/><circle cx="224" cy="55" r="12" fill="#c77c5c"/><path d="M22 166h236" stroke="#596b50" stroke-width="3"/><path d="M244 35q-16-20-1-27m1 21q15-13 24-3" fill="none" stroke="#596b50" stroke-width="3" stroke-linecap="round"/>';
      const heading = document.createElement('h2'); heading.textContent = 'Ruang ini sedang ditata';
      const description = document.createElement('p'); description.textContent = room[1];
      const button = document.createElement('button'); button.type = 'button'; button.className = 'quiet-button'; button.textContent = '← Kembali ke rumah'; button.addEventListener('click', () => RK.router.goHome());
      wrap.append(art, heading, description, button); host.append(wrap);
    };
  }
  RK.rooms = RK.rooms || {}; RK.rooms.placeholder = { render };
})(window);
