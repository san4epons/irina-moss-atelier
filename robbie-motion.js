'use strict';

(() => {
  // Only drawings present in the current presentation follow its scroll position.
  const studies = [];
  function register(selector, property, start, end) {
    const drawing = document.querySelector(selector);
    if (drawing) studies.push({drawing, frame: drawing.closest('.frame-plan'), property, start, end});
  }
  register('[data-relief-scene]', '--light-pass', .87, .4);
  register('[data-flap-scene]', '--flap-open', .87, .4);
  register('[data-bg-contour]', '--contour-progress', .93, .31);
  if (!studies.length) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pending = 0;

  function draw() {
    pending = 0;
    const height = document.documentElement.clientHeight;
    for (const study of studies) {
      const bounds = study.frame.getBoundingClientRect();
      const center = bounds.top + bounds.height / 2;
      // Start low in the viewport and finish before the reader passes the detail.
      const t = Math.max(0, Math.min(1, (study.start - center / height) / (study.start - study.end)));
      const value = (t * t * (3 - 2 * t)).toFixed(4);
      if (study.drawing.style.getPropertyValue(study.property) !== value) {
        study.drawing.style.setProperty(study.property, value);
      }
    }
  }

  function schedule() {
    if (!pending && !reduced.matches) pending = window.requestAnimationFrame(draw);
  }

  function syncMotion() {
    if (reduced.matches) {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('pageshow', schedule);
      window.cancelAnimationFrame(pending);
      pending = 0;
      for (const study of studies) study.drawing.style.removeProperty(study.property);
      return;
    }
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    schedule();
  }

  reduced.addEventListener('change', syncMotion);
  syncMotion();
  document.fonts.ready.then(schedule);
})();
