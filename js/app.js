(function (root) {
  const RK = root.RK = root.RK || {};
  const menuButton = document.getElementById('house-menu-button');
  const menu = document.getElementById('house-menu');
  const fileInput = document.getElementById('backup-file');
  const exportButton = document.getElementById('backup-export');
  const importButton = document.getElementById('backup-import');

  function closeMenu() { menu.hidden = true; menuButton.setAttribute('aria-expanded', 'false'); }
  menuButton.addEventListener('click', () => { menu.hidden = !menu.hidden; menuButton.setAttribute('aria-expanded', String(!menu.hidden)); });
  root.addEventListener('click', (event) => { if (!event.target.closest('.house-tools')) closeMenu(); });

  exportButton.addEventListener('click', () => {
    try {
      const blob = new Blob([JSON.stringify(RK.store.exportData(), null, 2)], { type: 'application/json' });
      const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'ruang-kecil-cadangan-' + RK.ui.localDateKey() + '.json'; link.click();
      root.setTimeout(() => URL.revokeObjectURL(link.href), 1500); RK.ui.toast('Cadangan siap diunduh.');
    } catch (_) { RK.ui.toast('Cadangan belum bisa dibuat. Coba lagi nanti.'); }
    closeMenu();
  });
  importButton.addEventListener('click', () => { closeMenu(); fileInput.click(); });
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.addEventListener('load', async () => {
      let data;
      try { data = JSON.parse(String(reader.result)); } catch (_) { RK.ui.toast('File ini belum berisi JSON yang valid.'); fileInput.value = ''; return; }
      if (!RK.store.validateBackup(data)) { RK.ui.toast('Format cadangan tidak cocok dengan Ruang Kecil.'); fileInput.value = ''; return; }
      const approved = await RK.ui.confirm('Data yang ada akan diganti dengan isi cadangan ini. Kamu bisa membuat cadangan saat ini terlebih dahulu.', 'Pulihkan data?');
      if (approved) { if (RK.store.importData(data)) RK.ui.toast('Data berhasil dipulihkan.'); }
      fileInput.value = '';
    });
    reader.addEventListener('error', () => { RK.ui.toast('File belum bisa dibaca.'); fileInput.value = ''; });
    reader.readAsText(file);
  });

  RK.router.init();
})(window);
