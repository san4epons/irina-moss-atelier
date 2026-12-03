'use strict';

(() => {
  const book = document.querySelector('#berta-book.berta-concertina');
  if (!book) return;

  const folds = Array.from(book.querySelectorAll('.berta-fold'));
  const samples = book.querySelector('#material')?.closest('.berta-fold');
  const flap = book.querySelector('#flap');
  const flapFold = flap?.closest('.berta-fold');
  if (!folds.length || !flapFold) return;

  const scene = book.querySelector('#berta-origin-scene');
  const cover = scene.closest('.origin-fold');
  const mast = document.querySelector('.mast');
  const pastCopy = scene.querySelector('.origin-past-copy');
  const presentCopy = scene.querySelector('.origin-now-copy');
  const oldInk = scene.querySelector('#origin-ink-old');
  const newInk = scene.querySelector('#origin-ink-new');
  let lastOrigin = null;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const nativeFolds = CSS.supports('animation-timeline: view()') &&
    CSS.supports('animation-range: entry 0% entry 58%');
  const measured = nativeFolds ? [flapFold] : folds;
  let frame = 0;

  function unit(n) {
    return Math.max(0, Math.min(1, n));
  }

  function setFraction(el, name, fraction) {
    const value = fraction.toFixed(4);
    if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
  }

  function ease(t, from, to) {
    const n = unit((t - from) / (to - from));
    return n * n * (3 - 2 * n);
  }

  function paintOrigin(position) {
    const t = Math.round(position * 1000) / 1000;
    if (t === lastOrigin) return;
    lastOrigin = t;
    setFraction(scene, '--origin-progress', t);
    setFraction(scene, '--cinch', ease(t, .02, .67));
    setFraction(scene, '--weave', 1 - ease(t, .14, .94));
    setFraction(scene, '--past', 1 - ease(t, .72, .94));
    setFraction(scene, '--present', ease(t, .14, .75));
    setFraction(scene, '--past-type', 1 - ease(t, .2, .47));
    setFraction(scene, '--present-type', ease(t, .47, .72));
    // Both outlines meet the same belt. A feathered reveal moves down the
    // leather, so two complete bags never hang on top of each other.
    const cut = (80 + 190 * ease(t, .18, .86)).toFixed(2);
    oldInk.setAttribute('gradientTransform', 'translate(0 ' + cut + ')');
    newInk.setAttribute('gradientTransform', 'translate(0 ' + cut + ')');
    pastCopy.inert = t >= .47;
    presentCopy.inert = t < .47;
  }

  function draw() {
    frame = 0;
    if (reduced.matches) return;
    const height = document.documentElement.clientHeight;
    // Read the flat hinges together, never the rotating face. A changing angle
    // must not feed back into the scroll position or trigger a layout shift.
    const bounds = measured.map(fold => fold.getBoundingClientRect());
    const coverBox = cover.getBoundingClientRect();
    const stageHeight = scene.offsetHeight;
    const pin = Math.min(mast.offsetHeight, height - stageHeight);
    const scrollRoom = Math.max(1, coverBox.height - stageHeight);
    if (scene.style.top !== pin + 'px') scene.style.top = pin + 'px';
    paintOrigin(unit((pin - coverBox.top) / (scrollRoom * .88)));
    measured.forEach((fold, index) => {
      const rect = bounds[index];
      const entry = Math.min(height, rect.height);
      if (!entry) return;
      const travel = height - rect.top;
      if (!nativeFolds) {
        const progress = fold === samples
          ? (travel - height * .12) / (height * .57)
          : travel / (entry * .58);
        setFraction(fold, '--berta-folded', 1 - unit(progress));
      }
      if (fold === flapFold) {
        // Keep the clasp shut until the paper starts to settle. Its motion
        // then occupies the eye-level part of the scroll, in both directions.
        const start = entry * .54;
        const end = (height + rect.height) * .59;
        const t = unit((travel - start) / (end - start));
        setFraction(flap, '--berta-open', t * t * (3 - 2 * t));
      }
    });
  }

  function schedule() {
    if (!frame && !reduced.matches) frame = requestAnimationFrame(draw);
  }

  const resize = 'ResizeObserver' in window ? new ResizeObserver(schedule) : null;

  function configure() {
    if (reduced.matches) {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('pageshow', schedule);
      resize?.disconnect();
      cancelAnimationFrame(frame);
      frame = 0;
      delete book.dataset.foldMotion;
      delete scene.dataset.motion;
      scene.removeAttribute('style');
      pastCopy.inert = false;
      presentCopy.hidden = true;
      lastOrigin = null;
      folds.forEach(fold => fold.style.removeProperty('--berta-folded'));
      flap.style.removeProperty('--berta-open');
      return;
    }
    book.dataset.foldMotion = nativeFolds ? 'native' : 'script';
    scene.dataset.motion = 'scroll';
    presentCopy.hidden = false;
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    resize?.observe(book);
    resize?.observe(scene);
    resize?.observe(mast);
    draw();
  }

  configure();
  reduced.addEventListener('change', configure);
})();
