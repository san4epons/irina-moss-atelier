(() => {
  const list = document.querySelector('.collection-preview-list');
  const rail = matchMedia('(min-width:641px), (orientation:landscape), (any-hover:hover) and (any-pointer:fine)');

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
    if (!rail.matches || event.pointerType !== 'mouse') return;
    const card = event.target.closest('a')?.closest('li');
    if (card) feature(card);
  });
  list.addEventListener('pointerleave', () => feature(keyboardCard()));
  list.addEventListener('focusin', () => {
    const card = keyboardCard();
    if (rail.matches && card) feature(card);
  });
  list.addEventListener('focusout', event => {
    if (!list.contains(event.relatedTarget)) feature(null);
  });
  rail.addEventListener('change', () => feature(rail.matches ? keyboardCard() : null));
})();
