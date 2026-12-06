(() => {
  const track = document.querySelector('.tracing-scroll');
  if (!track) return;

  const scene = track.querySelector('.forest-campaign');
  const sketch = scene.querySelector('.campaign-sketch img');
  const result = scene.querySelector('.tracing-result img');
  const canvas = scene.querySelector('.tracing-motion');
  const collection = track.querySelector('.home-selection');
  const mast = document.querySelector('.mast');
  const portrait = matchMedia('(max-width: 700px) and (orientation: portrait)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const anchor = document.createElement('span');
  const collectionId = collection.id;
  anchor.className = 'tracing-anchor';
  anchor.setAttribute('aria-hidden', 'true');

  let paused = reduced.matches;
  let progress = paused ? 1 : 0;
  let distance = 0;
  let start = 0;
  let consumedOnPause = 0;
  let frame = 0;
  let previousTime = 0;
  let pair = '';
  let renderer = null;
  let contextLost = false;

  function setSurface(name) {
    if (track.dataset.surface !== name) track.dataset.surface = name;
  }

  function paint(value) {
    progress = value;
    if (value === 0 || !pair) {
      setSurface('sketch');
    } else if (value === 1) {
      setSurface('still');
    } else if (renderer && !contextLost && renderer.draw(value)) {
      setSurface('canvas');
    } else {
      // The paper edge still follows the scroll on browsers without WebGL.
      const edge = -30 + value * 160;
      track.style.setProperty('--tracing-edge', 'polygon(0 0,' + (edge - 15) + '% 0,' + (edge + 15) + '% 100%,0 100%)');
      setSurface('wipe');
    }
  }

  function tick(now) {
    frame = 0;
    if (paused || !distance || document.hidden) return;
    const target = Math.max(0, Math.min(1, (window.scrollY - start) / (distance * .87)));
    // A short time-based ease softens touch momentum without taking over the scroll.
    const dt = previousTime ? Math.min(64, now - previousTime) : 16;
    const difference = target - progress;
    if (Math.abs(difference) < .001 || window.scrollY > start + distance + scene.offsetHeight) {
      if (progress !== target) paint(target);
      previousTime = 0;
      return;
    }
    previousTime = now;
    paint(progress + difference * (1 - Math.exp(-dt / 48)));
    frame = requestAnimationFrame(tick);
  }

  function requestPaint() {
    if (!frame && distance && !paused && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function measure() {
    start = window.scrollY + track.getBoundingClientRect().top - mast.offsetHeight;
    if (distance) {
      track.style.setProperty('--reveal-distance', distance + 'px');
      track.style.setProperty('--collection-offset', scene.offsetHeight + distance + 'px');
    }
  }

  function travel() {
    return Math.round(Math.max(290, Math.min(660, scene.offsetHeight * .96)));
  }

  function setDistance(next) {
    if (distance === next) return;
    measure();
    const y = window.scrollY;
    const before = Math.max(0, Math.min(distance, y - start));
    // Keep the content under the visitor's finger in place when pausing, rotating
    // or loading directly at the collection. Native scrolling owns every other move.
    let after = 0;
    if (next) {
      if (distance) after = before / distance * next;
      else if (y > start + 2) after = next;
      else after = consumedOnPause * next;
    } else if (distance) {
      consumedOnPause = before / distance;
    }
    distance = next;
    if (distance) {
      collection.removeAttribute('id');
      anchor.id = collectionId;
      track.append(anchor);
      track.dataset.reveal = 'ready';
    } else {
      anchor.remove();
      collection.id = collectionId;
      track.dataset.reveal = 'static';
    }
    measure();
    if (Math.abs(after - before) > .5) window.scrollTo({top: y + after - before, behavior: 'instant'});
    requestPaint();
  }

  function syncMotion(next) {
    if (paused === next) return;
    paused = next;
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    if (pair) {
      if (!paused) prepareRenderer();
      setDistance(paused ? 0 : travel());
    }
    if (paused && reduced.matches) paint(1);
    else requestPaint();
  }

  function releaseRenderer() {
    renderer?.destroy();
    renderer = null;
  }

  function prepareRenderer() {
    if (!renderer && !contextLost && window.createTracingRenderer) {
      renderer = window.createTracingRenderer(canvas, sketch, result, portrait.matches);
    }
  }

  function syncImages() {
    if (!sketch.complete || !result.complete || !sketch.naturalWidth || !result.naturalWidth) return;
    const vertical = portrait.matches;
    if ((sketch.naturalHeight > sketch.naturalWidth) !== vertical ||
        (result.naturalHeight > result.naturalWidth) !== vertical) return;
    const sources = sketch.currentSrc + ' ' + result.currentSrc;
    if (pair === sources) return;
    pair = sources;
    releaseRenderer();
    if (!paused) prepareRenderer();
    paint(progress);
    if (!paused) setDistance(travel());
    else track.dataset.reveal = 'static';
    requestPaint();
  }

  function resized() {
    if (distance) setDistance(travel());
    measure();
    renderer?.resize();
    syncImages();
    paint(progress);
    requestPaint();
  }

  scene.addEventListener('forestmotion', event => syncMotion(event.detail.paused));
  reduced.addEventListener('change', event => syncMotion(event.matches));
  const observer = new ResizeObserver(resized);
  observer.observe(scene);
  observer.observe(mast);
  for (const img of [sketch, result]) img.addEventListener('load', syncImages);
  result.addEventListener('error', () => {
    pair = '';
    releaseRenderer();
    setDistance(0);
    setSurface('sketch');
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    paint(progress);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    pair = '';
    syncImages();
  });
  window.addEventListener('scroll', requestPaint, {passive: true});
  window.addEventListener('pageshow', resized);
  document.addEventListener('visibilitychange', requestPaint);
  syncImages();
})();
