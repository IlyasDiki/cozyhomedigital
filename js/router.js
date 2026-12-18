(function (root) {
  const RK = root.RK = root.RK || {};
  const screen = document.getElementById('room-screen');
  const definitions = {
    beranda: { title: 'Beranda', icon: '⌂', accent: '#596b50', render: () => RK.rooms.home.render },
    tugas: { title: 'Tugas', icon: '✓', accent: '#a9664a', render: () => RK.rooms.tasks.render },
    keuangan: { title: 'Keuangan', icon: '◉', accent: '#89734c', render: () => RK.rooms.placeholder.render('keuangan') },
    catatan: { title: 'Catatan', icon: '✎', accent: '#547b75', render: () => RK.rooms.placeholder.render('catatan') },
    kalender: { title: 'Kalender', icon: '▦', accent: '#816981', render: () => RK.rooms.placeholder.render('kalender') },
    kebiasaan: { title: 'Kebiasaan', icon: '❋', accent: '#777b55', render: () => RK.rooms.placeholder.render('kebiasaan') }
  };
  definitions.keuangan.render = () => RK.rooms.finance.render;
  definitions.catatan.render = () => RK.rooms.notes.render;
  definitions.kalender.render = () => RK.rooms.calendar.render;
  definitions.kebiasaan.render = () => RK.rooms.habits.render;
  let activeRoom = null;
  let closeTimer = 0;
  const reducedMotion = root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function routeName() { return root.location.hash.startsWith('#/') ? root.location.hash.slice(2).split('?')[0] : ''; }
  function isOpen() { return screen.classList.contains('is-open'); }

  function clearRoom() {
    root.clearTimeout(closeTimer);
    screen.querySelector('.room-content')?._dispose?.();
    screen.classList.remove('is-open');
    screen.replaceChildren();
    document.getElementById('rumah')?.classList.remove('room-overlay-open');
    activeRoom = null;
  }

  function show(name) {
    const definition = definitions[name];
    if (!definition) { if (root.location.hash !== '#/') root.location.hash = '#/'; return; }
    if (activeRoom === name) return;
    root.clearTimeout(closeTimer);
    screen.querySelector('.room-content')?._dispose?.();
    activeRoom = name;
    RK.scenes?.showHouseImmediate();
    screen.replaceChildren();
    const view = document.createElement('article');
    view.className = 'room-view is-entering';
    view.style.setProperty('--room-accent', definition.accent);
    const leafLayer = RK.leaves?.createLayer('room');
    if (leafLayer) screen.append(leafLayer);
    const header = document.createElement('header');
    header.className = 'room-header';
    const back = document.createElement('button');
    back.type = 'button'; back.className = 'room-back'; back.textContent = '← Kembali ke rumah';
    back.addEventListener('click', goHome);
    const titleRow = document.createElement('div'); titleRow.className = 'room-title-row';
    const icon = document.createElement('span'); icon.className = 'room-title-icon'; icon.textContent = definition.icon; icon.setAttribute('aria-hidden', 'true');
    const title = document.createElement('h1'); title.textContent = definition.title;
    titleRow.append(icon, title); header.append(back, titleRow); view.append(header);
    const content = document.createElement('div'); content.className = 'room-content'; content.id = 'room-content'; view.append(content);
    screen.append(view); screen.classList.add('is-open');
    document.getElementById('rumah')?.classList.add('room-overlay-open');
    try {
      definition.render()(content);
    } catch (error) {
      console.error('[Ruang Kecil] Ruang ' + definition.title + ' gagal disiapkan.', error);
      content.replaceChildren();
      const failure = document.createElement('section'); failure.className = 'room-render-failure';
      const heading = document.createElement('h2'); heading.textContent = 'Ruang ' + definition.title + ' belum bisa ditampilkan';
      const message = document.createElement('p'); message.textContent = 'Terjadi masalah saat menyiapkan ruang ini. Data tersimpan tidak diubah. Muat ulang halaman untuk mencoba lagi.';
      failure.append(heading, message); content.append(failure);
      RK.ui?.toast('Ruang ' + definition.title + ' belum bisa ditampilkan. Data tidak diubah.');
    }
    root.requestAnimationFrame(() => { view.classList.remove('is-entering'); view.classList.add('is-visible'); });
  }

  function close() {
    if (!activeRoom) return;
    const view = screen.querySelector('.room-view');
    view?.classList.add('is-leaving');
    activeRoom = null;
    closeTimer = root.setTimeout(() => { screen.querySelector('.room-content')?._dispose?.(); screen.classList.remove('is-open'); screen.replaceChildren(); document.getElementById('rumah')?.classList.remove('room-overlay-open'); }, reducedMotion ? 1 : 230);
  }

  function goHome() { if (root.location.hash === '#/') close(); else root.location.hash = '#/'; }
  function sync() {
    const name = routeName();
    if (!name) { close(); return; }
    show(name);
  }

  function init() {
    root.addEventListener('hashchange', sync);
    root.addEventListener('keydown', (event) => {
      const dialog = document.getElementById('dialog-backdrop');
      if (event.key === 'Escape' && activeRoom && (!dialog || dialog.hidden)) { event.preventDefault(); goHome(); }
    });
    if (!root.location.hash) root.location.hash = '#/';
    sync();
  }

  RK.router = { init, isOpen, goHome, routeName };
})(window);
