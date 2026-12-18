(function (root) {
  const RK = root.RK = root.RK || {};
  const categoryOptions = {
    income: [
      ['gaji', 'Gaji'], ['bonus', 'Bonus'], ['usaha', 'Usaha'], ['lainnya', 'Lainnya']
    ],
    expense: [
      ['makanan', 'Makanan'], ['transportasi', 'Transportasi'], ['tagihan', 'Tagihan'],
      ['belanja', 'Belanja'], ['kesehatan', 'Kesehatan'], ['hiburan', 'Hiburan'], ['lainnya', 'Lainnya']
    ]
  };
  const currency = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 2 });
  const dateFormatter = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

  function currentMonthKey(date) {
    const value = date || new Date();
    return value.getFullYear() + '-' + String(value.getMonth() + 1).padStart(2, '0');
  }

  function validDateKey(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }

  function isTransaction(item) {
    return Boolean(item && typeof item.id === 'string' && ['income', 'expense'].includes(item.type) &&
      typeof item.amount === 'number' && Number.isFinite(item.amount) && item.amount > 0 &&
      Number.isSafeInteger(Math.round(item.amount * 100)) && Math.round(item.amount * 100) > 0 && Math.abs(item.amount * 100 - Math.round(item.amount * 100)) < 1e-7 && validDateKey(item.date) &&
      categoryOptions[item.type].some(([value]) => value === item.category) && typeof item.description === 'string' &&
      typeof item.createdAt === 'string' && typeof item.updatedAt === 'string');
  }

  function prettyMonth(monthKey) {
    const [year, month] = monthKey.split('-').map(Number);
    const value = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1));
    return value.charAt(0).toLocaleUpperCase('id-ID') + value.slice(1);
  }

  function prettyDate(dateKey) {
    const [year, month, day] = dateKey.split('-').map(Number);
    return dateFormatter.format(new Date(year, month - 1, day));
  }

  function categoryLabel(type, value) {
    const option = categoryOptions[type].find(([key]) => key === value);
    return option ? option[1] : value;
  }

  function render(host) {
    let selectedMonth = currentMonthKey();
    let editingId = null;
    let invalidDataNotified = false;
    let invalidRecordCount = 0;
    let storageUnavailable = false;
    let visibleLimit = 100;

    const shell = document.createElement('section'); shell.className = 'finance-room';
    const intro = document.createElement('div'); intro.className = 'finance-intro';
    const kicker = document.createElement('p'); kicker.className = 'room-kicker'; kicker.textContent = 'Melihat uang dengan lebih tenang';
    const lead = document.createElement('p'); lead.className = 'room-lead'; lead.textContent = 'Catat yang masuk dan keluar, lalu pahami gambaran bulanmu.';
    intro.append(kicker, lead);

    const periodBar = document.createElement('div'); periodBar.className = 'finance-period-bar';
    const previous = document.createElement('button'); previous.type = 'button'; previous.className = 'calendar-nav-button'; previous.setAttribute('aria-label', 'Bulan sebelumnya'); previous.textContent = '‹';
    const monthTitle = document.createElement('h2'); monthTitle.className = 'finance-month-title'; monthTitle.setAttribute('aria-live', 'polite');
    const currentButton = document.createElement('button'); currentButton.type = 'button'; currentButton.className = 'quiet-button finance-current-button'; currentButton.textContent = 'Bulan ini';
    const next = document.createElement('button'); next.type = 'button'; next.className = 'calendar-nav-button'; next.setAttribute('aria-label', 'Bulan berikutnya'); next.textContent = '›';
    periodBar.append(previous, monthTitle, currentButton, next);

    const summary = document.createElement('section'); summary.className = 'finance-summary'; summary.setAttribute('aria-label', 'Ringkasan bulan terpilih');
    const stats = [
      ['Pemasukan', 'income', 'finance-income'], ['Pengeluaran', 'expense', 'finance-expense'],
      ['Saldo bersih', 'net', 'finance-net'], ['Jumlah transaksi', 'count', 'finance-count']
    ];
    const values = {};
    stats.forEach(([label, key, className]) => {
      const card = document.createElement('article'); card.className = 'room-card finance-stat ' + className;
      const caption = document.createElement('span'); caption.textContent = label;
      const value = document.createElement('strong'); value.textContent = '—'; value.dataset.summary = key;
      card.append(caption, value); summary.append(card); values[key] = value;
    });
    const balanceNote = document.createElement('p'); balanceNote.className = 'finance-summary-note'; balanceNote.textContent = 'Saldo bersih dihitung dari pemasukan dikurangi pengeluaran pada bulan terpilih.';

    const layout = document.createElement('div'); layout.className = 'finance-layout';
    const history = document.createElement('section'); history.className = 'room-card finance-history';
    const historyHeading = document.createElement('div'); historyHeading.className = 'finance-history-heading';
    const historyTitle = document.createElement('h2'); historyTitle.textContent = 'Riwayat transaksi';
    const historyCount = document.createElement('span'); historyCount.className = 'finance-history-count';
    historyHeading.append(historyTitle, historyCount);
    const filters = document.createElement('div'); filters.className = 'finance-filters';
    const typeFilterLabel = document.createElement('label'); typeFilterLabel.className = 'field-label'; typeFilterLabel.textContent = 'Jenis';
    const typeFilter = document.createElement('select'); typeFilter.setAttribute('aria-label', 'Filter jenis transaksi');
    [['all', 'Semua jenis'], ['income', 'Pemasukan'], ['expense', 'Pengeluaran']].forEach(([value, label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; typeFilter.append(option); });
    typeFilterLabel.append(typeFilter);
    const categoryFilterLabel = document.createElement('label'); categoryFilterLabel.className = 'field-label'; categoryFilterLabel.textContent = 'Kategori';
    const categoryFilter = document.createElement('select'); categoryFilter.setAttribute('aria-label', 'Filter kategori'); categoryFilterLabel.append(categoryFilter);
    const periodFilterLabel = document.createElement('label'); periodFilterLabel.className = 'field-label'; periodFilterLabel.textContent = 'Periode riwayat';
    const periodFilter = document.createElement('select'); periodFilter.setAttribute('aria-label', 'Filter periode riwayat');
    [['all', 'Semua waktu'], ['month', 'Bulan terpilih']].forEach(([value, label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; periodFilter.append(option); });
    periodFilterLabel.append(periodFilter);
    filters.append(typeFilterLabel, categoryFilterLabel, periodFilterLabel);
    const historyNotice = document.createElement('p'); historyNotice.className = 'finance-history-notice'; historyNotice.setAttribute('aria-live', 'polite');
    const transactionList = document.createElement('div'); transactionList.className = 'finance-transaction-list'; transactionList.setAttribute('aria-live', 'polite');
    const loadMoreButton = document.createElement('button'); loadMoreButton.type = 'button'; loadMoreButton.className = 'quiet-button finance-load-more'; loadMoreButton.hidden = true;
    history.append(historyHeading, filters, historyNotice, transactionList, loadMoreButton);

    const formPanel = document.createElement('section'); formPanel.className = 'room-card finance-form-panel';
    const form = document.createElement('form'); form.className = 'finance-form'; form.noValidate = true;
    const formTitle = document.createElement('h2'); formTitle.textContent = 'Tambah transaksi';
    const typeLabel = document.createElement('label'); typeLabel.className = 'field-label'; typeLabel.textContent = 'Jenis transaksi';
    const typeInput = document.createElement('select'); typeInput.name = 'type'; typeInput.required = true;
    [['income', 'Pemasukan'], ['expense', 'Pengeluaran']].forEach(([value, label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; typeInput.append(option); });
    typeLabel.append(typeInput);
    const amountLabel = document.createElement('label'); amountLabel.className = 'field-label'; amountLabel.textContent = 'Nominal (Rp)';
    const amountInput = document.createElement('input'); amountInput.type = 'number'; amountInput.name = 'amount'; amountInput.min = '0'; amountInput.step = 'any'; amountInput.required = true; amountInput.inputMode = 'decimal'; amountInput.placeholder = 'Contoh: 50000'; amountLabel.append(amountInput);
    const dateLabel = document.createElement('label'); dateLabel.className = 'field-label'; dateLabel.textContent = 'Tanggal';
    const dateInput = document.createElement('input'); dateInput.type = 'date'; dateInput.name = 'date'; dateInput.required = true; dateLabel.append(dateInput);
    const categoryFieldLabel = document.createElement('label'); categoryFieldLabel.className = 'field-label'; categoryFieldLabel.textContent = 'Kategori';
    const categoryInput = document.createElement('select'); categoryInput.name = 'category'; categoryInput.required = true; categoryFieldLabel.append(categoryInput);
    const descriptionLabel = document.createElement('label'); descriptionLabel.className = 'field-label'; descriptionLabel.textContent = 'Deskripsi (opsional)';
    const descriptionInput = document.createElement('textarea'); descriptionInput.name = 'description'; descriptionInput.rows = 3; descriptionInput.maxLength = 400; descriptionInput.placeholder = 'Tambahkan keterangan jika perlu'; descriptionLabel.append(descriptionInput);
    const formActions = document.createElement('div'); formActions.className = 'finance-form-actions';
    const cancelButton = document.createElement('button'); cancelButton.type = 'button'; cancelButton.className = 'quiet-button'; cancelButton.textContent = 'Batal'; cancelButton.hidden = true;
    const saveButton = document.createElement('button'); saveButton.type = 'submit'; saveButton.className = 'solid-button'; saveButton.textContent = 'Simpan transaksi';
    formActions.append(cancelButton, saveButton);
    form.append(formTitle, typeLabel, amountLabel, dateLabel, categoryFieldLabel, descriptionLabel, formActions);
    formPanel.append(form);
    layout.append(history, formPanel);
    shell.append(intro, periodBar, summary, balanceNote, layout); host.append(shell);

    function transactions() {
      const stored = RK.store.get('transactions', []);
      storageUnavailable = !Array.isArray(stored) || Boolean(RK.store.isWritable && !RK.store.isWritable('transactions'));
      if (storageUnavailable) { invalidRecordCount = 0; return []; }
      const valid = stored.filter(isTransaction);
      invalidRecordCount = stored.length - valid.length;
      if (invalidRecordCount && !invalidDataNotified) {
        invalidDataNotified = true;
        RK.ui.toast(invalidRecordCount + ' transaksi lama belum dapat ditampilkan. Data aslinya tetap tersimpan.');
      }
      return valid.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
    }

    function rawTransactions() {
      if (RK.store.isWritable && !RK.store.isWritable('transactions')) {
        RK.ui.toast('Data keuangan lama belum bisa diubah. Pulihkan cadangan yang sesuai terlebih dahulu.');
        return null;
      }
      const stored = RK.store.get('transactions', []);
      if (!Array.isArray(stored)) { RK.ui.toast('Daftar transaksi belum bisa dibaca. Data lainnya tetap aman.'); return null; }
      return stored;
    }

    function persist(next) {
      if (!rawTransactions()) return false;
      RK.store.set('transactions', next);
      return !(RK.store.lastWriteSucceeded && !RK.store.lastWriteSucceeded());
    }

    function populateCategorySelect(select, type, includeAll, selectedValue) {
      select.replaceChildren();
      if (includeAll) {
        const allOption = document.createElement('option'); allOption.value = 'all'; allOption.textContent = 'Semua kategori'; select.append(allOption);
      }
      categoryOptions[type].forEach(([value, label]) => {
        const option = document.createElement('option'); option.value = value; option.textContent = label; select.append(option);
      });
      if (selectedValue && [...select.options].some((option) => option.value === selectedValue)) select.value = selectedValue;
      else if (includeAll) select.value = 'all';
    }

    function updateFormCategories(selectedValue) { populateCategorySelect(categoryInput, typeInput.value, false, selectedValue); }
    function updateFilterCategories(selectedValue) {
      categoryFilter.replaceChildren();
      const all = document.createElement('option'); all.value = 'all'; all.textContent = 'Semua kategori'; categoryFilter.append(all);
      const types = typeFilter.value === 'all' ? ['income', 'expense'] : [typeFilter.value];
      const seen = new Set();
      types.forEach((type) => categoryOptions[type].forEach(([value, label]) => {
        if (seen.has(value)) return;
        seen.add(value);
        const option = document.createElement('option'); option.value = value; option.textContent = label; categoryFilter.append(option);
      }));
      if (selectedValue && seen.has(selectedValue)) categoryFilter.value = selectedValue;
      else categoryFilter.value = 'all';
    }

    function defaultDateForMonth() {
      const today = RK.ui.localDateKey();
      return today.slice(0, 7) === selectedMonth ? today : selectedMonth + '-01';
    }

    function clearEditor() {
      editingId = null; form.reset(); typeInput.value = 'income'; updateFormCategories();
      dateInput.value = defaultDateForMonth(); amountInput.value = ''; descriptionInput.value = '';
      formTitle.textContent = 'Tambah transaksi'; saveButton.textContent = 'Simpan transaksi'; cancelButton.hidden = true;
    }

    function renderSummary(all) {
      monthTitle.textContent = prettyMonth(selectedMonth);
      const monthTransactions = all.filter((item) => item.date.slice(0, 7) === selectedMonth);
      const income = monthTransactions.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0);
      const expense = monthTransactions.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0);
      values.income.textContent = currency.format(income);
      values.expense.textContent = currency.format(expense);
      values.net.textContent = currency.format(income - expense);
      values.net.classList.toggle('is-negative', income - expense < 0);
      values.count.textContent = String(monthTransactions.length);
      return monthTransactions;
    }

    function makeTransactionRow(item) {
      const row = document.createElement('article'); row.className = 'finance-transaction ' + (item.type === 'income' ? 'is-income' : 'is-expense');
      const top = document.createElement('div'); top.className = 'finance-transaction-top';
      const type = document.createElement('span'); type.className = 'finance-type-label'; type.textContent = item.type === 'income' ? 'Pemasukan' : 'Pengeluaran';
      const amount = document.createElement('strong'); amount.className = 'finance-transaction-amount'; amount.textContent = (item.type === 'income' ? '+ ' : '− ') + currency.format(item.amount);
      top.append(type, amount);
      const details = document.createElement('div'); details.className = 'finance-transaction-details';
      const category = document.createElement('strong'); category.textContent = categoryLabel(item.type, item.category);
      const date = document.createElement('span'); date.textContent = prettyDate(item.date);
      details.append(category, date);
      row.append(top, details);
      if (item.description) { const description = document.createElement('p'); description.className = 'finance-transaction-description'; description.textContent = item.description; row.append(description); }
      const actions = document.createElement('div'); actions.className = 'finance-transaction-actions';
      const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'finance-text-button'; edit.textContent = 'Ubah';
      edit.addEventListener('click', () => startEdit(item));
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'finance-text-button is-remove'; remove.textContent = 'Hapus';
      remove.addEventListener('click', async () => {
        const approved = await RK.ui.confirm('Transaksi ini akan dihapus dari catatan keuangan.', 'Hapus transaksi?');
        if (!approved) return;
        const current = rawTransactions(); if (!current) return;
        if (!persist(current.filter((transaction) => !transaction || transaction.id !== item.id))) return;
        if (editingId === item.id) clearEditor();
        RK.ui.toast('Transaksi dihapus.'); draw();
      });
      actions.append(edit, remove); row.append(actions);
      return row;
    }

    function draw() {
      const all = transactions();
      const monthTransactions = renderSummary(all);
      const periodTransactions = periodFilter.value === 'month' ? monthTransactions : all;
      const visible = periodTransactions.filter((item) => (typeFilter.value === 'all' || item.type === typeFilter.value) && (categoryFilter.value === 'all' || item.category === categoryFilter.value));
      const renderedCount = Math.min(visible.length, visibleLimit);
      historyCount.textContent = (visible.length > renderedCount ? renderedCount + ' dari ' + visible.length : visible.length) + ' tampil · ' + (periodFilter.value === 'month' ? prettyMonth(selectedMonth) : 'semua waktu');
      historyNotice.textContent = storageUnavailable
        ? 'Data transaksi tidak dapat dibaca. Data lama tidak diubah; periksa penyimpanan atau pulihkan cadangan yang sesuai.'
        : invalidRecordCount ? invalidRecordCount + ' data transaksi tersimpan dengan format yang belum dikenali dan tidak diubah.' : '';
      transactionList.replaceChildren();
      loadMoreButton.hidden = visible.length <= renderedCount;
      if (!loadMoreButton.hidden) loadMoreButton.textContent = 'Tampilkan ' + Math.min(100, visible.length - renderedCount) + ' transaksi lagi';
      if (!visible.length) {
        const empty = document.createElement('div'); empty.className = 'empty-state finance-empty';
        if (storageUnavailable) empty.textContent = 'Riwayat belum bisa ditampilkan karena data transaksi tidak terbaca.';
        else if (invalidRecordCount && !periodTransactions.length) empty.textContent = 'Ada data transaksi tersimpan, tetapi formatnya belum dikenali. Data tersebut tidak dihapus.';
        else if (!periodTransactions.length && periodFilter.value === 'month' && all.length) {
          empty.textContent = 'Tidak ada transaksi pada ' + prettyMonth(selectedMonth).toLocaleLowerCase('id-ID') + '.';
          const hint = document.createElement('small'); hint.textContent = all.length + ' transaksi tersimpan pada periode lain. Pilih “Semua waktu” untuk melihatnya.'; empty.append(hint);
        } else if (!periodTransactions.length) {
          empty.textContent = 'Belum ada transaksi pada periode ini.';
          const hint = document.createElement('small'); hint.textContent = 'Catat satu pemasukan atau pengeluaran saat kamu siap.'; empty.append(hint);
        } else empty.textContent = 'Tidak ada transaksi yang cocok dengan filter jenis atau kategori ini.';
        transactionList.append(empty); return;
      }
      visible.slice(0, visibleLimit).forEach((item) => transactionList.append(makeTransactionRow(item)));
    }

    function startEdit(item) {
      editingId = item.id; formTitle.textContent = 'Ubah transaksi'; saveButton.textContent = 'Simpan perubahan'; cancelButton.hidden = false;
      typeInput.value = item.type; updateFormCategories(item.category); amountInput.value = String(item.amount);
      dateInput.value = item.date; descriptionInput.value = item.description;
      amountInput.focus();
    }

    typeInput.addEventListener('change', () => updateFormCategories());
    typeFilter.addEventListener('change', () => { updateFilterCategories(); visibleLimit = 100; draw(); });
    categoryFilter.addEventListener('change', () => { visibleLimit = 100; draw(); });
    periodFilter.addEventListener('change', () => { visibleLimit = 100; draw(); });
    loadMoreButton.addEventListener('click', () => { visibleLimit += 100; draw(); });
    cancelButton.addEventListener('click', clearEditor);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const type = typeInput.value;
      const amountValue = amountInput.value.trim();
      const amount = Number(amountValue);
      const amountMinor = Math.round(amount * 100);
      const date = dateInput.value;
      const category = categoryInput.value;
      if (!['income', 'expense'].includes(type)) { RK.ui.toast('Pilih jenis transaksi yang tersedia.'); typeInput.focus(); return; }
      if (!amountValue || !Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(amountMinor) || amountMinor <= 0 || Math.abs(amount * 100 - amountMinor) > 1e-7) {
        RK.ui.toast('Masukkan nominal positif yang valid, maksimal dua angka desimal.'); amountInput.focus(); return;
      }
      if (!validDateKey(date)) { RK.ui.toast('Pilih tanggal transaksi yang valid.'); dateInput.focus(); return; }
      if (!categoryOptions[type].some(([value]) => value === category)) { RK.ui.toast('Pilih kategori yang sesuai dengan jenis transaksi.'); categoryInput.focus(); return; }
      const current = rawTransactions(); if (!current) return;
      const previousRecord = editingId ? current.find((item) => item && item.id === editingId) : null;
      if (editingId && !previousRecord) { RK.ui.toast('Transaksi ini sudah tidak tersedia.'); clearEditor(); draw(); return; }
      const now = new Date().toISOString();
      const transaction = {
        id: previousRecord?.id || RK.store.createId(), type, amount: amountMinor / 100, date, category,
        description: descriptionInput.value.trim(), createdAt: previousRecord?.createdAt || now, updatedAt: now
      };
      const next = previousRecord ? current.map((item) => item && item.id === previousRecord.id ? transaction : item) : [...current, transaction];
      if (!persist(next)) return;
      selectedMonth = date.slice(0, 7); typeFilter.value = 'all'; updateFilterCategories(); visibleLimit = 100; clearEditor(); dateInput.value = defaultDateForMonth();
      RK.ui.toast(previousRecord ? 'Transaksi diperbarui.' : 'Transaksi tersimpan.'); draw();
    });

    previous.addEventListener('click', () => {
      const [year, month] = selectedMonth.split('-').map(Number);
      selectedMonth = currentMonthKey(new Date(year, month - 2, 1)); visibleLimit = 100; clearEditor(); draw();
    });
    next.addEventListener('click', () => {
      const [year, month] = selectedMonth.split('-').map(Number);
      selectedMonth = currentMonthKey(new Date(year, month, 1)); visibleLimit = 100; clearEditor(); draw();
    });
    currentButton.addEventListener('click', () => { selectedMonth = currentMonthKey(); visibleLimit = 100; clearEditor(); draw(); });

    updateFormCategories(); updateFilterCategories(); dateInput.value = defaultDateForMonth(); draw();
  }

  RK.rooms = RK.rooms || {};
  RK.rooms.finance = { render };
})(window);
