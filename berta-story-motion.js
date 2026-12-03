'use strict';

(() => {
  const cover = document.querySelector('#cover');
  const scene = cover?.querySelector('#berta-origin-scene');
  const flap = document.querySelector('#flap');
  if (!scene || !flap) return;

  const mast = document.querySelector('.mast');
  const pastCopy = scene.querySelector('.origin-past-copy');
  const presentCopy = scene.querySelector('.origin-now-copy');
  const oldInk = scene.querySelector('#origin-ink-old');
  const newInk = scene.querySelector('#origin-ink-new');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const secondsPerReveal = 1.8;
  const settlingMillis = 165;

  let frame = 0;
  let previousTime = null;
  let needsMeasure = true;
  let position = 0;
  let target = 0;
  let painted = -1;

  function unit(n) {
    return Math.max(0, Math.min(1, n));
  }

  function ease(t, from, to) {
    const n = unit((t - from) / (to - from));
    return n * n * (3 - 2 * n);
  }

  function setFraction(el, name, fraction) {
    const value = fraction.toFixed(4);
    if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
  }

  function paint() {
    const t = Math.round(position * 1000) / 1000;
    if (t === painted) return;
    painted = t;
    setFraction(scene, '--origin-progress', t);
    setFraction(scene, '--cinch', ease(t, .02, .67));
    setFraction(scene, '--weave', 1 - ease(t, .10, .95));
    setFraction(scene, '--past', 1 - ease(t, .72, .94));
    setFraction(scene, '--present', ease(t, .12, .78));
    setFraction(scene, '--past-type', 1 - ease(t, .24, .47));
    setFraction(scene, '--present-type', ease(t, .47, .70));

    const cut = (80 + 190 * ease(t, .14, .88)).toFixed(2);
    const shift = 'translate(0 ' + cut + ')';
    oldInk.setAttribute('gradientTransform', shift);
    newInk.setAttribute('gradientTransform', shift);
    pastCopy.inert = t >= .47;
    presentCopy.inert = t < .47;
  }

  function measure() {
    const viewport = document.documentElement.clientHeight;
    const coverBox = cover.getBoundingClientRect();
    const flapBox = flap.getBoundingClientRect();
    const stage = scene.offsetHeight;
    const pin = Math.min(mast.offsetHeight, viewport - stage);
    // Leave the last stretch pinned while the visual catches up to the swipe.
    const distance = Math.max(1, (coverBox.height - stage) * .58);
    target = unit((pin - coverBox.top) / distance);

    if (painted < 0 || coverBox.bottom <= pin || coverBox.top >= viewport) {
      position = target;
    }
    if (scene.style.top !== pin + 'px') scene.style.top = pin + 'px';
    const entry = Math.min(viewport, flapBox.height);
    setFraction(flap, '--berta-open', ease(viewport - flapBox.top, entry * .54, (viewport + flapBox.height) * .59));
    needsMeasure = false;
  }

  function draw(time) {
    frame = 0;
    if (needsMeasure) measure();

    // A flick can move the native scroll position in a single frame. Advance
    // the artwork on its own clock, then ease the final few pixels into place.
    const elapsed = previousTime === null ? 16 : Math.min(48, time - previousTime);
    const gap = target - position;
    if (Math.abs(gap) <= .0005) {
      position = target;
    } else {
      const approach = Math.abs(gap) * -Math.expm1(-elapsed / settlingMillis);
      const limit = elapsed / (1000 * secondsPerReveal);
      position += Math.sign(gap) * Math.min(limit, approach);
    }
    paint();
    previousTime = time;
    if (position !== target) frame = requestAnimationFrame(draw);
    else previousTime = null;
  }

  function schedule() {
    needsMeasure = true;
    if (!frame && !reduced.matches && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function restore() {
    // Restore the displayed position before replaying any motion on back/forward.
    painted = -1;
    previousTime = null;
    schedule();
  }

  function onPageShow(event) {
    const navigation = performance.getEntriesByType('navigation')[0];
    if (event.persisted || navigation?.type === 'reload' || navigation?.type === 'back_forward') restore();
    else schedule();
  }

  function onVisibility() {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = null;
    } else {
      restore();
    }
  }

  const resize = 'ResizeObserver' in window ? new ResizeObserver(schedule) : null;

  function configure() {
    if (reduced.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = null;
      resize?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('visibilitychange', onVisibility);
      delete scene.dataset.motion;
      for (const name of ['top', '--origin-progress', '--cinch', '--weave', '--past', '--present', '--past-type', '--present-type']) {
        scene.style.removeProperty(name);
      }
      flap.style.removeProperty('--berta-open');
      presentCopy.hidden = true;
      pastCopy.inert = false;
      presentCopy.inert = false;
      return;
    }

    scene.dataset.motion = 'scroll';
    presentCopy.hidden = false;
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', onVisibility);
    for (const el of [cover, scene, mast, flap]) resize?.observe(el);
    painted = -1;
    measure();
    paint();
  }

  configure();
  reduced.addEventListener('change', configure);
})();
