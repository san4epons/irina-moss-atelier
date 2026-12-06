(() => {
  const track = document.querySelector('.tracing-scroll');
  if (!track) return;

  const scene = track.querySelector('.forest-campaign');
  const sketch = scene.querySelector('.campaign-sketch img');
  const result = scene.querySelector('.tracing-result img');
  const canvas = scene.querySelector('.tracing-motion');
  const film = scene.querySelector('.tracing-frames');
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
  let sceneHeight = 0;
  let consumedOnPause = 0;
  let frame = 0;
  let previousTime = 0;
  let velocity = 0;
  let pair = '';
  let renderer = null;
  let atlas = null;
  let lastCell = -1;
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
    } else if (atlas?.complete && atlas.naturalWidth) {
      // The 6 × 6 contact sheet is a prerender of the same hand and paper.
      const cell = Math.round(progress * 35);
      if (cell !== lastCell) {
        film.style.backgroundPosition = (cell % 6) * 20 + '% ' + Math.floor(cell / 6) * 20 + '%';
        lastCell = cell;
      }
      setSurface('frames');
    } else {
      setSurface(value >= .5 ? 'still' : 'sketch');
    }
  }

  function tick(now) {
    frame = 0;
    if (paused || !distance || document.hidden) return;
    const target = Math.max(0, Math.min(1, (window.scrollY - start) / (distance * .94)));
    const remaining = target - progress;
    const pastScene = window.scrollY >= start + distance + sceneHeight;
    if (Math.abs(remaining) < .0008 || pastScene) {
      if (progress !== target) paint(target);
      previousTime = 0;
      velocity = 0;
      return;
    }

    // Follow a slow drag closely. A flick may move the page immediately, but the
    // pictured hand always needs time to grip, lift and leave the bag in view.
    const dt = Math.min(32, previousTime ? now - previousTime : 16) / 1000;
    previousTime = now;
    const desired = Math.sign(remaining) * Math.min(.92, Math.abs(remaining) * 10);
    const acceleration = velocity * remaining < 0 ? 13 : 7;
    const maxChange = acceleration * dt;
    velocity += Math.max(-maxChange, Math.min(maxChange, desired - velocity));
    const step = velocity * dt;
    const next = step * remaining >= 0 && Math.abs(step) >= Math.abs(remaining)
      ? target : Math.max(0, Math.min(1, progress + step));
    paint(next);
    frame = requestAnimationFrame(tick);
  }

  function requestPaint() {
    if (!frame && distance && !paused && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function measure() {
    sceneHeight = scene.offsetHeight;
    start = window.scrollY + track.getBoundingClientRect().top - mast.offsetHeight;
    if (distance) {
      track.style.setProperty('--reveal-distance', distance + 'px');
      track.style.setProperty('--collection-offset', sceneHeight + distance + 'px');
    }
  }

  function travel() {
    return Math.round(Math.max(340, Math.min(760, scene.offsetHeight * 1.17)));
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
    velocity = 0;
    if (pair) {
      if (!paused) prepareRenderer();
      setDistance(!paused && canAnimate() ? travel() : 0);
    }
    if (paused && reduced.matches) paint(1);
    else requestPaint();
  }

  function releaseRenderer() {
    renderer?.destroy();
    renderer = null;
  }

  function loadFilmstrip() {
    if (atlas) return;
    const image = new Image();
    atlas = image;
    image.onload = () => {
      if (image !== atlas) return;
      film.style.backgroundImage = 'url("' + image.src + '")';
      lastCell = -1;
      paint(progress);
      if (!paused) setDistance(travel());
    };
    image.onerror = () => {
      if (image !== atlas) return;
      setDistance(0);
      paint(1);
    };
    image.src = 'assets/maru-lift-frames-' + (portrait.matches ? 'phone' : 'wide') + '.jpg?v=corner-fold-1';
  }

  function prepareRenderer() {
    if (!renderer && !contextLost && window.createTracingRenderer) {
      renderer = window.createTracingRenderer(canvas, sketch, result, portrait.matches);
    }
    if (!renderer || contextLost) loadFilmstrip();
  }

  function canAnimate() {
    return (renderer && !contextLost) || (atlas?.complete && atlas.naturalWidth);
  }

  function syncImages() {
    if (!sketch.complete || !result.complete || !sketch.naturalWidth || !result.naturalWidth) return;
    const vertical = portrait.matches;
    if ((sketch.naturalHeight > sketch.naturalWidth) !== vertical ||
        (result.naturalHeight > result.naturalWidth) !== vertical) return;
    const sources = sketch.currentSrc + ' ' + result.currentSrc;
    if (pair === sources) return;
    pair = sources;
    atlas = null;
    film.style.removeProperty('background-image');
    releaseRenderer();
    if (!paused) prepareRenderer();
    paint(progress);
    if (!paused && canAnimate()) setDistance(travel());
    else if (!distance) track.dataset.reveal = 'static';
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
    atlas = null;
    film.style.removeProperty('background-image');
    releaseRenderer();
    setDistance(0);
    setSurface('sketch');
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    if (!paused && pair) loadFilmstrip();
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
