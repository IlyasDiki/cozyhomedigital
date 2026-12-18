(function (root) {
  const RK = root.RK = root.RK || {};
  const priorityRank = { high: 0, mid: 1, low: 2 };
  let invalidTaskWarningShown = false;
  function todayKey() { return RK.ui.localDateKey(); }
  function isUsableTask(task) {
    return Boolean(task && typeof task.id === 'string' && typeof task.title === 'string' && task.title.trim() && typeof task.done === 'boolean' && (task.due === null || (typeof task.due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(task.due))) && ['low', 'mid', 'high'].includes(task.priority) && typeof task.createdAt === 'string');
  }
  function dueRank(task, today) {
    if (!task.due) return Number.MAX_SAFE_INTEGER;
    const distance = Math.round((new Date(task.due + 'T12:00:00') - new Date(today + 'T12:00:00')) / 86400000);
    return Math.abs(distance);
  }
  function bestTask(tasks, today) {
    return tasks.filter((task) => !task.done).sort((a, b) => dueRank(a, today) - dueRank(b, today) || priorityRank[a.priority] - priorityRank[b.priority] || a.createdAt.localeCompare(b.createdAt))[0] || null;
  }
  function greeting(hour) { return hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 19 ? 'Selamat sore' : 'Selamat malam'; }
  function render(host) {
    host._dispose?.();
    const now = new Date(), today = todayKey(), storedTasks = RK.store.get('tasks', []);
    const tasks = Array.isArray(storedTasks) ? storedTasks.filter(isUsableTask) : [];
    if ((!Array.isArray(storedTasks) || tasks.length !== storedTasks.length) && !invalidTaskWarningShown) { RK.ui.toast('Sebagian data tugas belum dapat dibaca. Data tersebut tidak dihapus.'); invalidTaskWarningShown = true; }
    const dateText = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now);
    const overdue = tasks.filter((task) => !task.done && task.due && task.due < today).length;
    const dueToday = tasks.filter((task) => !task.done && task.due === today).length;
    const doneToday = tasks.filter((task) => task.done && task.doneAt && RK.ui.localDateKey(new Date(task.doneAt)) === today).length;
    host.innerHTML = '<p class="home-greeting"></p><p class="home-date"></p><section class="home-start"><div><p class="room-kicker">Mulai dari ini</p><h2 class="start-title"></h2><p class="start-note"></p></div><button class="task-toggle" type="button" aria-label="Tandai tugas selesai">✓</button></section><div class="home-stats"><div class="room-card home-stat"><strong></strong><span>Tugas hari ini</span></div><div class="room-card home-stat"><strong></strong><span>Terlambat</span></div><div class="room-card home-stat"><strong></strong><span>Selesai hari ini</span></div></div><div class="home-breath">Ruang napas hari ini · Kamu tidak harus menyelesaikan semuanya sekarang.</div><section class="home-extra" id="checkin-slot"></section>';
    host.querySelector('.home-greeting').textContent = greeting(now.getHours()) + ', kamu.';
    host.querySelector('.home-date').textContent = dateText;
    const selected = bestTask(tasks, today), title = host.querySelector('.start-title'), note = host.querySelector('.start-note'), toggle = host.querySelector('.home-start .task-toggle');
    if (selected) {
      title.textContent = selected.title; note.textContent = selected.due ? (selected.due < today ? 'Tenggatnya sudah lewat. Selesaikan saat kamu siap.' : selected.due === today ? 'Tugas ini punya tenggat hari ini.' : 'Ini punya tenggat paling dekat.') : 'Tidak ada tenggat. Kamu bisa mengerjakannya saat ada ruang.';
      toggle.hidden = false; toggle.dataset.taskId = selected.id;
    } else { title.textContent = 'Tidak ada yang mendesak.'; note.textContent = 'Kamu sudah menyelesaikan semua tugas. Ambil jeda kecil, ya.'; toggle.hidden = true; }
    const stats = host.querySelectorAll('.home-stat strong'); stats[0].textContent = String(dueToday); stats[1].textContent = String(overdue); stats[2].textContent = String(doneToday);
    toggle.addEventListener('click', () => RK.store.update('tasks', (items) => Array.isArray(items) ? items.map((task) => task?.id === selected.id ? { ...task, done: true, doneAt: new Date().toISOString(), updatedAt: new Date().toISOString() } : task) : items, []));
    const unsubscribe = RK.store.subscribe((key) => { if (key === 'tasks') render(host); });
    host._dispose = unsubscribe;
    if (RK.experiments?.checkin) RK.experiments.checkin.render(host.querySelector('#checkin-slot'));
  }
  RK.rooms = RK.rooms || {}; RK.rooms.home = { render };
})(window);
