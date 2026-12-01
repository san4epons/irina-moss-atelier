(() => {
  const button = document.querySelector('.pattern-zoom');
  if (!button) return;
  const figure = button.closest('figure');
  button.hidden = false;
  button.addEventListener('click', () => {
    const zoomed = figure.classList.toggle('is-close');
    button.setAttribute('aria-label', zoomed ? 'Показать выкройку MARÙ целиком' : 'Увеличить выкройку MARÙ');
    button.querySelector('span').textContent = zoomed ? '−' : '+';
  });
})();
