(() => {
  const list = document.querySelector('.selection-models');
  if (!list) return;
  const rail = matchMedia('(min-width: 641px) and (prefers-reduced-motion: no-preference)');
  const cards = [...list.children];
  const smallScale = 1 / 1.6;
  const duration = .42;
  const frequency = 23;
  const layers = cards.flatMap(card => [card, card.querySelector('.cover-plate')]);
  let active = 0;
  let origin = 0;
  let weights = cards.map((_, i) => Number(i === active));
  let speeds = cards.map(() => 0);
  let animations = [];
  let pointerX;
  let pointerY;

  // One critically damped spring per cover. A reversal inherits the position
  // and velocity of the previous gesture, including movements cut short.
  function stateAt(seconds) {
    return weights.map((weight, i) => {
      const goal = Number(i === active);
      if (seconds >= duration) return [goal, 0];
      const offset = weight - goal;
      const slope = speeds[i] + frequency * offset;
      const decay = Math.exp(-frequency * seconds);
      return [goal + (offset + slope * seconds) * decay,
              (speeds[i] - frequency * slope * seconds) * decay];
    });
  }

  function poses(seconds) {
    let edge = 0;
    return stateAt(seconds).flatMap(([weight]) => {
      const scale = smallScale + weight * (1 - smallScale);
      const position = edge;
      edge += scale;
      return ['translateX(' + (position * 100).toFixed(4) + '%)', 'scale(' + scale.toFixed(6) + ')'];
    });
  }

  function stop() {
    animations.forEach(animation => animation.cancel());
    animations = [];
  }

  function feature(card, immediate = false) {
    const next = Math.max(0, cards.indexOf(card));
    if (!immediate && next === active) return;
    const now = document.timeline.currentTime ?? performance.now();
    const current = stateAt(Math.max(0, (now - origin) / 1000));
    weights = current.map(point => point[0]);
    speeds = current.map(point => point[1]);
    origin = now;
    active = next;
    list.dataset.featured = cards[next].dataset.model;
    cards.forEach((item, i) => item.toggleAttribute('data-expanded', i === next));
    stop();

    const end = poses(duration);
    layers.forEach((layer, i) => { layer.style.transform = end[i]; });
    if (immediate) {
      weights = cards.map((_, i) => Number(i === active));
      speeds.fill(0);
      return;
    }

    // Sample all layers on the same timeline. The browser composites the
    // travel and scale, with no layout reads or frame loop during a hover.
    const steps = 28;
    const frames = Array.from({length: steps + 1}, (_, i) => poses(duration * i / steps));
    layers.forEach((layer, i) => {
      const transforms = frames.map(frame => frame[i]);
      if (transforms.every(transform => transform === end[i])) return;
      const animation = layer.animate({transform: transforms}, {duration: duration * 1000, easing: 'linear'});
      animation.startTime = now;
      animations.push(animation);
    });
  }

  function keyboardCard() {
    return list.querySelector('a:focus-visible')?.closest('li');
  }

  function sync() {
    pointerX = pointerY = undefined;
    list.toggleAttribute('data-cover-motion', rail.matches);
    if (rail.matches) {
      feature(keyboardCard(), true);
    } else {
      stop();
      layers.forEach(layer => layer.style.removeProperty('transform'));
      cards.forEach(card => card.removeAttribute('data-expanded'));
      list.dataset.featured = cards[0].dataset.model;
    }
  }

  // A moving edge may cross the pointer while the visitor holds it still.
  // Change the selection only on actual movement into the visible artwork.
  list.addEventListener('pointermove', event => {
    if (!rail.matches || event.pointerType === 'touch') return;
    if (pointerX === event.clientX && pointerY === event.clientY) return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    const card = event.target.closest('a')?.closest('li');
    if (card) feature(card);
  });
  list.addEventListener('pointerleave', () => {
    pointerX = pointerY = undefined;
    if (rail.matches) feature(keyboardCard());
  });
  list.addEventListener('focusin', () => {
    const card = keyboardCard();
    if (rail.matches && card) feature(card);
  });
  list.addEventListener('focusout', event => {
    if (rail.matches && !list.contains(event.relatedTarget)) feature(null);
  });
  rail.addEventListener('change', sync);
  sync();
})();
