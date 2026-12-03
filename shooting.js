'use strict';

(() => {
  const guide = document.querySelector('.shoot-guide');
  const chooser = guide.querySelector('#shoot-select');
  const links = [...guide.querySelectorAll('.shoot-index a')];
  const panes = [...guide.querySelectorAll('.shoot-pane')];
  const dialog = guide.querySelector('dialog');
  const enlarged = dialog.querySelector('img');
  const art = dialog.querySelector('.shoot-dialog-art');
  const caption = dialog.querySelector('h2');
  let opener = null;

  function show(jump) {
    const target = document.getElementById(location.hash.slice(1));
    const current = target?.closest('.shoot-pane') || panes[0];
    for (const pane of panes) pane.hidden = pane !== current;
    for (const link of links) {
      if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    chooser.value = current.id;
    if (jump && target && current.contains(target)) target.scrollIntoView({block: 'start'});
  }
  guide.classList.add('shoot-interactive');
  chooser.addEventListener('change', () => { location.hash = chooser.value; });
  window.addEventListener('hashchange', () => show(true));
  window.addEventListener('pageshow', () => show(false));
  show(Boolean(location.hash));

  if (typeof dialog.showModal !== 'function') return;
  guide.addEventListener('click', event => {
    const link = event.target.closest('a.shoot-zoom');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = link;
    const thumb = link.querySelector('img');
    enlarged.src = link.href;
    enlarged.alt = thumb.alt;
    const ratio = thumb.naturalWidth ? thumb.naturalWidth / thumb.naturalHeight : Number(thumb.getAttribute('width')) / Number(thumb.getAttribute('height'));
    art.style.setProperty('--zoom-ratio', ratio);
    art.querySelector('.shoot-crop')?.remove();
    const crop = link.querySelector('.shoot-crop');
    if (crop) art.append(crop.cloneNode());
    caption.textContent = link.dataset.title;
    dialog.showModal();
  });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {if (event.target === dialog) dialog.close();});
  dialog.addEventListener('close', () => {enlarged.removeAttribute('src'); opener?.focus({preventScroll: true});});
})();
