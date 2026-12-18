(function (root) {
  const RK = root.RK = root.RK || {};
  const deck = document.getElementById('deck');
  const cards = [...deck.querySelectorAll('.card')];
  const current = document.getElementById('current');
  let order = cards.map((_, i) => i), startX = 0, startY = 0, dragging = false, delta = 0;
  function paint() {
    order.forEach((index, pos) => { const card = cards[index]; card.dataset.pos = pos; card.style.zIndex = String(10 - pos); card.setAttribute('aria-hidden', pos === 0 ? 'false' : 'true'); });
    current.textContent = String(order[0] + 1).padStart(2, '0');
  }
  function move(direction) { order = direction > 0 ? [...order.slice(1), order[0]] : [order[order.length - 1], ...order.slice(0, -1)]; paint(); }
  deck.addEventListener('pointerdown', (event) => { if (event.target.closest('a,button')) return; startX = event.clientX; startY = event.clientY; delta = 0; dragging = true; deck.classList.add('dragging'); deck.setPointerCapture(event.pointerId); });
  deck.addEventListener('pointermove', (event) => { if (!dragging) return; delta = event.clientX - startX; if (Math.abs(event.clientY - startY) > Math.abs(delta) * 1.4) return; cards[order[0]].style.transform = `translate3d(${delta * .24}px,${delta * .08}px,60px) rotate(${delta * .055}deg) scale(1.015)`; });
  function finish() { if (!dragging) return; dragging = false; deck.classList.remove('dragging'); cards[order[0]].style.transform = ''; if (Math.abs(delta) > 48) move(delta < 0 ? 1 : -1); delta = 0; }
  deck.addEventListener('pointerup', finish); deck.addEventListener('pointercancel', finish);
  deck.addEventListener('keydown', (event) => { if (event.key === 'ArrowRight') { event.preventDefault(); move(1); } if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); } });
  let lastTouch = 0;
  deck.addEventListener('click', (event) => { if (Date.now() - lastTouch < 500) return; if (event.offsetX > deck.clientWidth * .55) move(1); else move(-1); });
  deck.addEventListener('pointerup', () => { lastTouch = Date.now(); }); paint();

  const curtain = document.getElementById('curtain'), house = document.getElementById('rumah'), page = document.querySelector('.page'), controls = document.getElementById('scene-controls');
  let scene = 'front', transitioning = false;
  function transitionScene(target) {
    if (transitioning || target === scene || RK.router?.isOpen()) return;
    transitioning = true;
    curtain.classList.remove('opening', 'closing');
    curtain.classList.toggle('from-top', target === 'front');
    curtain.classList.add('active'); curtain.offsetHeight;
    curtain.classList.add('closing');
    root.setTimeout(() => {
      scene = target; page.classList.toggle('scene-hidden', scene === 'house'); house.classList.toggle('is-active', scene === 'house'); controls.classList.toggle('on-house', scene === 'house');
      curtain.classList.remove('closing'); curtain.classList.add('opening');
      root.setTimeout(() => { curtain.classList.remove('opening', 'active', 'from-top'); transitioning = false; }, 740);
    }, 740);
  }
  function showHouseImmediate() { scene = 'house'; page.classList.add('scene-hidden'); house.classList.add('is-active'); controls.classList.add('on-house'); }
  RK.scenes = { transition: transitionScene, showHouseImmediate, get current() { return scene; } };
  const openHouse = () => transitionScene('house');
  document.getElementById('go-down').addEventListener('click', openHouse);
  document.getElementById('go-up').addEventListener('click', () => transitionScene('front'));
  document.querySelectorAll('.pull-rope').forEach((button) => {
    let ropeStart = null, ropeMoved = false;
    button.addEventListener('pointerdown', (event) => { ropeStart = event.clientY; ropeMoved = false; button.setPointerCapture(event.pointerId); });
    button.addEventListener('pointermove', (event) => { if (ropeStart === null) return; const pull = event.clientY - ropeStart; if (pull > 12) ropeMoved = true; if (pull > 0) button.style.transform = `translateX(-50%) translateY(${Math.min(pull * .35, 25)}px)`; });
    button.addEventListener('pointerup', (event) => { if (ropeMoved || Math.abs(event.clientY - ropeStart) < 12) openHouse(); ropeStart = null; button.style.transform = ''; });
    button.addEventListener('pointercancel', () => { ropeStart = null; button.style.transform = ''; });
    button.addEventListener('click', openHouse);
  });
  function isEditable(target) { return Boolean(target?.closest?.('input,textarea,select,[contenteditable]')); }
  function canChangeScene(target) { const dialog = document.getElementById('dialog-backdrop'); return !RK.router?.isOpen() && !isEditable(target) && (!dialog || dialog.hidden); }
  root.addEventListener('wheel', (event) => {
    if (!canChangeScene(event.target)) return;
    event.preventDefault(); if (Math.abs(event.deltaY) < 18) return;
    transitionScene(event.deltaY > 0 ? 'house' : 'front');
  }, { passive: false });
  let touchStartY = 0, touchStartTarget = null;
  root.addEventListener('touchstart', (event) => { touchStartY = event.changedTouches[0].clientY; touchStartTarget = event.target; }, { passive: true });
  root.addEventListener('touchend', (event) => {
    if (!canChangeScene(event.target) || isEditable(touchStartTarget)) return;
    const change = touchStartY - event.changedTouches[0].clientY;
    if (change > 48) transitionScene('house'); else if (change < -48) transitionScene('front');
  }, { passive: true });
  root.addEventListener('keydown', (event) => {
    if (!canChangeScene(event.target)) return;
    if (event.key === 'PageDown' || event.key === 'ArrowDown') { event.preventDefault(); transitionScene('house'); }
    if (event.key === 'PageUp' || event.key === 'ArrowUp') { event.preventDefault(); transitionScene('front'); }
  });
})(window);
