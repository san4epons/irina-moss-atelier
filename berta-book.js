'use strict';

(() => {
  const book = document.getElementById('berta-book');
  const stage = book?.querySelector('.berta-book-stage');
  if (!stage) return;
  const leaves = Array.from(stage.children).filter(el => el.classList.contains('berta-leaf'));
  const prev = book.querySelector('[data-book-prev]');
  const next = book.querySelector('[data-book-next]');
  const status = book.querySelector('[data-book-status]');
  const open = book.querySelector('[data-book-open]');
  const order = book.querySelector('[data-book-order]');
  if (leaves.length < 2 || !prev || !next || !status || !open || !order) return;

  // Keep the shared fashion drawing and grain pattern available even when
  // the spread where they were authored is hidden or turning away.
  const library = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  library.setAttribute('class', 'berta-book-defs');
  library.setAttribute('aria-hidden', 'true');
  library.setAttribute('focusable', 'false');
  for (const defs of stage.querySelectorAll('svg defs')) library.append(defs);
  book.prepend(library);

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const singlePage = window.matchMedia('(max-width: 650px)');
  const last = leaves.length - 1;
  const flap = leaves.find(leaf => leaf.id === 'flap');
  let current = 0;
  let desired = 0;
  let turn = null;

  function updateButtons() {
    prev.disabled = desired === 0;
    next.disabled = desired === last;
  }

  function show(index) {
    current = index;
    book.dataset.page = leaves[index].id;
    leaves.forEach((leaf, i) => {
      leaf.classList.toggle('is-current', i === index);
      leaf.inert = i !== index;
      if (i === index) leaf.removeAttribute('aria-hidden');
      else leaf.setAttribute('aria-hidden', 'true');
    });
    const title = leaves[index].dataset.bookTitle || leaves[index].querySelector('h1,h2')?.textContent;
    status.textContent = `${index + 1} / ${leaves.length} · ${title}`;
    flap?.style.setProperty('--berta-open', '1');
    updateButtons();
  }

  function copyFace(leaf, side) {
    const face = document.createElement('div');
    face.className = `book-turn-face book-turn-${side}`;
    const copy = leaf.cloneNode(true);
    // Only the real pages participate in the anchor map and control groups.
    for (const el of [copy, ...copy.querySelectorAll('[id]')]) el.removeAttribute('id');
    copy.classList.remove('book-still', 'book-bed');
    copy.classList.add('is-current');
    copy.setAttribute('aria-hidden', 'true');
    copy.inert = true;
    face.append(copy);
    return face;
  }

  function clearTurn() {
    if (!turn) return;
    cancelAnimationFrame(turn.frame);
    turn.lowLeaf.classList.remove('book-still');
    turn.highLeaf.classList.remove('book-bed');
    turn.spread.remove();
    book.classList.remove('is-turning');
    turn = null;
  }

  function paint(t) {
    const phase = t.progress * t.progress * (3 - 2 * t.progress);
    // With only one page in view, the sheet leaves the frame at the spine.
    // End the turn there so that a back swipe immediately brings its edge back.
    const arc = singlePage.matches ? 90 : 180;
    t.sheet.style.transform = `rotateY(${-arc * phase}deg)`;
    t.spread.style.setProperty('--fold-light', Math.sin(Math.PI * phase).toFixed(3));
    if (t.low === 0) t.spread.style.setProperty('--binding-release', Math.min(1, t.progress * 4).toFixed(3));
    if (t.highLeaf === flap) {
      const opening = Math.max(0, Math.min(1, (phase - .18) / .82));
      flap.style.setProperty('--berta-open', opening.toFixed(3));
      t.verso.style.setProperty('--berta-open', opening.toFixed(3));
    }
  }

  function tick(time) {
    const t = turn;
    const direction = desired > t.low ? 1 : -1;
    const elapsed = t.lastTime === null ? 0 : time - t.lastTime;
    t.lastTime = time;
    t.progress = Math.max(0, Math.min(1, t.progress + direction * elapsed / t.duration));
    paint(t);
    if ((direction > 0 && t.progress === 1) || (direction < 0 && t.progress === 0)) {
      const landed = direction > 0 ? t.low + 1 : t.low;
      clearTurn();
      show(landed);
      advance();
    } else {
      t.frame = requestAnimationFrame(tick);
    }
  }

  function startTurn(forward) {
    const low = forward ? current : current - 1;
    const lowLeaf = leaves[low];
    const highLeaf = leaves[low + 1];
    const spread = document.createElement('div');
    spread.className = 'book-perspective';
    spread.inert = true;
    spread.setAttribute('aria-hidden', 'true');
    const sheet = document.createElement('div');
    sheet.className = 'book-turn-sheet';
    const front = copyFace(lowLeaf, 'front');
    const back = copyFace(highLeaf, 'back');
    sheet.append(front, back);
    spread.append(sheet);
    lowLeaf.classList.add('book-still');
    highLeaf.classList.add('book-bed');
    book.classList.add('is-turning');
    stage.append(spread);
    turn = {low, lowLeaf, highLeaf, spread, sheet, verso: back.firstElementChild,
      progress: forward ? 0 : 1, duration: low === 0 ? 760 : 640, lastTime: null, frame: 0, dragging: false};
    paint(turn);
  }

  function settle() {
    turn.dragging = false;
    turn.lastTime = null;
    turn.frame = requestAnimationFrame(tick);
  }

  function advance() {
    if (motion.matches) {
      clearTurn();
      show(desired);
      return;
    }
    if (turn) {
      if (turn.dragging) settle();
      return;
    }
    if (desired !== current) {
      startTurn(desired > current);
      settle();
    }
  }

  function navigate(index, source) {
    if (index < 0 || index > last || index === desired) return;
    desired = index;
    const url = new URL(location.href);
    url.hash = leaves[desired].id;
    history.pushState(history.state, '', url);
    // A hidden or newly disabled navigation control must not keep keyboard focus.
    if (source && (leaves[current].contains(source) || source === next && index === last || source === prev && index === 0)) {
      stage.focus({preventScroll: true});
    }
    updateButtons();
    advance();
  }

  function locationIndex() {
    const target = document.getElementById(location.hash.slice(1));
    return leaves.findIndex(leaf => leaf === target || leaf.contains(target));
  }

  function restore() {
    const index = locationIndex();
    if (index < 0 && location.hash) return;
    desired = index < 0 ? 0 : index;
    clearTurn();
    show(desired);
  }

  prev.addEventListener('click', () => navigate(desired - 1, prev));
  next.addEventListener('click', () => navigate(desired + 1, next));
  open.addEventListener('click', event => {event.preventDefault(); navigate(1, open);});
  book.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      event.target.closest('input, textarea, select, [contenteditable="true"], [data-color-picker]')) return;
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    if (!event.repeat) navigate(desired + delta, event.target);
  });

  let touch = null;
  function cancelTouch() {
    if (touch?.turn === turn && turn?.dragging) settle();
    touch = null;
  }

  stage.addEventListener('touchstart', event => {
    cancelTouch();
    if (event.touches.length !== 1 || event.target.closest('button,a,input,select')) return;
    const point = event.touches[0];
    touch = {id: point.identifier, x: point.clientX, y: point.clientY, time: performance.now()};
  }, {passive: true});
  stage.addEventListener('touchcancel', cancelTouch, {passive: true});
  stage.addEventListener('touchmove', event => {
    if (!touch || event.touches.length !== 1) return;
    const point = event.touches[0];
    const dx = point.clientX - touch.x, dy = point.clientY - touch.y;
    if (!touch.turn) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {cancelTouch(); return;}
      if (turn || motion.matches || Math.abs(dx) < 10 || Math.abs(dx) < 1.4 * Math.abs(dy)) return;
      touch.direction = dx < 0 ? 1 : -1;
      if (current + touch.direction < 0 || current + touch.direction > last) return;
      startTurn(touch.direction > 0);
      turn.dragging = true;
      touch.turn = turn;
      touch.distance = turn.sheet.offsetWidth;
    }
    if (touch.turn !== turn || !turn.dragging) return;
    const taken = Math.max(0, Math.min(1, -touch.direction * dx / touch.distance));
    turn.progress = touch.direction > 0 ? taken : 1 - taken;
    paint(turn);
  }, {passive: true});
  stage.addEventListener('touchend', event => {
    const start = touch;
    touch = null;
    if (!start || event.touches.length) return;
    const point = Array.from(event.changedTouches).find(p => p.identifier === start.id);
    if (!point) return;
    const dx = point.clientX - start.x, dy = point.clientY - start.y;
    const swipe = Math.abs(dx) >= 38 && Math.abs(dx) > Math.abs(dy) * 1.4;
    if (start.turn) {
      if (start.turn !== turn || !turn.dragging) return;
      const distance = -dx * start.direction;
      const flick = swipe && distance / Math.max(1, performance.now() - start.time) > .35;
      if (distance > start.distance / 2 || flick) navigate(current + start.direction);
      else settle();
    } else if (swipe) navigate(desired + (dx < 0 ? 1 : -1));
  }, {passive: true});

  let wheelTime = 0, wheelTravel = 0, wheelUsed = false;
  stage.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey) return;
    const horizontal = event.deltaX || (event.shiftKey ? event.deltaY : 0);
    if (!horizontal || !event.shiftKey && Math.abs(horizontal) < Math.abs(event.deltaY) * 1.5) return;
    const now = performance.now();
    if (now - wheelTime > 200) {wheelTravel = 0; wheelUsed = false;}
    wheelTime = now;
    const step = horizontal * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientWidth : 1);
    const target = desired + Math.sign(step);
    if (target < 0 || target > last) return;
    event.preventDefault();
    if (wheelUsed) return;
    wheelTravel += step;
    if (Math.abs(wheelTravel) >= 42) {
      wheelUsed = true;
      navigate(desired + Math.sign(wheelTravel));
    }
  }, {passive: false});

  window.addEventListener('hashchange', restore);
  window.addEventListener('popstate', () => {
    // Page turns record reading positions; going back keeps the chosen leather.
    const color = book.closest('[data-selected-color]')?.dataset.selectedColor;
    const url = new URL(location.href);
    if (color && url.searchParams.get('color') !== color) {
      url.searchParams.set('color', color);
      history.replaceState(history.state, '', url);
    }
    restore();
  });
  window.addEventListener('pageshow', restore);
  motion.addEventListener('change', () => {if (motion.matches) {clearTurn(); show(desired);}});
  book.classList.add('is-bound');
  stage.tabIndex = 0;
  const first = locationIndex();
  desired = first < 0 ? 0 : first;
  show(desired);
})();
