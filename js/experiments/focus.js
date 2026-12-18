(function (root) {
  const RK = root.RK = root.RK || {};
  let active = null, interval = 0;
  function counts() { return RK.store.get('focusSessions', {}); }
  function record(taskId) { RK.store.update('focusSessions', (value) => ({ ...value, [taskId]: (Number(value[taskId]) || 0) + 1 }), {}); }
  function paint() {
    const saved = counts();
    const time = active ? `${String(Math.floor(active.remaining / 60)).padStart(2, '0')}:${String(active.remaining % 60).padStart(2, '0')}` : '25:00';
    document.querySelectorAll('[data-focus-time]').forEach((node) => { node.textContent = active?.taskId === node.dataset.focusTime ? time : '25:00'; });
    document.querySelectorAll('[data-focus-status]').forEach((node) => { node.textContent = active?.taskId === node.dataset.focusStatus ? (active.running ? 'Sedang fokus' : 'Dijeda') : 'Fokus selama 25 menit'; });
    document.querySelectorAll('[data-focus-controls]').forEach((node) => { const same = active?.taskId === node.dataset.focusControls; node.hidden = !same; const pause = node.querySelector('[data-focus-pause]'); if (pause && same) pause.textContent = active.running ? 'Jeda' : 'Lanjutkan'; });
    document.querySelectorAll('[data-focus-start]').forEach((node) => { node.hidden = active?.taskId === node.dataset.focusStart; });
    document.querySelectorAll('[data-focus-count]').forEach((node) => { node.textContent = String(Number(saved[node.dataset.focusCount]) || 0); });
  }
  function stop(count) { if (!active) return; const id = active.taskId; root.clearInterval(interval); interval = 0; active = null; if (count) { record(id); RK.ui.toast('Sesi fokus selesai. Ambil jeda sebentar, ya.'); } paint(); }
  function tick() { if (!active?.running) return; active.remaining -= 1; if (active.remaining <= 0) { stop(true); return; } paint(); }
  function mount(task, host) {
    const values = counts();
    host.innerHTML = '<div class="focus-widget"><p class="room-kicker">Eksperimen · Fokus</p><span class="focus-time" data-focus-time=""></span><p class="room-lead" data-focus-status=""></p><p class="room-lead">Sesi tersimpan: <strong data-focus-count=""></strong></p><button type="button" class="quiet-button" data-focus-start="">Fokus</button><div data-focus-controls="" hidden><button type="button" class="quiet-button" data-focus-pause="">Jeda</button><button type="button" class="clay-button" data-focus-finish="">Selesai</button></div></div>';
    host.querySelector('[data-focus-time]').dataset.focusTime = task.id;
    host.querySelector('[data-focus-status]').dataset.focusStatus = task.id;
    host.querySelector('[data-focus-count]').dataset.focusCount = task.id;
    host.querySelector('[data-focus-count]').textContent = String(Number(values[task.id]) || 0);
    const start = host.querySelector('[data-focus-start]'); start.dataset.focusStart = task.id;
    const controls = host.querySelector('[data-focus-controls]'); controls.dataset.focusControls = task.id;
    start.addEventListener('click', () => { if (active && active.taskId !== task.id) { RK.ui.toast('Selesaikan atau jeda dulu sesi fokus yang sedang berjalan.'); return; } if (!active) { active = { taskId: task.id, remaining: 25 * 60, running: true }; interval = root.setInterval(tick, 1000); } paint(); });
    controls.querySelector('[data-focus-pause]').addEventListener('click', () => { if (!active || active.taskId !== task.id) return; if (active.running) { active.running = false; root.clearInterval(interval); interval = 0; } else { active.running = true; interval = root.setInterval(tick, 1000); } paint(); });
    controls.querySelector('[data-focus-finish]').addEventListener('click', () => { if (active?.taskId === task.id) stop(true); });
    paint();
  }
  RK.experiments = RK.experiments || {}; RK.experiments.focus = { mount };
})(window);
