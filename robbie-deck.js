'use strict';

(() => {
  const section = document.querySelector('#carry');
  const stage = section?.querySelector('.robbie-deck-stage');
  if (!stage) return;
  const cards = [...stage.querySelectorAll('figure')].map(figure => ({
    figure, print: figure.querySelector('.frame-plan'), caption: figure.querySelector('figcaption')
  }));
  if (cards.length !== 2) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width: 700px), (pointer: coarse) and (hover: none) and (max-width: 960px) and (max-height: 540px)');
  const mast = document.querySelector('.mast');
  let frame = 0, lastTime = null, progress = null, lastPainted = null, target = 0;
  let geometryDirty = true, scrollDirty = true;
  let height, pin, travel, width, overlapX, drop, sectionHeight;

  function clamp(n) { return Math.min(1, Math.max(0, n)); }
  function ease(n, a, b) { const t = clamp((n - a) / (b - a)); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return a + (b - a) * t; }

  function measure() {
    height = document.documentElement.clientHeight;
    sectionHeight = section.offsetHeight;
    const stageHeight = stage.offsetHeight;
    pin = phone.matches ? Math.min(mast.offsetHeight, height - stageHeight) : mast.offsetHeight;
    travel = Math.max(1, sectionHeight - stageHeight);
    stage.style.setProperty('--deck-pin', pin + 'px');
    if (phone.matches) {
      width = cards[0].print.offsetWidth;
    } else {
      const a = cards[0].figure.getBoundingClientRect(), b = cards[1].figure.getBoundingClientRect();
      overlapX = (b.left - a.left) / 2 - a.width * .035;
      drop = b.top - a.top;
    }
    geometryDirty = false;
    lastPainted = null;
    scrollDirty = true;
  }

  function paint(value) {
    const t = ease(value, 0, 1);
    // At the moment depth changes, both prints are seen obliquely with a gap
    // between them. The viewer sees two fronts change places, never a back face.
    const arc = Math.sin(Math.PI * t);
    for (const [i, card] of cards.entries()) {
      const first = i === 0;
      let x, y, roll, yaw, scale, caption;
      if (phone.matches) {
        const rear = first ? t : 1 - t;
        x = width * (mix(-.022, .055, rear) + (first ? -.412 : .39) * arc);
        y = width * (-.027 * rear + (first ? -.205 : .016) * arc);
        roll = mix(-1.3, 5, rear) + (first ? -9 : 3.5) * arc;
        yaw = (first ? -48 : 35) * arc;
        scale = mix(1, .95, rear) - (first ? .21 : .155) * arc;
        caption = first ? 1 - ease(t, .40, .50) : ease(t, .50, .60);
        card.figure.style.zIndex = (first === (t < .5)) ? '2' : '1';
      } else {
        const folded = 1 - t;
        x = (first ? 1 : -1) * overlapX * folded;
        y = (first ? 5 : -drop + 2) * folded;
        roll = (first ? -4 : 5.7) * folded;
        yaw = 0;
        scale = 1 - (first ? .045 : .075) * folded;
        caption = ease(t, first ? .43 : .51, first ? .84 : .92);
        card.figure.style.zIndex = first ? '2' : '1';
      }
      card.print.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) perspective(850px) rotateY(${yaw.toFixed(2)}deg) rotateZ(${roll.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      card.caption.style.transform = phone.matches ? '' : `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
      card.caption.style.opacity = caption.toFixed(3);
    }
  }

  function update(now) {
    frame = 0;
    if (geometryDirty) measure();
    if (scrollDirty) {
      const top = section.getBoundingClientRect().top;
      if (phone.matches) {
        target = clamp(((pin - top) / travel - .065) / .81);
      } else {
        // Let the stack part a little on approach, then open it in view. This
        // also keeps the motion visible when following a direct #carry link.
        const approach = clamp((height * .62 - top) / Math.max(1, height * .62 - pin));
        target = .2 * approach + .8 * clamp((pin - top) / (travel * .9));
      }
      if (progress === null || top > height || top + sectionHeight < 0) progress = target;
      scrollDirty = false;
    }
    const dt = lastTime === null ? 16 : Math.min(64, now - lastTime);
    const gap = target - progress;
    progress += Math.sign(gap) * Math.min(dt / 850, Math.abs(gap) * -Math.expm1(-dt / 85));
    if (Math.abs(target - progress) < .0004) progress = target;
    if (progress !== lastPainted) {
      paint(progress);
      lastPainted = progress;
    }
    if (progress !== target) {lastTime = now; frame = requestAnimationFrame(update);}
    else lastTime = null;
  }

  function schedule() {
    scrollDirty = true;
    if (!frame && !document.hidden && !reduced.matches) frame = requestAnimationFrame(update);
  }
  function resize() { geometryDirty = true; schedule(); }
  const observer = 'ResizeObserver' in window ? new ResizeObserver(resize) : null;
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0; lastTime = null; progress = null;
    observer?.disconnect();
    window.removeEventListener('scroll', schedule);
    if (reduced.matches) {
      delete section.dataset.deckMotion;
      stage.style.removeProperty('--deck-pin');
      for (const card of cards) {
        card.print.style.removeProperty('transform');
        card.caption.style.removeProperty('transform');
        card.caption.style.removeProperty('opacity');
        card.figure.style.removeProperty('z-index');
      }
      return;
    }
    section.dataset.deckMotion = phone.matches ? 'exchange' : 'spread';
    for (const el of [stage, section, mast]) observer?.observe(el);
    window.addEventListener('scroll', schedule, {passive: true});
    resize();
  }
  window.addEventListener('resize', resize);
  window.addEventListener('pageshow', resize);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) resize();
    else {cancelAnimationFrame(frame); frame = 0; lastTime = null;}
  });
  reduced.addEventListener('change', reset);
  phone.addEventListener('change', reset);
  reset();
})();
