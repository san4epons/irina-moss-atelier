(() => {
  const list = document.querySelector('.selection-models');
  if (!list) return;
  const rail = matchMedia('(min-width: 641px) and (prefers-reduced-motion: no-preference)');
  let pointerX;
  let pointerY;

  function feature(card) {
    const model = card?.dataset.model || 'bg';
    if (list.dataset.featured !== model) list.dataset.featured = model;
  }

  function keyboardCard() {
    return list.querySelector('a:focus-visible')?.closest('li');
  }

  // Pointer movement expresses intent. An animated edge passing under a
  // stationary pointer must never start another transition.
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
    feature(rail.matches ? keyboardCard() : null);
  });
  list.addEventListener('focusin', () => {
    const card = keyboardCard();
    if (rail.matches && card) feature(card);
  });
  list.addEventListener('focusout', event => {
    if (!list.contains(event.relatedTarget)) feature(null);
  });
  rail.addEventListener('change', () => feature(rail.matches ? keyboardCard() : null));
})();
