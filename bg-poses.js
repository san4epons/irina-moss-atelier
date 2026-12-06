(() => {
  const section = document.querySelector('#carry.bg-poses');
  if (!section || typeof window.createBGFixedArt !== 'function') return;
  const pin = section.querySelector('.bg-fixed-pin');
  const svg = pin.querySelector('.bg-fixed-art');
  const stops = [...pin.querySelectorAll('[data-pose-stop]')];
  const positions = stops.map(stop => Number(stop.dataset.poseStop));
  const meters = [...pin.querySelectorAll('.bg-fixed-meter')];
  const notes = [...pin.querySelectorAll('.bg-fixed-notes p')];
  const draw = window.createBGFixedArt(svg);
  if (typeof draw !== 'function') return;

  const canPin = matchMedia('screen and (prefers-reduced-motion: no-preference) and (min-height: 330px)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const oldStops = {'#bg-duga': 0, '#study-frame': 0, '#portrait': 1};
  const turn = positions[1];
  const endHold = .045;
  const motionSpan = 1 - 2 * endHold;
  let start = 0;
  let travel = 0;
  let pinHeight = 0;
  let position = NaN;
  let velocity = 0;
  let active = -1;
  let frame = 0;
  let lastTime = 0;

  function paint(value) {
    if (value === position) return;
    position = value;
    draw(value);
    meters.forEach((meter, i) => {
      const along = clamp((value - positions[i]) / (positions[i + 1] - positions[i]));
      meter.style.setProperty('--position', along.toFixed(4));
    });
    const next = positions.reduce((nearest, stop, i) =>
      Math.abs(value - stop) < Math.abs(value - positions[nearest]) ? i : nearest, 0);
    if (next === active) return;
    active = next;
    stops.forEach((stop, i) => {
      if (i === next) stop.setAttribute('aria-current', 'step');
      else stop.removeAttribute('aria-current');
    });
    notes.forEach((note, i) => note.setAttribute('aria-hidden', String(i !== next)));
  }

  function target() {
    // Leave a short hold at each endpoint within the same native scroll span.
    const value = clamp(((window.scrollY - start) / travel - endHold) / motionSpan);
    // Browsers round anchor scroll positions to the nearest CSS pixel.
    return positions.find(stop => Math.abs(stop - value) * travel * motionSpan <= .75) ?? value;
  }

  function stopFrame() {
    cancelAnimationFrame(frame);
    frame = lastTime = velocity = 0;
  }

  function tick(now) {
    frame = 0;
    if (!travel || document.hidden) return;
    const goal = target();
    const difference = goal - position;
    const offscreen = window.scrollY > start + travel + pinHeight ||
      window.scrollY + window.innerHeight < start;
    if (offscreen || Math.abs(difference) < .0008) {
      paint(goal);
      lastTime = velocity = 0;
      return;
    }

    // Follow a slow drag closely. A fling still gives the arm and bag time
    // to change pose, while the page itself stays under the visitor's control.
    const dt = (lastTime ? Math.min(32, now - lastTime) : 16) / 1000;
    lastTime = now;
    // Slow the gesture while the side panel is visible. The final movement
    // to the hip can then regain speed, in either scroll direction.
    const blend = clamp((Math.abs(position - turn) - .07) / .14);
    const speedLimit = .34 + .8 * blend * blend * (3 - 2 * blend);
    const wanted = Math.sign(difference) * Math.min(speedLimit, Math.abs(difference) * 12);
    const acceleration = velocity * difference < 0 ? 14 : 8;
    const change = acceleration * dt;
    velocity += Math.max(-change, Math.min(change, wanted - velocity));
    const step = velocity * dt;
    paint(step * difference >= 0 && Math.abs(step) >= Math.abs(difference)
      ? goal : clamp(position + step));
    frame = requestAnimationFrame(tick);
  }

  function schedule() {
    if (!travel || document.hidden || frame || target() === position && !velocity) return;
    frame = requestAnimationFrame(tick);
  }

  function measure() {
    section.toggleAttribute('data-fixed-motion', canPin.matches);
    if (!canPin.matches) {
      stopFrame();
      travel = 0;
      position = NaN;
      return;
    }
    const rect = section.getBoundingClientRect();
    const inset = parseFloat(getComputedStyle(pin).top);
    pinHeight = pin.getBoundingClientRect().height;
    start = window.scrollY + rect.top - inset;
    travel = rect.height - pinHeight;
    if (travel <= 0) return;
    // A mobile browser toolbar can change height in the middle of a swipe.
    // Re-measure the stationary camera without snapping the pose to its target.
    if (!Number.isFinite(position)) paint(target());
    schedule();
  }

  function goTo(value, instant) {
    const fraction = value > 0 && value < 1 ? endHold + motionSpan * value : value;
    const top = start + travel * fraction;
    window.scrollTo({top, behavior: instant ? 'instant' : 'smooth'});
    if (instant) {
      stopFrame();
      paint(target());
    } else schedule();
  }

  function alignFragment() {
    const hash = location.hash;
    if (hash === '#carry') {
      if (travel) goTo(0, true);
      return;
    }
    const link = stops.find(stop => stop.hash === hash);
    const value = link ? Number(link.dataset.poseStop) : oldStops[hash];
    if (typeof value !== 'number') return;
    if (travel) goTo(value, true);
    else if (!link) document.querySelector(stops[positions.indexOf(value)].hash)?.scrollIntoView();
  }

  stops.forEach((stop, i) => {
    stop.addEventListener('click', event => {
      if (!travel || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.replaceState(history.state, '', stop.hash);
      goTo(Number(stop.dataset.poseStop), false);
    });
    stop.addEventListener('keydown', event => {
      const last = stops.length - 1;
      const index = {ArrowLeft: Math.max(0, i - 1), ArrowRight: Math.min(last, i + 1), Home: 0, End: last}[event.key];
      if (!travel || index === undefined) return;
      event.preventDefault();
      stops[index].focus({preventScroll: true});
      stops[index].click();
    });
  });
  canPin.addEventListener('change', measure);
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', measure);
  window.addEventListener('hashchange', alignFragment);
  window.addEventListener('pageshow', event => {
    measure();
    if (!event.persisted) alignFragment();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopFrame();
    else schedule();
  });
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(measure);
    observer.observe(pin);
    observer.observe(section.closest('article'));
  }
  measure();
  alignFragment();
})();
