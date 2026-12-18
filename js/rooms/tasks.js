(function (root) {
  const RK = root.RK = root.RK || {};
  const priorityLabels = { low: 'Rendah', mid: 'Sedang', high: 'Tinggi' };
  const rank = { high: 0, mid: 1, low: 2 };
  const today = () => RK.ui.localDateKey();
  const stamp = () => new Date().toISOString();
  let filter = 'all', priorityFilter = 'all', selectedId = null, editing = null, invalidDataNotified = false, deletePending = false;

  function isDateKey(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number), date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  }
  function isTaskRecord(task) {
    return Boolean(task && typeof task.id === 'string' && typeof task.title === 'string' && task.title.trim() && typeof task.note === 'string' && (task.due === null || isDateKey(task.due)) && ['low', 'mid', 'high'].includes(task.priority) && typeof task.done === 'boolean' && (task.doneAt === null || typeof task.doneAt === 'string') && Array.isArray(task.subtasks) && task.subtasks.every((item) => item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.done === 'boolean') && typeof task.createdAt === 'string' && typeof task.updatedAt === 'string');
  }
  function taskRecords() {
    const stored = RK.store.get('tasks', []);
    if (!Array.isArray(stored)) {
      if (!invalidDataNotified) { RK.ui.toast('Data tugas tersimpan belum terbaca. Data lama tetap dipertahankan.'); invalidDataNotified = true; }
      return [];
    }
    const valid = stored.filter(isTaskRecord);
    if (valid.length !== stored.length && !invalidDataNotified) { RK.ui.toast('Sebagian data tugas belum dapat ditampilkan. Data tersebut tidak dihapus.'); invalidDataNotified = true; }
    return valid;
  }
  function updateTaskRecords(transform) {
    const stored = RK.store.get('tasks', []);
    if (!Array.isArray(stored)) { RK.ui.toast('Data tugas belum bisa diubah karena format penyimpanannya belum terbaca.'); return false; }
    RK.store.set('tasks', transform(stored));
    return true;
  }

  function sortTasks(items) {
    return [...items].sort((a, b) => Number(a.done) - Number(b.done) || ((a.due || '9999-99-99').localeCompare(b.due || '9999-99-99')) || rank[a.priority] - rank[b.priority] || a.createdAt.localeCompare(b.createdAt));
  }
  function filtered(items) {
    return items.filter((task) => {
      const statusMatches = filter === 'all' || (filter === 'open' && !task.done) || (filter === 'done' && task.done);
      const priorityMatches = priorityFilter === 'all' || task.priority === priorityFilter;
      return statusMatches && priorityMatches;
    });
  }
  function counts(items) {
    return { all: items.length, open: items.filter((task) => !task.done).length, done: items.filter((task) => task.done).length };
  }
  function dateLabel(due) {
    if (!due) return 'Tanpa tanggal';
    const parts = due.split('-').map(Number); return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(new Date(parts[0], parts[1] - 1, parts[2]));
  }
  function newTask(title) {
    const now = stamp(); return { id: RK.store.createId(), title, note: '', due: null, priority: 'mid', done: false, doneAt: null, subtasks: [], createdAt: now, updatedAt: now };
  }
  function render(host) {
    filter = 'all'; priorityFilter = 'all'; selectedId = null; editing = null; invalidDataNotified = false; deletePending = false;
    host.innerHTML = '<p class="room-lead">Simpan yang ingin kamu lakukan, lalu pilih satu langkah kecil untuk dimulai.</p><section class="task-overview" aria-label="Ringkasan tugas"><div class="task-overview-stat"><span>Jumlah tugas</span><strong data-task-total>0</strong></div><div class="task-overview-stat"><span>Selesai</span><strong data-task-done>0</strong></div><div class="task-progress-wrap"><div class="task-progress-label"><span>Progres penyelesaian</span><span data-task-percent>0%</span></div><progress class="task-progress" max="100" value="0" aria-label="Progres penyelesaian tugas"></progress><span class="task-progress-caption" data-task-progress-caption>0 dari 0 tugas selesai</span></div></section><form class="quick-add" id="quick-add"><label class="sr-only" for="quick-title">Tambah tugas</label><input id="quick-title" name="title" maxlength="160" placeholder="Ada yang ingin kamu lakukan?" required><button class="solid-button" type="submit">Tambah</button></form><div class="task-filter-bar"><nav class="task-filters" aria-label="Saring status tugas"></nav><label class="priority-filter-label">Prioritas<select id="priority-filter" aria-label="Saring prioritas"><option value="all">Semua</option><option value="high">Tinggi</option><option value="mid">Sedang</option><option value="low">Rendah</option></select></label></div><div class="tasks-layout"><section><div class="task-list" aria-live="polite"></div></section><aside class="task-editor room-card" aria-label="Detail tugas"></aside></div>';
    const list = host.querySelector('.task-list'), editor = host.querySelector('.task-editor'), filters = host.querySelector('.task-filters'), prioritySelect = host.querySelector('#priority-filter');

    function renderFilters(items) {
      const total = counts(items); filters.replaceChildren();
      [['all', 'Semua'], ['open', 'Belum selesai'], ['done', 'Selesai']].forEach(([id, label]) => {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'task-filter'; button.dataset.filter = id; button.setAttribute('aria-pressed', String(filter === id));
        button.append(document.createTextNode(label)); const count = document.createElement('span'); count.textContent = String(total[id]); button.append(count); filters.append(button);
      });
      prioritySelect.value = priorityFilter;
    }
    function renderList() {
      const all = taskRecords(); renderFilters(all); list.replaceChildren();
      const completed = all.filter((task) => task.done).length, percent = all.length ? Math.round(completed / all.length * 100) : 0;
      host.querySelector('[data-task-total]').textContent = String(all.length);
      host.querySelector('[data-task-done]').textContent = String(completed);
      host.querySelector('[data-task-percent]').textContent = percent + '%';
      host.querySelector('.task-progress').value = percent;
      host.querySelector('[data-task-progress-caption]').textContent = completed + ' dari ' + all.length + ' tugas selesai';
      const visible = sortTasks(filtered(all));
      if (!visible.length) {
        const empty = document.createElement('div'); empty.className = 'empty-state';
        const copy = filter === 'done' ? ['Belum ada tugas yang selesai.', 'Setiap langkah kecil tetap berarti.'] : priorityFilter !== 'all' ? ['Belum ada tugas dengan prioritas ' + priorityLabels[priorityFilter].toLowerCase() + '.', 'Kamu bisa mengubah prioritas atau menambahkan tugas baru.'] : filter === 'open' ? ['Semua tugas sudah selesai.', 'Kamu bisa menambahkan hal baru saat siap.'] : ['Belum ada tugas di rumahmu.', 'Tambahkan satu hal kecil yang ingin kamu lakukan.'];
        empty.textContent = copy[0]; const small = document.createElement('small'); small.textContent = copy[1]; empty.append(small); list.append(empty); return;
      }
      visible.forEach((task) => {
        const row = document.createElement('article'); row.className = 'task-row' + (task.done ? ' done' : '') + (!task.done && task.due && task.due < today() ? ' overdue' : ''); row.dataset.taskId = task.id;
        const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'task-toggle'; toggle.dataset.action = 'toggle'; toggle.setAttribute('aria-pressed', String(task.done)); toggle.setAttribute('aria-label', task.done ? 'Tandai belum selesai' : 'Tandai selesai'); toggle.textContent = '✓';
        const content = document.createElement('div'); content.className = 'task-row-copy';
        const open = document.createElement('button'); open.type = 'button'; open.className = 'task-open'; open.dataset.action = 'select'; open.dataset.taskId = task.id; const title = document.createElement('span'); title.className = 'task-row-title'; title.textContent = task.title; open.append(title); content.append(open);
        const meta = document.createElement('div'); meta.className = 'task-meta'; const due = document.createElement('span'); due.textContent = task.done && task.doneAt ? 'Selesai ' + dateLabel(RK.ui.localDateKey(new Date(task.doneAt))) : dateLabel(task.due); meta.append(due);
        if (!task.done && task.due && task.due < today()) { const late = document.createElement('span'); late.className = 'overdue-label'; late.textContent = 'Terlambat'; meta.append(late); }
        const priority = document.createElement('span'); priority.textContent = 'Prioritas ' + priorityLabels[task.priority]; meta.append(priority);
        if (task.subtasks?.length) { const sub = document.createElement('span'); sub.textContent = task.subtasks.filter((item) => item.done).length + '/' + task.subtasks.length + ' langkah'; meta.append(sub); }
        content.append(meta); row.append(toggle, content); list.append(row);
      });
    }
    function renderEditor() {
      const task = editing;
      if (!task) { editor.innerHTML = '<p class="room-kicker">Detail tugas</p><h2>Pilih satu tugas</h2><p class="room-lead">Judul, catatan, dan langkah kecilnya akan muncul di sini.</p>'; return; }
      editor.innerHTML = '<form id="task-edit"><label class="field-label">Judul<input name="title" maxlength="160" required></label><label class="field-label">Deskripsi<textarea name="note" maxlength="1200" placeholder="Tambahkan konteks bila perlu"></textarea></label><div class="field-row"><label class="field-label">Tenggat<input name="due" type="date"></label><label class="field-label">Prioritas<select name="priority"><option value="low">Rendah</option><option value="mid">Sedang</option><option value="high">Tinggi</option></select></label></div><section><p class="room-kicker">Langkah kecil</p><div class="subtask-list"></div><div class="subtask-add"><label class="sr-only" for="subtask-title">Tambah subtugas</label><input id="subtask-title" name="subtask" maxlength="120" placeholder="Tambah langkah"><button type="button" data-action="add-subtask" aria-label="Tambah subtugas">+</button></div></section><div class="editor-actions"><button class="clay-button" type="button" data-action="delete">Hapus</button><div><button class="quiet-button" type="button" data-action="cancel">Tutup</button><button class="solid-button" type="submit">Simpan</button></div></div></form><div class="focus-slot"></div>';
      const form = editor.querySelector('#task-edit'); form.elements.title.value = task.title; form.elements.note.value = task.note || ''; form.elements.due.value = task.due || ''; form.elements.priority.value = task.priority;
      renderSubtasks();
      if (RK.experiments?.focus) RK.experiments.focus.mount(task, editor.querySelector('.focus-slot'));
    }
    function renderSubtasks() {
      const box = editor.querySelector('.subtask-list'); if (!box) return; box.replaceChildren();
      (editing.subtasks || []).forEach((item) => {
        const row = document.createElement('label'); row.className = 'subtask-row'; const check = document.createElement('input'); check.type = 'checkbox'; check.checked = item.done; check.dataset.subtaskId = item.id; check.setAttribute('aria-label', 'Tandai ' + item.title);
        const text = document.createElement('span'); text.textContent = item.title; if (item.done) text.style.textDecoration = 'line-through';
        const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'subtask-remove'; remove.dataset.action = 'remove-subtask'; remove.dataset.subtaskId = item.id; remove.textContent = '×'; remove.setAttribute('aria-label', 'Hapus subtugas ' + item.title); row.append(check, text, remove); box.append(row);
      });
    }
    function refresh() { renderList(); if (selectedId) { editing = taskRecords().find((item) => item.id === selectedId) || editing; renderEditor(); } }
    host.addEventListener('submit', (event) => {
      if (event.target.id === 'quick-add') {
        event.preventDefault(); const input = event.target.elements.title, title = input.value.trim();
        if (!title) { RK.ui.toast('Judul tugas tidak boleh kosong.'); input.focus(); return; }
        const task = newTask(title);
        if (!isTaskRecord(task)) { RK.ui.toast('Tugas belum bisa disimpan. Periksa kembali isinya.'); return; }
        filter = 'open'; priorityFilter = 'all'; input.value = '';
        if (updateTaskRecords((items) => [...items, task])) { RK.ui.toast('Tugas ditambahkan.'); input.focus(); }
      }
      if (event.target.id === 'task-edit') {
        event.preventDefault(); const form = event.target, title = form.elements.title.value.trim();
        if (!title) { RK.ui.toast('Judul tugas tidak boleh kosong.'); form.elements.title.focus(); return; }
        const next = { ...editing, title, note: form.elements.note.value.trim(), due: form.elements.due.value || null, priority: form.elements.priority.value, subtasks: editing.subtasks || [], updatedAt: stamp() };
        if (!isTaskRecord(next)) { RK.ui.toast('Perubahan belum bisa disimpan. Periksa tenggat dan prioritasnya.'); return; }
        filter = next.done ? 'done' : 'open'; priorityFilter = 'all';
        if (updateTaskRecords((items) => items.map((item) => item.id === next.id ? next : item))) RK.ui.toast('Tugas disimpan.');
      }
    });
    host.addEventListener('change', (event) => {
      if (event.target.matches('[data-subtask-id][type="checkbox"]') && editing) { editing.subtasks = editing.subtasks.map((item) => item.id === event.target.dataset.subtaskId ? { ...item, done: event.target.checked } : item); renderSubtasks(); }
      if (event.target.id === 'priority-filter') { priorityFilter = event.target.value; renderList(); }
    });
    host.addEventListener('click', (event) => {
      const filterButton = event.target.closest('[data-filter]'); if (filterButton) { filter = filterButton.dataset.filter; renderList(); return; }
      const action = event.target.closest('[data-action]'); if (!action) return;
      const row = action.closest('.task-row'); const taskId = action.dataset.taskId || row?.dataset.taskId;
      if (action.dataset.action === 'select') { selectedId = taskId; editing = taskRecords().find((item) => item.id === taskId) || null; renderEditor(); }
      if (action.dataset.action === 'toggle') {
        const target = row; target?.classList.add('completing'); root.setTimeout(() => updateTaskRecords((items) => items.map((item) => item?.id === taskId ? { ...item, done: !item.done, doneAt: item.done ? null : stamp(), updatedAt: stamp() } : item)), 150);
      }
      if (action.dataset.action === 'cancel') { selectedId = null; editing = null; renderEditor(); }
      if (action.dataset.action === 'add-subtask' && editing) { const input = editor.querySelector('[name="subtask"]'), title = input.value.trim(); if (!title) return; editing.subtasks = [...(editing.subtasks || []), { id: RK.store.createId(), title, done: false }]; input.value = ''; renderSubtasks(); editor.querySelector('[name="subtask"]').focus(); }
      if (action.dataset.action === 'remove-subtask' && editing) { editing.subtasks = editing.subtasks.filter((item) => item.id !== action.dataset.subtaskId); renderSubtasks(); }
      if (action.dataset.action === 'delete' && editing && !deletePending) {
        const candidate = editing; deletePending = true;
        RK.ui.confirm('Tugas ini akan dihapus. Kamu bisa mengurungkannya selama beberapa detik setelahnya.', 'Hapus tugas?').then((confirmed) => {
          deletePending = false;
          if (!confirmed) return;
          const deleted = taskRecords().find((item) => item.id === candidate.id) || candidate;
          selectedId = null; editing = null;
          if (!updateTaskRecords((items) => items.filter((item) => item?.id !== deleted.id))) { selectedId = deleted.id; editing = deleted; renderEditor(); return; }
          RK.ui.toast('Tugas dihapus', { label: 'Urungkan', run: () => updateTaskRecords((items) => items.some((item) => item?.id === deleted.id) ? items : [...items, deleted]) });
        });
      }
    });
    host.addEventListener('keydown', (event) => { if (event.target.name === 'subtask' && event.key === 'Enter') { event.preventDefault(); editor.querySelector('[data-action="add-subtask"]')?.click(); } });
    const unsubscribe = RK.store.subscribe((key) => { if (key === 'tasks') refresh(); });
    host._dispose = unsubscribe; renderList(); renderEditor();
  }
  RK.rooms = RK.rooms || {}; RK.rooms.tasks = { render };
})(window);
