(() => {
  const button = document.querySelector('.stitch-zoom');
  if (!button) return;
  const figure = button.closest('figure');
  button.hidden = false;
  button.addEventListener('click', () => {
    const zoomed = figure.classList.toggle('is-close');
    button.setAttribute('aria-label', zoomed ? 'Вернуть общий план ручного шва' : 'Увеличить фотографию ручного шва');
    button.querySelector('span').textContent = zoomed ? '−' : '+';
  });
})();
