(function (root) {
  const RK = root.RK = root.RK || {};
  const weekdays = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const monthFormatter = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' });
  const longDateFormatter = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  let invalidEventsNotified = false;

  function dateKey(date) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  }

  function validDateKey(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }

  function validTime(value) { return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value); }

  function validLocalDateTime(dateValue, timeValue) {
    if (!validDateKey(dateValue) || !validTime(timeValue)) return false;
    const [year, month, day] = dateValue.split('-').map(Number);
    const [hour, minute] = timeValue.split(':').map(Number);
    const date = new Date(year, month - 1, day, hour, minute);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day && date.getHours() === hour && date.getMinutes() === minute;
  }

  function isEventRecord(item) {
    return Boolean(item && typeof item.id === 'string' && typeof item.title === 'string' && item.title.trim() &&
      typeof item.description === 'string' && validLocalDateTime(item.date, item.time) &&
      typeof item.createdAt === 'string' && typeof item.updatedAt === 'string');
  }

  function localDate(dateValue, timeValue) {
    const [year, month, day] = dateValue.split('-').map(Number);
    const [hour, minute] = timeValue.split(':').map(Number);
    return new Date(year, month - 1, day, hour, minute);
  }

  function prettyDate(dateValue) {
    if (!validDateKey(dateValue)) return 'Tanggal belum tersedia';
    const [year, month, day] = dateValue.split('-').map(Number);
    return longDateFormatter.format(new Date(year, month - 1, day));
  }

  function render(host) {
    invalidEventsNotified = false;
    const now = new Date();
    let monthCursor = new Date(now.getFullYear(), now.getMonth(), 1);
    let selectedDate = RK.ui.localDateKey(now);
    let editingId = null;

    const shell = document.createElement('section'); shell.className = 'calendar-room';
    const intro = document.createElement('div'); intro.className = 'calendar-intro';
    const kicker = document.createElement('p'); kicker.className = 'room-kicker'; kicker.textContent = 'Rencana yang punya ruang';
    const lead = document.createElement('p'); lead.className = 'room-lead'; lead.textContent = 'Lihat agenda dan tenggat tugas dengan tenang, satu tanggal pada satu waktu.';
    intro.append(kicker, lead);

    const layout = document.createElement('div'); layout.className = 'calendar-layout';
    const monthPanel = document.createElement('section'); monthPanel.className = 'room-card calendar-month-panel';
    const monthToolbar = document.createElement('div'); monthToolbar.className = 'calendar-month-toolbar';
    const previous = document.createElement('button'); previous.type = 'button'; previous.className = 'calendar-nav-button'; previous.setAttribute('aria-label', 'Bulan sebelumnya'); previous.textContent = '‹';
    const monthTitle = document.createElement('h2'); monthTitle.className = 'calendar-month-title'; monthTitle.setAttribute('aria-live', 'polite');
    const todayButton = document.createElement('button'); todayButton.type = 'button'; todayButton.className = 'quiet-button calendar-today-button'; todayButton.textContent = 'Hari ini';
    const next = document.createElement('button'); next.type = 'button'; next.className = 'calendar-nav-button'; next.setAttribute('aria-label', 'Bulan berikutnya'); next.textContent = '›';
    monthToolbar.append(previous, monthTitle, todayButton, next);
    const grid = document.createElement('div'); grid.className = 'calendar-grid'; grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', 'Kalender bulanan');
    const dayHeadings = document.createElement('div'); dayHeadings.className = 'calendar-weekdays';
    weekdays.forEach((name) => { const day = document.createElement('span'); day.textContent = name; dayHeadings.append(day); });
    const legend = document.createElement('div'); legend.className = 'calendar-legend';
    [['is-agenda', 'Agenda'], ['is-deadline', 'Tenggat tugas']].forEach(([className, label]) => {
      const item = document.createElement('span'); item.className = 'calendar-legend-item';
      const marker = document.createElement('span'); marker.className = 'calendar-marker ' + className; marker.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span'); text.textContent = label; item.append(marker, text); legend.append(item);
    });
    monthPanel.append(monthToolbar, dayHeadings, grid, legend);

    const side = document.createElement('div'); side.className = 'calendar-side';
    const selectedPanel = document.createElement('section'); selectedPanel.className = 'room-card calendar-selected-panel';
    const selectedHeading = document.createElement('div'); selectedHeading.className = 'calendar-selected-heading';
    const selectedTitle = document.createElement('h2'); selectedTitle.className = 'calendar-selected-title';
    const addButton = document.createElement('button'); addButton.type = 'button'; addButton.className = 'solid-button calendar-add-button'; addButton.textContent = '+ Agenda';
    selectedHeading.append(selectedTitle, addButton);
    const selectedList = document.createElement('div'); selectedList.className = 'calendar-selected-list'; selectedList.setAttribute('aria-live', 'polite');
    const formHost = document.createElement('div'); formHost.className = 'calendar-form-host';
    selectedPanel.append(selectedHeading, selectedList, formHost);

    const upcomingPanel = document.createElement('section'); upcomingPanel.className = 'room-card calendar-upcoming-panel';
    const upcomingTitle = document.createElement('h2'); upcomingTitle.className = 'calendar-upcoming-title'; upcomingTitle.textContent = 'Agenda mendatang';
    const upcomingList = document.createElement('div'); upcomingList.className = 'calendar-upcoming-list'; upcomingList.setAttribute('aria-live', 'polite');
    upcomingPanel.append(upcomingTitle, upcomingList);
    side.append(selectedPanel, upcomingPanel);
    layout.append(monthPanel, side); shell.append(intro, layout); host.append(shell);

    function storedEvents() {
      const value = RK.store.get('calendarEvents', []);
      if (!Array.isArray(value)) return [];
      const valid = value.filter(isEventRecord);
      if (valid.length !== value.length && !invalidEventsNotified) {
        invalidEventsNotified = true;
        RK.ui.toast('Sebagian agenda lama belum dapat ditampilkan. Data aslinya tetap tersimpan.');
      }
      return valid;
    }

    function storedTasks() {
      const value = RK.store.get('tasks', []);
      if (!Array.isArray(value)) return [];
      return value.filter((task) => task && typeof task.id === 'string' && typeof task.title === 'string' && task.title.trim() && validDateKey(task.due));
    }

    function rawEvents() {
      if (RK.store.isWritable && !RK.store.isWritable('calendarEvents')) {
        RK.ui.toast('Data agenda lama belum bisa diubah. Pulihkan cadangan yang sesuai terlebih dahulu.');
        return null;
      }
      const value = RK.store.get('calendarEvents', []);
      if (!Array.isArray(value)) { RK.ui.toast('Daftar agenda belum bisa dibaca. Data lainnya tetap aman.'); return null; }
      return value;
    }

    function persistEvents(value) {
      if (!rawEvents()) return false;
      RK.store.set('calendarEvents', value);
      return !(RK.store.lastWriteSucceeded && !RK.store.lastWriteSucceeded());
    }

    function monthLabel() {
      const text = monthFormatter.format(monthCursor);
      return text.charAt(0).toLocaleUpperCase('id-ID') + text.slice(1);
    }

    function drawMonth(events, tasks) {
      monthTitle.textContent = monthLabel();
      grid.replaceChildren();
      const first = new Date(monthCursor.getFullYear(), monthCursor.getMonth(), 1);
      const start = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay());
      const todayKey = RK.ui.localDateKey();
      for (let index = 0; index < 42; index += 1) {
        const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
        const key = dateKey(day);
        const dayEvents = events.filter((item) => item.date === key);
        const dayTasks = tasks.filter((item) => item.due === key);
        const button = document.createElement('button'); button.type = 'button'; button.className = 'calendar-day';
        if (day.getMonth() !== monthCursor.getMonth()) button.classList.add('is-outside-month');
        if (key === todayKey) button.classList.add('is-today');
        if (key === selectedDate) button.classList.add('is-selected');
        button.setAttribute('aria-pressed', String(key === selectedDate));
        const accessibleCounts = [];
        if (dayEvents.length) accessibleCounts.push(dayEvents.length + (dayEvents.length === 1 ? ' agenda' : ' agenda'));
        if (dayTasks.length) accessibleCounts.push(dayTasks.length + (dayTasks.length === 1 ? ' tenggat tugas' : ' tenggat tugas'));
        button.setAttribute('aria-label', prettyDate(key) + (key === todayKey ? ', hari ini' : '') + (accessibleCounts.length ? ', ' + accessibleCounts.join(', ') : ''));
        const number = document.createElement('span'); number.className = 'calendar-day-number'; number.textContent = String(day.getDate()); button.append(number);
        const markers = document.createElement('span'); markers.className = 'calendar-markers'; markers.setAttribute('aria-hidden', 'true');
        if (dayEvents.length) { const marker = document.createElement('span'); marker.className = 'calendar-marker is-agenda'; markers.append(marker); }
        if (dayTasks.length) { const marker = document.createElement('span'); marker.className = 'calendar-marker is-deadline'; markers.append(marker); }
        const total = dayEvents.length + dayTasks.length;
        if (total) { const countBadge = document.createElement('span'); countBadge.className = 'calendar-day-count'; countBadge.textContent = String(total); markers.append(countBadge); }
        button.append(markers);
        button.addEventListener('click', () => {
          selectedDate = key; monthCursor = new Date(day.getFullYear(), day.getMonth(), 1); editingId = null; drawAll();
        });
        grid.append(button);
      }
    }

    function makeEntry(entry, isTask) {
      const card = document.createElement('article'); card.className = 'calendar-entry' + (isTask ? ' is-deadline' : ' is-agenda');
      const type = document.createElement('span'); type.className = 'calendar-entry-type'; type.textContent = isTask ? 'Tenggat tugas' : 'Agenda';
      const title = document.createElement('h3'); title.className = 'calendar-entry-title'; title.textContent = entry.title;
      const time = document.createElement('p'); time.className = 'calendar-entry-time'; time.textContent = isTask ? 'Batas hari ini · tugas tanpa jam khusus' : entry.time;
      card.append(type, title, time);
      if (isTask && entry.done) { const done = document.createElement('span'); done.className = 'calendar-entry-done'; done.textContent = 'Sudah selesai'; card.append(done); }
      if (!isTask && entry.description) { const description = document.createElement('p'); description.className = 'calendar-entry-description'; description.textContent = entry.description; card.append(description); }
      const actions = document.createElement('div'); actions.className = 'calendar-entry-actions';
      if (isTask) {
        const openTask = document.createElement('span'); openTask.className = 'calendar-entry-source'; openTask.textContent = 'Dikelola di ruang Tugas'; actions.append(openTask);
      } else {
        const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'calendar-text-button'; edit.textContent = 'Ubah';
        edit.addEventListener('click', () => { editingId = entry.id; drawForm(); });
        const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'calendar-text-button is-remove'; remove.textContent = 'Hapus';
        remove.addEventListener('click', async () => {
          const approved = await RK.ui.confirm('Agenda ini akan dihapus dari kalender.', 'Hapus agenda?');
          if (!approved) return;
          const current = rawEvents(); if (!current) return;
          if (!persistEvents(current.filter((item) => !item || item.id !== entry.id))) return;
          RK.ui.toast('Agenda dihapus.'); editingId = null; drawAll();
        });
        actions.append(edit, remove);
      }
      card.append(actions);
      return card;
    }

    function drawSelected(events, tasks) {
      selectedTitle.textContent = prettyDate(selectedDate);
      selectedList.replaceChildren();
      const items = [];
      events.filter((item) => item.date === selectedDate).forEach((item) => items.push({ item, isTask: false, sortTime: item.time }));
      tasks.filter((item) => item.due === selectedDate).forEach((item) => items.push({ item, isTask: true, sortTime: '23:59' }));
      items.sort((a, b) => a.sortTime.localeCompare(b.sortTime) || Number(a.isTask) - Number(b.isTask));
      if (!items.length) {
        const empty = document.createElement('div'); empty.className = 'empty-state calendar-empty';
        empty.textContent = 'Belum ada agenda atau tenggat pada tanggal ini.';
        const hint = document.createElement('small'); hint.textContent = 'Sisakan ruang untuk rencana baru, atau nikmati hari yang lebih lapang.'; empty.append(hint); selectedList.append(empty);
      } else items.forEach(({ item, isTask }) => selectedList.append(makeEntry(item, isTask)));
    }

    function drawForm() {
      formHost.replaceChildren();
      const existing = editingId ? storedEvents().find((item) => item.id === editingId) : null;
      if (editingId && !existing) { editingId = null; return; }
      const form = document.createElement('form'); form.className = 'calendar-form';
      const heading = document.createElement('h3'); heading.textContent = existing ? 'Ubah agenda' : 'Agenda baru';
      const titleLabel = document.createElement('label'); titleLabel.className = 'field-label'; titleLabel.textContent = 'Judul agenda';
      const titleInput = document.createElement('input'); titleInput.type = 'text'; titleInput.name = 'title'; titleInput.maxLength = 140; titleInput.required = true; titleInput.placeholder = 'Misalnya, bertemu teman'; titleInput.value = existing?.title || ''; titleLabel.append(titleInput);
      const dateLabel = document.createElement('label'); dateLabel.className = 'field-label'; dateLabel.textContent = 'Tanggal';
      const dateInput = document.createElement('input'); dateInput.type = 'date'; dateInput.name = 'date'; dateInput.required = true; dateInput.value = existing?.date || selectedDate; dateLabel.append(dateInput);
      const timeLabel = document.createElement('label'); timeLabel.className = 'field-label'; timeLabel.textContent = 'Jam';
      const timeInput = document.createElement('input'); timeInput.type = 'time'; timeInput.name = 'time'; timeInput.required = true; timeInput.value = existing?.time || '09:00'; timeLabel.append(timeInput);
      const dateTimeRow = document.createElement('div'); dateTimeRow.className = 'calendar-datetime-row'; dateTimeRow.append(dateLabel, timeLabel);
      const descriptionLabel = document.createElement('label'); descriptionLabel.className = 'field-label'; descriptionLabel.textContent = 'Deskripsi (opsional)';
      const descriptionInput = document.createElement('textarea'); descriptionInput.name = 'description'; descriptionInput.rows = 3; descriptionInput.placeholder = 'Tambahkan keterangan kecil jika perlu'; descriptionInput.value = existing?.description || ''; descriptionLabel.append(descriptionInput);
      const actions = document.createElement('div'); actions.className = 'calendar-form-actions';
      const cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'quiet-button'; cancel.textContent = 'Batal'; cancel.addEventListener('click', () => { editingId = null; drawForm(); });
      const save = document.createElement('button'); save.type = 'submit'; save.className = 'solid-button'; save.textContent = 'Simpan agenda'; actions.append(cancel, save);
      form.append(heading, titleLabel, dateTimeRow, descriptionLabel, actions);
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const titleValue = titleInput.value.trim();
        const dateValue = dateInput.value;
        const timeValue = timeInput.value;
        if (!titleValue) { RK.ui.toast('Judul agenda perlu diisi.'); titleInput.focus(); return; }
        if (!validLocalDateTime(dateValue, timeValue)) { RK.ui.toast('Periksa kembali tanggal dan jam agenda.'); dateInput.focus(); return; }
        const current = rawEvents(); if (!current) return;
        const old = existing ? current.find((item) => item && item.id === existing.id) : null;
        if (existing && !old) { RK.ui.toast('Agenda ini sudah tidak tersedia. Muat ulang pilihanmu.'); editingId = null; drawAll(); return; }
        const stamp = new Date().toISOString();
        const entry = { id: existing?.id || RK.store.createId(), title: titleValue, description: descriptionInput.value.trim(), date: dateValue, time: timeValue, createdAt: existing?.createdAt || stamp, updatedAt: stamp };
        const nextEvents = existing ? current.map((item) => item && item.id === existing.id ? entry : item) : [...current, entry];
        if (!persistEvents(nextEvents)) return;
        selectedDate = dateValue; monthCursor = new Date(Number(dateValue.slice(0, 4)), Number(dateValue.slice(5, 7)) - 1, 1); editingId = null;
        RK.ui.toast(existing ? 'Agenda diperbarui.' : 'Agenda tersimpan.'); drawAll();
      });
      formHost.append(form);
      titleInput.focus();
    }

    function drawUpcoming(events, tasks) {
      upcomingList.replaceChildren();
      const now = new Date();
      const upcoming = [];
      events.forEach((item) => {
        const at = localDate(item.date, item.time);
        if (at >= now) upcoming.push({ item, isTask: false, at });
      });
      tasks.filter((item) => !item.done).forEach((item) => {
        const at = localDate(item.due, '23:59');
        if (at >= now) upcoming.push({ item, isTask: true, at });
      });
      upcoming.sort((a, b) => a.at - b.at);
      if (!upcoming.length) {
        const empty = document.createElement('div'); empty.className = 'empty-state calendar-empty'; empty.textContent = 'Belum ada agenda mendatang.'; upcomingList.append(empty); return;
      }
      upcoming.forEach(({ item, isTask, at }) => {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'calendar-upcoming-item' + (isTask ? ' is-deadline' : ' is-agenda');
        const kind = document.createElement('span'); kind.className = 'calendar-upcoming-kind'; kind.textContent = isTask ? 'Tenggat tugas' : 'Agenda';
        const title = document.createElement('strong'); title.textContent = item.title;
        const time = document.createElement('span'); time.className = 'calendar-upcoming-time'; time.textContent = isTask ? prettyDate(item.due) : prettyDate(item.date) + ' · ' + item.time;
        button.append(kind, title, time);
        button.addEventListener('click', () => {
          selectedDate = isTask ? item.due : item.date; monthCursor = new Date(at.getFullYear(), at.getMonth(), 1); editingId = null; drawAll();
        });
        upcomingList.append(button);
      });
    }

    function drawAll() {
      const events = storedEvents();
      const tasks = storedTasks();
      drawMonth(events, tasks);
      drawSelected(events, tasks);
      drawUpcoming(events, tasks);
      if (!editingId) formHost.replaceChildren();
    }

    previous.addEventListener('click', () => { monthCursor = new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1); selectedDate = dateKey(monthCursor); editingId = null; drawAll(); });
    next.addEventListener('click', () => { monthCursor = new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1); selectedDate = dateKey(monthCursor); editingId = null; drawAll(); });
    todayButton.addEventListener('click', () => { const current = new Date(); monthCursor = new Date(current.getFullYear(), current.getMonth(), 1); selectedDate = dateKey(current); editingId = null; drawAll(); });
    addButton.addEventListener('click', () => { editingId = null; drawForm(); });

    drawAll();
  }

  RK.rooms = RK.rooms || {};
  RK.rooms.calendar = { render };
})(window);
