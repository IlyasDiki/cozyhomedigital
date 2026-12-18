(function (root) {
  const RK = root.RK = root.RK || {};
  const prefix = 'ruangkecil:v1:';
  const schemaVersion = 1;
  const knownKeys = ['tasks', 'focusSessions', 'checkins', 'notes', 'calendarEvents', 'transactions', 'habits'];
  const cache = new Map();
  const listeners = new Set();
  const unreadableKeys = new Set();
  const warnedKeys = new Set();
  let lastWriteSucceeded = true;

  function reportStorageIssue() {
    RK.ui?.toast('Data belum tersimpan di perangkat ini. Coba kosongkan ruang penyimpanan.');
  }

  function reportUnreadableKey(key) {
    if (warnedKeys.has(key)) return;
    warnedKeys.add(key);
    RK.ui?.toast('Data ' + key + ' lama belum dikenali dan tidak diubah. Pulihkan cadangan untuk menggantinya.');
  }

  function expectedValue(key, value) {
    if (key === 'tasks' || key === 'checkins' || key === 'notes' || key === 'calendarEvents' || key === 'transactions' || key === 'habits') return Array.isArray(value);
    if (key === 'focusSessions') return Boolean(value && typeof value === 'object' && !Array.isArray(value));
    return true;
  }

  function migrate(record) {
    // Slot migrasi untuk versi skema berikutnya.
    if (!record || record.schemaVersion !== schemaVersion) return null;
    return record.value;
  }

  function get(key, fallback) {
    if (cache.has(key)) return cache.get(key);
    try {
      const raw = root.localStorage.getItem(prefix + key);
      if (raw === null) { cache.set(key, fallback); return fallback; }
      const record = JSON.parse(raw);
      const value = migrate(record);
      if (value === null || value === undefined || !expectedValue(key, value)) { unreadableKeys.add(key); reportUnreadableKey(key); cache.set(key, fallback); return fallback; }
      unreadableKeys.delete(key);
      cache.set(key, value);
      return value;
    } catch (_) {
      unreadableKeys.add(key);
      reportUnreadableKey(key);
      cache.set(key, fallback);
      return fallback;
    }
  }

  function publish(key, value) {
    [...listeners].forEach((listener) => { try { listener(key, value); } catch (_) {} });
  }

  function set(key, value) {
    if (unreadableKeys.has(key)) { lastWriteSucceeded = false; reportUnreadableKey(key); return value; }
    try {
      root.localStorage.setItem(prefix + key, JSON.stringify({ schemaVersion, value }));
      cache.set(key, value);
      lastWriteSucceeded = true;
      publish(key, value);
    }
    catch (_) { lastWriteSucceeded = false; reportStorageIssue(); }
    return value;
  }

  function update(key, updater, fallback) {
    const current = get(key, fallback);
    return set(key, updater(current));
  }

  function isWritable(key) { return !unreadableKeys.has(key); }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function createId() {
    try { if (root.crypto?.randomUUID) return root.crypto.randomUUID(); } catch (_) {}
    return 'rk-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 11);
  }

  function exportData() {
    const data = {};
    knownKeys.forEach((key) => {
      data[key] = get(key, key === 'tasks' || key === 'checkins' || key === 'notes' || key === 'calendarEvents' || key === 'transactions' || key === 'habits' ? [] : {});
      if (!isWritable(key)) throw new Error('unreadable-storage-key');
    });
    return { app: 'ruangkecil', schemaVersion, exportedAt: new Date().toISOString(), data };
  }

  function validateBackup(input) {
    if (!input || input.app !== 'ruangkecil' || input.schemaVersion !== schemaVersion || !input.data || typeof input.data !== 'object' || Array.isArray(input.data)) return false;
    if (Object.keys(input.data).some((key) => !knownKeys.includes(key))) return false;
    const data = input.data;
    const validDateKey = (value) => { if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false; const [year, month, day] = value.split('-').map(Number); const date = new Date(Date.UTC(year, month - 1, day)); return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day; };
    if (data.tasks !== undefined && (!Array.isArray(data.tasks) || data.tasks.some((task) => !task || typeof task.id !== 'string' || typeof task.title !== 'string' || typeof task.note !== 'string' || !(task.due === null || validDateKey(task.due)) || !['low', 'mid', 'high'].includes(task.priority) || typeof task.done !== 'boolean' || !(task.doneAt === null || typeof task.doneAt === 'string') || !Array.isArray(task.subtasks) || task.subtasks.some((subtask) => !subtask || typeof subtask.id !== 'string' || typeof subtask.title !== 'string' || typeof subtask.done !== 'boolean') || typeof task.createdAt !== 'string' || typeof task.updatedAt !== 'string'))) return false;
    if (data.checkins !== undefined && (!Array.isArray(data.checkins) || data.checkins.some((item) => !item || !validDateKey(item.date) || typeof item.mood !== 'string'))) return false;
    if (data.notes !== undefined && (!Array.isArray(data.notes) || data.notes.some((note) => !note || typeof note.id !== 'string' || typeof note.title !== 'string' || typeof note.body !== 'string' || !Array.isArray(note.tags) || note.tags.some((tag) => typeof tag !== 'string') || typeof note.createdAt !== 'string' || typeof note.updatedAt !== 'string'))) return false;
    if (data.calendarEvents !== undefined && (!Array.isArray(data.calendarEvents) || data.calendarEvents.some((item) => !item || typeof item.id !== 'string' || typeof item.title !== 'string' || typeof item.description !== 'string' || !validDateKey(item.date) || typeof item.time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(item.time) || typeof item.createdAt !== 'string' || typeof item.updatedAt !== 'string'))) return false;
    const financeCategories = { income: ['gaji', 'bonus', 'usaha', 'lainnya'], expense: ['makanan', 'transportasi', 'tagihan', 'belanja', 'kesehatan', 'hiburan', 'lainnya'] };
    if (data.transactions !== undefined && (!Array.isArray(data.transactions) || data.transactions.some((item) => !item || typeof item.id !== 'string' || !['income', 'expense'].includes(item.type) || typeof item.amount !== 'number' || !Number.isFinite(item.amount) || item.amount <= 0 || !Number.isSafeInteger(Math.round(item.amount * 100)) || Math.round(item.amount * 100) <= 0 || Math.abs(item.amount * 100 - Math.round(item.amount * 100)) >= 1e-7 || !validDateKey(item.date) || !financeCategories[item.type].includes(item.category) || typeof item.description !== 'string' || typeof item.createdAt !== 'string' || typeof item.updatedAt !== 'string'))) return false;
    if (data.habits !== undefined && (!Array.isArray(data.habits) || data.habits.some((habit) => !habit || typeof habit.id !== 'string' || typeof habit.name !== 'string' || !habit.name.trim() || typeof habit.description !== 'string' || typeof habit.createdAt !== 'string' || typeof habit.updatedAt !== 'string' || !Array.isArray(habit.completedDates) || habit.completedDates.some((date) => !validDateKey(date))))) return false;
    if (data.focusSessions !== undefined && (!data.focusSessions || typeof data.focusSessions !== 'object' || Array.isArray(data.focusSessions) || Object.values(data.focusSessions).some((count) => !Number.isInteger(count) || count < 0))) return false;
    return true;
  }

  function importData(input) {
    if (!validateBackup(input)) return false;
    const previousRaw = {};
    const previousCache = new Map(cache);
    const previousUnreadable = new Set(unreadableKeys);
    try {
      knownKeys.forEach((key) => { previousRaw[key] = root.localStorage.getItem(prefix + key); });
    } catch (_) {
      reportStorageIssue();
      return false;
    }
    try {
      for (const key of knownKeys) {
        if ((key === 'notes' && input.data.notes === undefined) || (key === 'calendarEvents' && input.data.calendarEvents === undefined) || (key === 'transactions' && input.data.transactions === undefined) || (key === 'habits' && input.data.habits === undefined)) continue;
        unreadableKeys.delete(key);
        set(key, input.data[key] === undefined ? (key === 'tasks' || key === 'checkins' || key === 'notes' || key === 'calendarEvents' || key === 'transactions' || key === 'habits' ? [] : {}) : input.data[key]);
        if (!lastWriteSucceeded) throw new Error('storage-write-failed');
      }
      knownKeys.forEach((key) => {
        if ((key !== 'notes' || input.data.notes !== undefined) && (key !== 'calendarEvents' || input.data.calendarEvents !== undefined) && (key !== 'transactions' || input.data.transactions !== undefined) && (key !== 'habits' || input.data.habits !== undefined)) unreadableKeys.delete(key);
      });
      return true;
    } catch (_) {
      knownKeys.forEach((key) => {
        try {
          if (previousRaw[key] === null || previousRaw[key] === undefined) root.localStorage.removeItem(prefix + key);
          else root.localStorage.setItem(prefix + key, previousRaw[key]);
        } catch (_) {}
      });
      cache.clear();
      previousCache.forEach((value, key) => cache.set(key, value));
      unreadableKeys.clear();
      previousUnreadable.forEach((key) => unreadableKeys.add(key));
      lastWriteSucceeded = false;
      reportStorageIssue();
      return false;
    }
  }

  root.addEventListener('storage', (event) => {
    if (!event.key || !event.key.startsWith(prefix)) return;
    const key = event.key.slice(prefix.length);
    cache.delete(key);
    publish(key, get(key, key === 'tasks' || key === 'checkins' || key === 'notes' || key === 'calendarEvents' || key === 'transactions' || key === 'habits' ? [] : {}));
  });
  RK.store = { get, set, update, subscribe, createId, exportData, validateBackup, importData, isWritable, lastWriteSucceeded: () => lastWriteSucceeded };
})(window);
