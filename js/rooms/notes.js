(function (root) {
  const RK = root.RK = root.RK || {};
  const dateFormatter = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

  function isNoteRecord(note) {
    return Boolean(note && typeof note.id === 'string' && typeof note.title === 'string' && note.title.trim() &&
      typeof note.body === 'string' && Array.isArray(note.tags) && note.tags.every((tag) => typeof tag === 'string') &&
      typeof note.createdAt === 'string' && typeof note.updatedAt === 'string');
  }

  function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Waktu belum tersedia' : dateFormatter.format(date);
  }

  function render(host) {
    let selectedId = null;
    let isNewNote = false;
    let query = '';
    let warnedAboutRecords = false;
    const shell = document.createElement('section');
    shell.className = 'notes-room';

    const intro = document.createElement('div');
    intro.className = 'notes-intro';
    const kicker = document.createElement('p'); kicker.className = 'room-kicker'; kicker.textContent = 'Ide, tautan, dan hal kecil';
    const lead = document.createElement('p'); lead.className = 'room-lead'; lead.textContent = 'Simpan yang ingin kamu ingat, lalu temukan lagi saat dibutuhkan.';
    intro.append(kicker, lead);

    const toolbar = document.createElement('div'); toolbar.className = 'notes-toolbar';
    const searchLabel = document.createElement('label'); searchLabel.className = 'notes-search-label';
    const searchCaption = document.createElement('span'); searchCaption.className = 'sr-only'; searchCaption.textContent = 'Cari catatan';
    const search = document.createElement('input'); search.type = 'search'; search.placeholder = 'Cari judul atau isi catatan'; search.setAttribute('aria-label', 'Cari judul atau isi catatan');
    search.addEventListener('input', () => { query = search.value.trim().toLocaleLowerCase('id-ID'); drawList(); });
    searchLabel.append(searchCaption, search);
    const addButton = document.createElement('button'); addButton.type = 'button'; addButton.className = 'solid-button'; addButton.textContent = '+ Catatan baru';
    addButton.addEventListener('click', () => { query = ''; search.value = ''; selectedId = null; isNewNote = true; drawList(); drawEditor(); titleInput?.focus(); });
    toolbar.append(searchLabel, addButton);

    const workspace = document.createElement('div'); workspace.className = 'notes-workspace';
    const listPanel = document.createElement('section'); listPanel.className = 'room-card notes-list-panel';
    const listHeading = document.createElement('div'); listHeading.className = 'notes-list-heading';
    const listTitle = document.createElement('h2'); listTitle.textContent = 'Kumpulan catatan';
    const count = document.createElement('span'); count.className = 'notes-count';
    listHeading.append(listTitle, count);
    const list = document.createElement('div'); list.className = 'notes-list'; list.setAttribute('aria-live', 'polite');
    listPanel.append(listHeading, list);

    const editorPanel = document.createElement('section'); editorPanel.className = 'room-card notes-editor-panel'; editorPanel.setAttribute('aria-label', 'Editor catatan');
    workspace.append(listPanel, editorPanel);
    shell.append(intro, toolbar, workspace); host.append(shell);

    let titleInput = null;

    function records() {
      const stored = RK.store.get('notes', []);
      if (!Array.isArray(stored)) return [];
      const valid = stored.filter(isNoteRecord);
      if (!warnedAboutRecords && valid.length !== stored.length) {
        warnedAboutRecords = true;
        RK.ui.toast('Sebagian catatan lama belum bisa ditampilkan. Data aslinya tetap tersimpan.');
      }
      return valid.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    }

    function rawRecords() {
      if (RK.store.isWritable && !RK.store.isWritable('notes')) {
        RK.ui.toast('Catatan lama belum bisa diubah. Pulihkan cadangan yang sesuai terlebih dahulu.');
        return null;
      }
      const value = RK.store.get('notes', []);
      if (!Array.isArray(value)) {
        RK.ui.toast('Daftar catatan belum bisa dibaca. Data lainnya tetap aman.');
        return null;
      }
      return value;
    }

    function saveRecords(next) {
      if (!rawRecords()) return false;
      RK.store.set('notes', next);
      if (RK.store.lastWriteSucceeded && !RK.store.lastWriteSucceeded()) return false;
      return true;
    }

    function drawList() {
      const all = records();
      const shown = all.filter((note) => (note.title + '\n' + note.body).toLocaleLowerCase('id-ID').includes(query));
      count.textContent = all.length + ' catatan';
      list.replaceChildren();
      if (!all.length) {
        const empty = document.createElement('div'); empty.className = 'empty-state';
        empty.textContent = 'Belum ada catatan di sini. Simpan ide kecil pertamamu kapan saja.';
        list.append(empty); return;
      }
      if (!shown.length) {
        const empty = document.createElement('div'); empty.className = 'empty-state'; empty.textContent = 'Belum ada catatan yang cocok. Coba kata pencarian lain.';
        list.append(empty); return;
      }
      shown.forEach((note) => {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'notes-list-item';
        button.setAttribute('aria-pressed', String(selectedId === note.id));
        const title = document.createElement('strong'); title.className = 'notes-item-title'; title.textContent = note.title;
        const snippet = document.createElement('span'); snippet.className = 'notes-item-snippet'; snippet.textContent = note.body;
        const meta = document.createElement('span'); meta.className = 'notes-item-meta'; meta.textContent = 'Diperbarui ' + formatDate(note.updatedAt);
        button.append(title, snippet);
        if (note.tags.length) {
          const tags = document.createElement('span'); tags.className = 'notes-tags';
          note.tags.forEach((tag) => { const chip = document.createElement('span'); chip.textContent = tag; tags.append(chip); });
          button.append(tags);
        }
        button.append(meta);
        button.addEventListener('click', () => { selectedId = note.id; isNewNote = false; drawList(); drawEditor(); });
        list.append(button);
      });
    }

    function drawEditor() {
      editorPanel.replaceChildren();
      const selected = selectedId ? records().find((note) => note.id === selectedId) : null;
      if (!isNewNote && !selected) {
        const empty = document.createElement('div'); empty.className = 'notes-editor-empty';
        const heading = document.createElement('h2'); heading.textContent = 'Satu tempat untuk ide kecil';
        const message = document.createElement('p'); message.textContent = 'Pilih catatan dari daftar, atau mulai menulis yang baru.';
        empty.append(heading, message); editorPanel.append(empty); return;
      }

      const form = document.createElement('form'); form.className = 'notes-form';
      const heading = document.createElement('h2'); heading.textContent = isNewNote ? 'Catatan baru' : 'Ubah catatan';
      const titleLabel = document.createElement('label'); titleLabel.className = 'field-label'; titleLabel.textContent = 'Judul';
      titleInput = document.createElement('input'); titleInput.type = 'text'; titleInput.name = 'title'; titleInput.maxLength = 120; titleInput.required = true; titleInput.autocomplete = 'off'; titleInput.placeholder = 'Misalnya, ide untuk akhir pekan'; titleInput.value = selected?.title || '';
      titleLabel.append(titleInput);
      const bodyLabel = document.createElement('label'); bodyLabel.className = 'field-label'; bodyLabel.textContent = 'Isi catatan';
      const bodyInput = document.createElement('textarea'); bodyInput.name = 'body'; bodyInput.required = true; bodyInput.rows = 9; bodyInput.placeholder = 'Tulis ide, informasi, atau tautan yang ingin kamu simpan'; bodyInput.value = selected?.body || '';
      bodyLabel.append(bodyInput);
      const tagsLabel = document.createElement('label'); tagsLabel.className = 'field-label'; tagsLabel.textContent = 'Kategori atau tag';
      const tagsInput = document.createElement('input'); tagsInput.type = 'text'; tagsInput.name = 'tags'; tagsInput.placeholder = 'Pisahkan beberapa tag dengan koma'; tagsInput.value = (selected?.tags || []).join(', ');
      tagsLabel.append(tagsInput);
      const dateInfo = document.createElement('p'); dateInfo.className = 'notes-date-info';
      dateInfo.textContent = selected ? 'Dibuat ' + formatDate(selected.createdAt) + ' · Diperbarui ' + formatDate(selected.updatedAt) : 'Catatan akan tersimpan di perangkat ini.';
      const actions = document.createElement('div'); actions.className = 'notes-form-actions';
      const cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'quiet-button'; cancel.textContent = 'Batal';
      cancel.addEventListener('click', () => {
        if (isNewNote) { isNewNote = false; selectedId = null; drawList(); }
        drawEditor();
      });
      const actionGroup = document.createElement('div'); actionGroup.className = 'notes-form-action-group';
      if (selected) {
        const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'clay-button'; remove.textContent = 'Hapus';
        remove.addEventListener('click', async () => {
          const approved = await RK.ui.confirm('Catatan ini akan dihapus dari perangkatmu.', 'Hapus catatan?');
          if (!approved) return;
          const current = rawRecords(); if (!current) return;
          if (!saveRecords(current.filter((note) => !note || note.id !== selected.id))) return;
          selectedId = null; isNewNote = false; RK.ui.toast('Catatan dihapus.'); drawList(); drawEditor();
        });
        actionGroup.append(remove);
      }
      const save = document.createElement('button'); save.type = 'submit'; save.className = 'solid-button'; save.textContent = 'Simpan catatan';
      actionGroup.append(save); actions.append(cancel, actionGroup);
      form.append(heading, titleLabel, bodyLabel, tagsLabel, dateInfo, actions);
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const titleValue = titleInput.value.trim();
        const bodyValue = bodyInput.value.trim();
        if (!titleValue || !bodyValue) { RK.ui.toast('Isi judul dan isi catatan terlebih dahulu.'); (!titleValue ? titleInput : bodyInput).focus(); return; }
        const current = rawRecords(); if (!current) return;
        const now = new Date().toISOString();
        const tags = [...new Set(tagsInput.value.split(',').map((tag) => tag.trim()).filter(Boolean))];
        const note = { id: selected?.id || RK.store.createId(), title: titleValue, body: bodyValue, tags, createdAt: selected?.createdAt || now, updatedAt: now };
        const next = selected ? current.map((item) => item && item.id === selected.id ? note : item) : [...current, note];
        if (!saveRecords(next)) return;
        selectedId = note.id; isNewNote = false;
        if (!selected) { query = ''; search.value = ''; }
        RK.ui.toast(selected ? 'Catatan diperbarui.' : 'Catatan tersimpan.'); drawList(); drawEditor();
      });
      editorPanel.append(form);
    }

    drawList();
    drawEditor();
  }

  RK.rooms = RK.rooms || {};
  RK.rooms.notes = { render };
})(window);
