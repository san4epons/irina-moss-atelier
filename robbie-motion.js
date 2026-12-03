'use strict';

(() => {
  // Only drawings present in the current presentation follow its scroll position.
  const studies = [];
  function register(selector, property, start, end) {
    const drawing = document.querySelector(selector);
    if (drawing) studies.push({drawing, frame: drawing.closest('.frame-plan'), property, start, end, near: true});
  }
  register('[data-relief-scene]', '--light-pass', .87, .4);
  register('[data-flap-scene]', '--flap-open', .87, .4);
  register('[data-outfit-scene]', '--outfit-turn', 1.02, .25);
  register('[data-bg-contour]', '--contour-progress', .93, .31);
  const grain = document.querySelector('.bg-grain-camera');
  if (grain) {
    const nativePan = CSS.supports('view-timeline: --bg-grain-pass block') &&
      CSS.supports('animation-timeline: --bg-grain-pass') && CSS.supports('animation-range: entry 55% exit 45%');
    grain.dataset.pan = nativePan ? 'native' : 'script';
    if (!nativePan) register('.bg-grain-camera', '--grain-pass', .98, .04);
  }
  if (!studies.length) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pending = 0;

  function draw() {
    pending = 0;
    const height = document.documentElement.clientHeight;
    for (const study of studies) {
      if (!study.near) continue;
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
    if (!pending && !reduced.matches && studies.some(study => study.near)) pending = window.requestAnimationFrame(draw);
  }

  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    if (reduced.matches) return;
    for (const entry of entries) {
      const study = studies.find(item => item.frame === entry.target);
      study.near = entry.isIntersecting;
      if (!study.near) {
        const endpoint = entry.boundingClientRect.bottom <= 0 ? '1.0000' : '0.0000';
        study.drawing.style.setProperty(study.property, endpoint);
      }
    }
    schedule();
  }, {rootMargin: '20% 0px'}) : null;

  function syncMotion() {
    if (reduced.matches) {
      observer?.disconnect();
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
    for (const study of studies) observer?.observe(study.frame);
    schedule();
  }

  reduced.addEventListener('change', syncMotion);
  syncMotion();
  document.fonts.ready.then(schedule);
})();
