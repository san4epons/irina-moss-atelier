'use strict';

(() => {
  const chapter = document.getElementById('carry');
  const stage = chapter.querySelector('.bg-stage');
  const viewport = stage.querySelector('.bg-window');
  const scenes = [...viewport.querySelectorAll('[data-scene]')];
  const links = [...stage.querySelectorAll('[data-scene-link]')];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.max(0, Math.min(1, n));
  let travel = 0;
  let inset = 0;
  let writtenX = 0;
  let active = -1;
  let pending = 0;
  let drawn = '';

  // Each camera angle rests briefly while the reader continues scrolling.
  function fromPage(fraction) {
    if (fraction < .5) return .5 * clamp((fraction - .06) / .37);
    return .5 + .5 * clamp((fraction - .55) / .36);
  }
  function toPage(position) {
    if (position === .5) return .49;
    return position < .5 ? .06 + position * .74 : .55 + (position - .5) * .72;
  }
  function chapterStart() {
    return window.scrollY + chapter.getBoundingClientRect().top - inset;
  }
  function mark(position) {
    const value = position.toFixed(5);
    if (value === drawn) return;
    drawn = value;
    chapter.style.setProperty('--pose-progress', value);
    const nearest = Math.round(position * (scenes.length - 1));
    if (active === nearest) return;
    active = nearest;
    links.forEach((link, index) => {
      if (index === nearest) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
  }
  function render() {
    pending = 0;
    if (!travel) return;
    const position = fromPage(clamp((window.scrollY - chapterStart()) / travel));
    const range = viewport.scrollWidth - viewport.clientWidth;
    const x = Math.round(range * position);
    if (Math.abs(viewport.scrollLeft - x) > 1) viewport.scrollLeft = x;
    writtenX = viewport.scrollLeft;
    mark(position);
  }
  function schedule() {
    if (travel && !pending) pending = requestAnimationFrame(render);
  }
  function goTo(index, behavior) {
    const position = index / (scenes.length - 1);
    window.scrollTo({top: chapterStart() + toPage(position) * travel, behavior});
  }
  function alignFragment() {
    const index = scenes.findIndex(scene => '#' + scene.id === location.hash);
    if (travel && index !== -1) goTo(index, 'instant');
  }
  function measure() {
    chapter.classList.toggle('is-pinned', !reduced.matches && window.innerHeight >= 520);
    if (chapter.classList.contains('is-pinned')) {
      inset = parseFloat(getComputedStyle(stage).top);
      const height = stage.getBoundingClientRect().height;
      if (height + inset + 8 <= window.innerHeight) {
        travel = Math.round(Math.min(800, Math.max(365, window.innerHeight * .82))) * (scenes.length - 1);
        chapter.style.setProperty('--stage-height', height + 'px');
        chapter.style.setProperty('--pose-travel', travel + 'px');
        render();
        return;
      }
    }
    travel = 0;
    active = -1;
    drawn = '';
    chapter.classList.remove('is-pinned');
    chapter.style.removeProperty('--pose-progress');
    links.forEach(link => link.removeAttribute('aria-current'));
  }

  viewport.addEventListener('scroll', () => {
    if (!travel || Math.abs(viewport.scrollLeft - writtenX) < 2) return;
    // A native sideways swipe also advances the page, so the next downward
    // gesture continues from the angle currently visible on the phone.
    writtenX = viewport.scrollLeft;
    const position = clamp(writtenX / (viewport.scrollWidth - viewport.clientWidth));
    mark(position);
    window.scrollTo({top: chapterStart() + toPage(position) * travel, behavior: 'instant'});
  }, {passive: true});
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
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', measure);
  window.addEventListener('hashchange', alignFragment);
  window.addEventListener('pageshow', event => {
    measure();
    if (!event.persisted) alignFragment();
  });
  reduced.addEventListener('change', measure);
  if ('ResizeObserver' in window) {
    // Re-check the fit after text wraps, a font loads, or a zoom level changes.
    // Observing a panel also works in the stacked, short-screen layout.
    let panelWidth = -1;
    let panelHeight = -1;
    const observer = new ResizeObserver(() => {
      const width = stage.clientWidth;
      const height = stage.offsetHeight;
      if (width === panelWidth && height === panelHeight) return;
      measure();
      panelWidth = stage.clientWidth;
      panelHeight = stage.offsetHeight;
    });
    observer.observe(stage);
  }
  measure();
  alignFragment();
})();
