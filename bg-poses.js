'use strict';

(() => {
  const chapter = document.getElementById('carry');
  const stage = chapter.querySelector('.bg-stage');
  const viewport = stage.querySelector('.bg-window');
  const track = stage.querySelector('.bg-track');
  const scenes = [...track.querySelectorAll('[data-scene]')];
  const links = [...stage.querySelectorAll('[data-scene-link]')];
  const thread = stage.querySelector('.bg-thread-fill');
  const profile = track.querySelector('.bg-profile-note');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.max(0, Math.min(1, n));
  let start = 0, travel = 0, range = 0;
  let shown = 0, active = -1, drawn = -1;
  let frame = 0, lastTime = 0, sideways = null, settleTimer = 0;

  function mark(position) {
    if (position === drawn) return;
    drawn = position;
    thread.style.strokeDashoffset = String(1 - position);
    profile.style.setProperty('--leader', clamp((position - .24) * 4.5));
    const nearest = Math.round(position * (scenes.length - 1));
    if (active === nearest) return;
    active = nearest;
    links.forEach((link, index) => {
      if (index === nearest) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
  }

  function paint(x) {
    shown = x;
    track.style.transform = 'translate3d(' + -x + 'px, 0, 0)';
    mark(x / range);
  }

  function render(time) {
    frame = 0;
    if (!travel || sideways) return;
    const target = clamp((window.scrollY - start) / travel) * range;
    const distance = target - shown;
    // A short time-based settle bridges uneven input events at any refresh rate.
    const delta = lastTime ? Math.min(64, time - lastTime) : 16;
    lastTime = time;
    if (Math.abs(distance) < .15 || window.scrollY < start || window.scrollY > start + travel) {
      paint(target);
      lastTime = 0;
      return;
    }
    paint(shown + distance * (1 - Math.exp(-delta / 29)));
    frame = requestAnimationFrame(render);
  }

  function schedule() {
    if (!travel || sideways || frame) return;
    const y = window.scrollY;
    if ((y <= start && shown === 0) || (y >= start + travel && shown === range)) return;
    frame = requestAnimationFrame(render);
  }

  // A sideways gesture belongs to the native horizontal scroller, including
  // its inertia. Hand the result back to the page once, at the end of the swipe.
  function beginSideways() {
    if (!travel || sideways) return;
    sideways = {x: shown, y: window.scrollY};
    // Interrupt a link's smooth vertical navigation when a new gesture starts.
    window.scrollTo({top: sideways.y, behavior: 'instant'});
    cancelAnimationFrame(frame);
    frame = lastTime = 0;
    track.style.transform = 'none';
    viewport.scrollLeft = shown;
  }

  function finishSideways() {
    clearTimeout(settleTimer);
    if (!sideways) return;
    const x = clamp(viewport.scrollLeft / range) * range;
    const initial = sideways;
    sideways = null;
    viewport.scrollLeft = 0;
    paint(x);
    if (Math.abs(x - initial.x) > 1) {
      const verticalDelta = window.scrollY - initial.y;
      window.scrollTo({top: start + x / range * travel + verticalDelta, behavior: 'instant'});
    }
    schedule();
  }

  function settleSoon() {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(finishSideways, 135);
  }

  let touching = false;
  viewport.addEventListener('touchstart', event => {
    if (event.touches.length !== 1) return;
    touching = true;
    clearTimeout(settleTimer);
    beginSideways();
  }, {passive: true});

  function releaseTouch(event) {
    touching = event.touches.length > 0;
    if (!touching && sideways) settleSoon();
  }
  viewport.addEventListener('touchend', releaseTouch, {passive: true});
  viewport.addEventListener('touchcancel', releaseTouch, {passive: true});
  viewport.addEventListener('wheel', event => {
    if (event.ctrlKey) return;
    if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      beginSideways();
      if (sideways) settleSoon();
    } else {
      finishSideways();
    }
  }, {passive: false});
  viewport.addEventListener('scroll', () => {
    if (!sideways) return;
    mark(clamp(viewport.scrollLeft / range));
    if (!touching) settleSoon();
  }, {passive: true});
  viewport.addEventListener('scrollend', () => {
    if (!touching) finishSideways();
  }, {passive: true});
  window.addEventListener('scroll', () => {
    if (sideways && Math.abs(window.scrollY - sideways.y) > 1) finishSideways();
    schedule();
  }, {passive: true});

  function measure() {
    const canPin = !reduced.matches && window.innerHeight >= 520;
    chapter.classList.toggle('is-pinned', canPin);
    if (canPin) {
      const inset = parseFloat(getComputedStyle(stage).top);
      const height = stage.getBoundingClientRect().height;
      if (height + inset + 8 <= window.innerHeight) {
        chapter.style.setProperty('--stage-height', height + 'px');
        const rect = chapter.getBoundingClientRect();
        const nextTravel = rect.height - height;
        const nextRange = viewport.clientWidth * (scenes.length - 1);
        const nextStart = window.scrollY + rect.top - inset;
        // Safari's address bar can resize the visual viewport during a swipe
        // without changing the layout or the stable-height chapter.
        if (nextRange === range && nextTravel === travel && Math.abs(nextStart - start) < .5) return;
        travel = nextTravel;
        range = nextRange;
        start = nextStart;
        if (!sideways && travel && range) {
          viewport.scrollLeft = 0;
          paint(clamp((window.scrollY - start) / travel) * range);
        }
        return;
      }
    }
    clearTimeout(settleTimer);
    cancelAnimationFrame(frame);
    frame = lastTime = travel = 0;
    active = drawn = -1;
    sideways = null;
    chapter.classList.remove('is-pinned');
    track.style.removeProperty('transform');
    viewport.scrollLeft = 0;
    thread.style.removeProperty('stroke-dashoffset');
    profile.style.removeProperty('--leader');
    links.forEach(link => link.removeAttribute('aria-current'));
  }

  function goTo(index, behavior) {
    finishSideways();
    viewport.scrollLeft = 0;
    window.scrollTo({top: start + index / (scenes.length - 1) * travel, behavior});
    if (behavior === 'instant') paint(clamp((window.scrollY - start) / travel) * range);
  }
  function alignFragment() {
    const index = scenes.findIndex(scene => '#' + scene.id === location.hash);
    if (travel && index !== -1) goTo(index, 'instant');
  }

  links.forEach((link, index) => {
    link.addEventListener('click', event => {
      if (!travel || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.replaceState(history.state, '', link.hash);
      goTo(index, 'smooth');
    });
    link.addEventListener('keydown', event => {
      const direction = {ArrowLeft: -1, ArrowRight: 1}[event.key];
      if (!direction) return;
      event.preventDefault();
      const next = links[Math.min(links.length - 1, Math.max(0, index + direction))];
      next.focus({preventScroll: true});
      next.click();
    });
  });

  window.addEventListener('resize', measure);
  window.addEventListener('hashchange', alignFragment);
  window.addEventListener('pageshow', event => {
    measure();
    if (!event.persisted) alignFragment();
  });
  reduced.addEventListener('change', measure);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(chapter.closest('article'));
  }
  measure();
  alignFragment();
})();
