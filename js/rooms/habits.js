(function (root) {
  const RK = root.RK = root.RK || {};
  const dateFormatter = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const stamp = () => new Date().toISOString();

  function localDateKey(date) {
    const value = date || new Date();
    return [value.getFullYear(), String(value.getMonth() + 1).padStart(2, '0'), String(value.getDate()).padStart(2, '0')].join('-');
  }

  function validDateKey(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }

  function prettyDate(value) {
    if (!validDateKey(value)) return 'Tanggal belum tersedia';
    const [year, month, day] = value.split('-').map(Number);
    const label = dateFormatter.format(new Date(year, month - 1, day));
    return label.charAt(0).toLocaleUpperCase('id-ID') + label.slice(1);
  }

  function isHabitRecord(habit) {
    return Boolean(habit && typeof habit.id === 'string' && typeof habit.name === 'string' && habit.name.trim() &&
      typeof habit.description === 'string' && typeof habit.createdAt === 'string' && typeof habit.updatedAt === 'string' &&
      Array.isArray(habit.completedDates) && habit.completedDates.every(validDateKey));
  }

  function render(host) {
    let selectedDate = RK.ui.localDateKey();
    let filter = 'all';
    let editingId = null;
    let warnedInvalid = false;
    let storageUnavailable = false;
    let invalidRecordCount = 0;

    const shell = document.createElement('section'); shell.className = 'habits-room';
    const intro = document.createElement('div'); intro.className = 'habits-intro';
    const kicker = document.createElement('p'); kicker.className = 'room-kicker'; kicker.textContent = 'Rutinitas kecil yang ingin dirawat';
    const lead = document.createElement('p'); lead.className = 'room-lead'; lead.textContent = 'Tandai langkah yang sudah kamu lakukan. Riwayat tiap tanggal tetap tersimpan.';
    intro.append(kicker, lead);

    const dateBar = document.createElement('div'); dateBar.className = 'habits-date-bar';
    const previous = document.createElement('button'); previous.type = 'button'; previous.className = 'calendar-nav-button habits-previous'; previous.setAttribute('aria-label', 'Hari sebelumnya'); previous.textContent = '‹';
    const dateTitle = document.createElement('h2'); dateTitle.className = 'habits-date-title'; dateTitle.setAttribute('aria-live', 'polite');
    const dateInput = document.createElement('input'); dateInput.type = 'date'; dateInput.className = 'habits-date-input'; dateInput.setAttribute('aria-label', 'Pilih tanggal riwayat'); dateInput.value = selectedDate;
    const todayButton = document.createElement('button'); todayButton.type = 'button'; todayButton.className = 'quiet-button habits-today-button'; todayButton.textContent = 'Hari ini';
    const next = document.createElement('button'); next.type = 'button'; next.className = 'calendar-nav-button habits-next'; next.setAttribute('aria-label', 'Hari berikutnya'); next.textContent = '›';
    dateBar.append(previous, dateTitle, dateInput, todayButton, next);

    const overview = document.createElement('section'); overview.className = 'habits-overview room-card'; overview.setAttribute('aria-label', 'Progres kebiasaan pada tanggal terpilih');
    const overviewCopy = document.createElement('div'); overviewCopy.className = 'habits-overview-copy';
    const progressText = document.createElement('span'); progressText.className = 'habits-progress-text';
    const progressPercent = document.createElement('strong'); progressPercent.className = 'habits-progress-percent';
    overviewCopy.append(progressText, progressPercent);
    const progress = document.createElement('progress'); progress.className = 'habits-progress'; progress.max = 100; progress.value = 0; progress.setAttribute('aria-label', 'Progres kebiasaan pada tanggal terpilih');
    overview.append(overviewCopy, progress);

    const layout = document.createElement('div'); layout.className = 'habits-layout';
    const listPanel = document.createElement('section'); listPanel.className = 'room-card habits-list-panel';
    const listHeading = document.createElement('div'); listHeading.className = 'habits-list-heading';
    const listTitle = document.createElement('h2'); listTitle.textContent = 'Kebiasaanmu';
    const countLabel = document.createElement('span'); countLabel.className = 'habits-count-label';
    listHeading.append(listTitle, countLabel);
    const filters = document.createElement('nav'); filters.className = 'habits-filters'; filters.setAttribute('aria-label', 'Saring status kebiasaan');
    const notice = document.createElement('p'); notice.className = 'habits-notice'; notice.setAttribute('aria-live', 'polite');
    const list = document.createElement('div'); list.className = 'habits-list'; list.setAttribute('aria-live', 'polite');
    listPanel.append(listHeading, filters, notice, list);

    const formPanel = document.createElement('section'); formPanel.className = 'room-card habits-form-panel';
    const form = document.createElement('form'); form.className = 'habits-form'; form.noValidate = true;
    const formTitle = document.createElement('h2'); formTitle.textContent = 'Tambah kebiasaan';
    const nameLabel = document.createElement('label'); nameLabel.className = 'field-label'; nameLabel.textContent = 'Nama kebiasaan';
    const nameInput = document.createElement('input'); nameInput.type = 'text'; nameInput.name = 'name'; nameInput.maxLength = 100; nameInput.required = true; nameInput.placeholder = 'Misalnya, membaca sebentar'; nameInput.autocomplete = 'off'; nameLabel.append(nameInput);
    const descriptionLabel = document.createElement('label'); descriptionLabel.className = 'field-label'; descriptionLabel.textContent = 'Deskripsi (opsional)';
    const descriptionInput = document.createElement('textarea'); descriptionInput.name = 'description'; descriptionInput.rows = 3; descriptionInput.maxLength = 240; descriptionInput.placeholder = 'Catatan singkat tentang kebiasaan ini'; descriptionLabel.append(descriptionInput);
    const formActions = document.createElement('div'); formActions.className = 'habits-form-actions';
    const cancelButton = document.createElement('button'); cancelButton.type = 'button'; cancelButton.className = 'quiet-button'; cancelButton.textContent = 'Batal'; cancelButton.hidden = true;
    const saveButton = document.createElement('button'); saveButton.type = 'submit'; saveButton.className = 'solid-button'; saveButton.textContent = 'Simpan kebiasaan';
    formActions.append(cancelButton, saveButton); form.append(formTitle, nameLabel, descriptionLabel, formActions); formPanel.append(form);
    layout.append(listPanel, formPanel); shell.append(intro, dateBar, overview, layout); host.append(shell);

    function readHabits() {
      const stored = RK.store.get('habits', []);
      storageUnavailable = !Array.isArray(stored) || Boolean(RK.store.isWritable && !RK.store.isWritable('habits'));
      if (storageUnavailable) { invalidRecordCount = 0; return []; }
      const valid = stored.filter(isHabitRecord);
      invalidRecordCount = stored.length - valid.length;
      if (invalidRecordCount && !warnedInvalid) {
        warnedInvalid = true;
        RK.ui.toast(invalidRecordCount + ' data kebiasaan lama belum dapat ditampilkan. Data aslinya tetap tersimpan.');
      }
      return valid.sort((a, b) => a.name.localeCompare(b.name, 'id'));
    }

    function rawHabits() {
      if (RK.store.isWritable && !RK.store.isWritable('habits')) {
        RK.ui.toast('Data kebiasaan lama belum bisa diubah. Pulihkan cadangan yang sesuai terlebih dahulu.');
        return null;
      }
      const stored = RK.store.get('habits', []);
      if (!Array.isArray(stored)) { RK.ui.toast('Daftar kebiasaan belum bisa dibaca. Data lainnya tetap aman.'); return null; }
      return stored;
    }

    function persist(next) {
      if (!rawHabits()) return false;
      RK.store.set('habits', next);
      return !(RK.store.lastWriteSucceeded && !RK.store.lastWriteSucceeded());
    }

    function setSelectedDate(value) {
      if (!validDateKey(value)) { RK.ui.toast('Pilih tanggal yang valid.'); dateInput.value = selectedDate; return; }
      selectedDate = value; dateInput.value = value; draw();
    }

    function renderFilters(habits) {
      const doneCount = habits.filter((habit) => habit.completedDates.includes(selectedDate)).length;
      const counts = { all: habits.length, done: doneCount, open: habits.length - doneCount };
      filters.replaceChildren();
      [['all', 'Semua'], ['open', 'Belum selesai'], ['done', 'Selesai']].forEach(([key, label]) => {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'task-filter'; button.setAttribute('aria-pressed', String(filter === key));
        button.append(document.createTextNode(label));
        const count = document.createElement('span'); count.textContent = String(counts[key]); button.append(count);
        button.addEventListener('click', () => { filter = key; draw(); }); filters.append(button);
      });
    }

    function makeHabitRow(habit, done) {
      const row = document.createElement('article'); row.className = 'habit-row' + (done ? ' is-done' : '');
      const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'habit-toggle'; toggle.setAttribute('aria-pressed', String(done)); toggle.setAttribute('aria-label', done ? 'Batalkan selesai: ' + habit.name : 'Tandai selesai: ' + habit.name); toggle.textContent = done ? '✓' : '';
      toggle.addEventListener('click', () => {
        const current = rawHabits(); if (!current) return;
        const target = current.find((item) => isHabitRecord(item) && item.id === habit.id);
        if (!target) { RK.ui.toast('Kebiasaan ini sudah tidak tersedia.'); draw(); return; }
        const dates = new Set(target.completedDates);
        if (dates.has(selectedDate)) dates.delete(selectedDate); else dates.add(selectedDate);
        const updated = { ...target, completedDates: [...dates].sort(), updatedAt: stamp() };
        if (!persist(current.map((item) => isHabitRecord(item) && item.id === habit.id ? updated : item))) return;
        RK.ui.toast(dates.has(selectedDate) ? 'Kebiasaan ditandai selesai.' : 'Tanda selesai dibatalkan.'); draw();
      });

      const copy = document.createElement('div'); copy.className = 'habit-row-copy';
      const name = document.createElement('h3'); name.className = 'habit-name'; name.textContent = habit.name;
      const status = document.createElement('span'); status.className = 'habit-status'; status.textContent = done ? 'Selesai pada tanggal ini' : 'Belum dilakukan pada tanggal ini';
      copy.append(name, status);
      if (habit.description) { const description = document.createElement('p'); description.className = 'habit-description'; description.textContent = habit.description; copy.append(description); }
      const actions = document.createElement('div'); actions.className = 'habit-actions';
      const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'habit-text-button'; edit.textContent = 'Ubah'; edit.addEventListener('click', () => startEdit(habit));
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'habit-text-button is-remove'; remove.textContent = 'Hapus';
      remove.addEventListener('click', async () => {
        const approved = await RK.ui.confirm('Kebiasaan ini dan riwayat tandanya akan dihapus.', 'Hapus kebiasaan?');
        if (!approved) return;
        const current = rawHabits(); if (!current) return;
        if (!persist(current.filter((item) => !isHabitRecord(item) || item.id !== habit.id))) return;
        if (editingId === habit.id) clearEditor();
        RK.ui.toast('Kebiasaan dihapus.'); draw();
      });
      actions.append(edit, remove); row.append(toggle, copy, actions);
      return row;
    }

    function draw() {
      const habits = readHabits();
      dateTitle.textContent = prettyDate(selectedDate);
      dateInput.value = selectedDate;
      countLabel.textContent = habits.length + (habits.length === 1 ? ' kebiasaan' : ' kebiasaan');
      renderFilters(habits);
      const completed = habits.filter((habit) => habit.completedDates.includes(selectedDate)).length;
      const hasHabits = habits.length > 0;
      overview.hidden = !hasHabits;
      if (hasHabits) {
        const percent = Math.round(completed / habits.length * 100);
        progressText.textContent = completed + ' dari ' + habits.length + ' kebiasaan selesai';
        progressPercent.textContent = percent + '%'; progress.value = percent;
      } else { progressText.textContent = ''; progressPercent.textContent = ''; progress.value = 0; }
      notice.textContent = storageUnavailable
        ? 'Data kebiasaan tidak dapat dibaca. Data lama tidak diubah; periksa penyimpanan atau pulihkan cadangan yang sesuai.'
        : invalidRecordCount ? invalidRecordCount + ' data kebiasaan tersimpan dengan format yang belum dikenali dan tidak diubah.' : '';
      list.replaceChildren();
      if (!habits.length) {
        const empty = document.createElement('div'); empty.className = 'empty-state habits-empty';
        empty.textContent = storageUnavailable ? 'Riwayat kebiasaan belum bisa ditampilkan karena datanya tidak terbaca.' : invalidRecordCount ? 'Ada data kebiasaan tersimpan, tetapi formatnya belum dikenali. Data tersebut tidak dihapus.' : 'Belum ada kebiasaan di rumahmu.';
        if (!storageUnavailable && !invalidRecordCount) { const hint = document.createElement('small'); hint.textContent = 'Tambahkan satu rutinitas kecil yang ingin kamu rawat.'; empty.append(hint); }
        list.append(empty); return;
      }
      const visible = habits.filter((habit) => {
        const done = habit.completedDates.includes(selectedDate);
        return filter === 'all' || (filter === 'done' && done) || (filter === 'open' && !done);
      });
      if (!visible.length) {
        const empty = document.createElement('div'); empty.className = 'empty-state habits-empty';
        empty.textContent = filter === 'done' ? 'Belum ada kebiasaan yang ditandai selesai pada tanggal ini.' : 'Semua kebiasaan sudah selesai pada tanggal ini.';
        list.append(empty); return;
      }
      visible.forEach((habit) => list.append(makeHabitRow(habit, habit.completedDates.includes(selectedDate))));
    }

    function startEdit(habit) {
      editingId = habit.id; formTitle.textContent = 'Ubah kebiasaan'; saveButton.textContent = 'Simpan perubahan'; cancelButton.hidden = false;
      nameInput.value = habit.name; descriptionInput.value = habit.description; nameInput.focus();
    }

    function clearEditor() {
      editingId = null; form.reset(); nameInput.value = ''; descriptionInput.value = '';
      formTitle.textContent = 'Tambah kebiasaan'; saveButton.textContent = 'Simpan kebiasaan'; cancelButton.hidden = true;
    }

    dateInput.addEventListener('change', () => setSelectedDate(dateInput.value));
    previous.addEventListener('click', () => {
      const [year, month, day] = selectedDate.split('-').map(Number); setSelectedDate(localDateKey(new Date(year, month - 1, day - 1)));
    });
    next.addEventListener('click', () => {
      const [year, month, day] = selectedDate.split('-').map(Number); setSelectedDate(localDateKey(new Date(year, month - 1, day + 1)));
    });
    todayButton.addEventListener('click', () => setSelectedDate(RK.ui.localDateKey()));
    cancelButton.addEventListener('click', clearEditor);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const name = nameInput.value.trim();
      if (!name) { RK.ui.toast('Nama kebiasaan perlu diisi.'); nameInput.focus(); return; }
      const current = rawHabits(); if (!current) return;
      const previousHabit = editingId ? current.find((item) => isHabitRecord(item) && item.id === editingId) : null;
      if (editingId && !previousHabit) { RK.ui.toast('Kebiasaan ini sudah tidak tersedia.'); clearEditor(); draw(); return; }
      const now = stamp();
      const habit = {
        id: previousHabit?.id || RK.store.createId(), name, description: descriptionInput.value.trim(),
        createdAt: previousHabit?.createdAt || now, updatedAt: now,
        completedDates: previousHabit ? [...previousHabit.completedDates] : []
      };
      const nextHabits = previousHabit ? current.map((item) => isHabitRecord(item) && item.id === previousHabit.id ? habit : item) : [...current, habit];
      if (!persist(nextHabits)) return;
      clearEditor(); RK.ui.toast(previousHabit ? 'Kebiasaan diperbarui.' : 'Kebiasaan tersimpan.'); draw();
    });

    draw();
  }

  RK.rooms = RK.rooms || {};
  RK.rooms.habits = { render };
})(window);
