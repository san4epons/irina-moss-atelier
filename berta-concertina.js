'use strict';

(() => {
  const book = document.querySelector('#berta-book.berta-concertina');
  if (!book) return;

  const folds = Array.from(book.querySelectorAll('.berta-fold'));
  const samples = book.querySelector('#material')?.closest('.berta-fold');
  const flap = book.querySelector('#flap');
  const flapFold = flap?.closest('.berta-fold');
  if (!folds.length || !flapFold) return;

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

  function draw() {
    frame = 0;
    if (reduced.matches) return;
    const height = document.documentElement.clientHeight;
    // Read the flat hinges together, never the rotating face. A changing angle
    // must not feed back into the scroll position or trigger a layout shift.
    const bounds = measured.map(fold => fold.getBoundingClientRect());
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
      folds.forEach(fold => fold.style.removeProperty('--berta-folded'));
      flap.style.removeProperty('--berta-open');
      return;
    }
    book.dataset.foldMotion = nativeFolds ? 'native' : 'script';
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    resize?.observe(book);
    draw();
  }

  configure();
  reduced.addEventListener('change', configure);
})();
