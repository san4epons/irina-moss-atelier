'use strict';

(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scenes = [
    {section: document.getElementById('flap'), property: '--berta-open', anchor: '.story-art'},
    {section: document.getElementById('carry'), property: '--berta-fit', anchor: '.berta-diptych'}
  ];
  let frame = 0;

  function draw() {
    frame = 0;
    const height = document.documentElement.clientHeight;
    for (const scene of scenes) {
      const rect = scene.anchorElement.getBoundingClientRect();
      const distance = Math.min(height * .47, rect.height * .55);
      const range = height * .42 + distance;
      const progress = Math.max(0, Math.min(1, (height * .81 - rect.top) / range));
      const value = progress.toFixed(3);
      if (value !== scene.value) {
        scene.section.style.setProperty(scene.property, value);
        scene.value = value;
      }
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function configure() {
    if (reducedMotion.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('pageshow', schedule);
      for (const scene of scenes) {
        scene.section.style.removeProperty(scene.property);
        scene.value = null;
      }
      return;
    }
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    schedule();
  }

  for (const scene of scenes) {
    scene.anchorElement = scene.section?.querySelector(scene.anchor);
    if (!scene.anchorElement) return;
  }
  configure();
  reducedMotion.addEventListener('change', configure);
})();
