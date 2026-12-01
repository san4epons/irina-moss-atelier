'use strict';

function addLeatherHelp(valueCell) {
  const hint = document.createElement('span');
  hint.className = 'material-help';
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'material-trigger';
  trigger.textContent = '?';
  trigger.setAttribute('aria-label', 'О натуральной коже');
  trigger.setAttribute('aria-controls', 'leather-explanation');
  trigger.setAttribute('aria-describedby', 'leather-explanation');
  trigger.setAttribute('aria-expanded', 'false');
  const explanation = document.createElement('span');
  explanation.id = 'leather-explanation';
  explanation.className = 'material-note';
  explanation.setAttribute('role', 'tooltip');
  explanation.hidden = true;
  explanation.textContent = 'Натуральную кожу получают выделкой шкур животных. Природное переплетение волокон придаёт ей прочность и гибкость. На сгибах и при боковом свете особенно заметна её фактура.';
  hint.append(trigger, explanation);
  valueCell.append('\u00a0', hint);
  let pinned = false;
  function show(open) {
    explanation.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (open) placeLeatherNote(hint);
    else pinned = false;
  }
  hint.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') show(true); });
  hint.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && !pinned && !hint.querySelector(':focus-visible')) show(false);
  });
  trigger.addEventListener('focus', () => { if (trigger.matches(':focus-visible')) show(true); });
  hint.addEventListener('focusout', event => { if (!hint.contains(event.relatedTarget)) show(false); });
  trigger.addEventListener('click', () => { pinned = !pinned; show(pinned); });
  hint.addEventListener('dismiss-help', () => show(false));
}

function visibleLeatherHelp() {
  const trigger = document.querySelector('.material-trigger[aria-expanded="true"]');
  return trigger && trigger.closest('.material-help');
}

function placeLeatherNote(hint) {
  const note = hint.querySelector('.material-note');
  const anchor = hint.getBoundingClientRect();
  const frame = {left:0, right:document.documentElement.clientWidth, bottom:window.innerHeight};
  const headerBottom = Math.max(0, document.querySelector('.mast').getBoundingClientRect().bottom);
  const spaceAbove = anchor.top - headerBottom;
  const spaceBelow = frame.bottom - anchor.bottom;
  const left = Math.max(frame.left + 8, Math.min(anchor.right + 12, frame.right - 8) - note.offsetWidth);
  note.style.left = (left - anchor.left) + 'px';
  note.style.setProperty('--tip-x', (anchor.left + anchor.width / 2 - left) + 'px');
  note.classList.toggle('below', spaceAbove < note.offsetHeight + 8 && spaceBelow > spaceAbove);
}

function refreshLeatherNote() {
  const hint = visibleLeatherHelp();
  if (hint) placeLeatherNote(hint);
}
window.addEventListener('resize', refreshLeatherNote);
window.addEventListener('scroll', refreshLeatherNote, {passive:true});

document.addEventListener('pointerdown', event => {
  const help = visibleLeatherHelp();
  if (help && !help.contains(event.target)) help.dispatchEvent(new Event('dismiss-help'));
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const help = visibleLeatherHelp();
  if (help) {
    event.preventDefault();
    event.stopPropagation();
    help.dispatchEvent(new Event('dismiss-help'));
  }
}, true);

const studyViews = {
  form: {file:'xcgcqdu-0.webp', alt:'Чёрная Berta с клапаном и широким ремнём на деревянной скамье', caption:'Силуэт · Berta в чёрной коже', variant:0},
  leather: {file:'berta-verypery-detail.webp', alt:'Фиолетовая Berta крупно. Видны фактура клапана и нашивка.', caption:'Кожа · зернистая поверхность Berta VeryPery', variant:2},
  strap: {file:'berta-white-1.webp', alt:'Белая Berta на поясе у модели', caption:'Ремень · посадка белой Berta на поясе', variant:1}
};
const studyFrame = document.querySelector('.study-frame');
const studyButtons = document.querySelectorAll('button[data-detail]');
for (const button of studyButtons) {
  button.onclick = () => {
    const key = button.dataset.detail;
    studyFrame.dataset.detail = key;
    const view = studyViews[key];
    const picture = studyFrame.querySelector('img');
    picture.src = 'assets/' + view.file;
    studyFrame.style.setProperty('--image', 'url("assets/' + view.file + '")');
    picture.alt = view.alt;
    document.querySelector('#study-caption').textContent = view.caption;
    document.querySelector('.study-link').href = modelDestination('berta', view.variant, 0);
    for (const other of studyButtons) other.setAttribute('aria-pressed', String(other === button));
  };
}

const loupe = document.querySelector('#loupe');
if (loupe) setupLoupe();

function setupLoupe() {
  const viewport = document.querySelector('#loupe-viewport');
  const stage = document.querySelector('#loupe-stage');
  const enlarged = document.querySelector('#loupe-img');
  const scales = loupe.querySelectorAll('[data-scale]');
  let magnification = 1;
  function fitLoupe(focusX = .5, focusY = .5) {
    if (!loupe.open || !enlarged.naturalWidth || !viewport.clientWidth) return;
    const scale = Math.min(viewport.clientWidth / enlarged.naturalWidth, viewport.clientHeight / enlarged.naturalHeight) * magnification;
    enlarged.style.width = Math.round(enlarged.naturalWidth * scale) + 'px';
    enlarged.style.height = Math.round(enlarged.naturalHeight * scale) + 'px';
    const width = Math.max(viewport.clientWidth, enlarged.offsetWidth);
    const height = Math.max(viewport.clientHeight, enlarged.offsetHeight);
    stage.style.width = width + 'px';
    stage.style.height = height + 'px';
    viewport.scrollLeft = width * focusX - viewport.clientWidth / 2;
    viewport.scrollTop = height * focusY - viewport.clientHeight / 2;
    for (const btn of scales) btn.setAttribute('aria-pressed', String(Number(btn.dataset.scale) === magnification));
  }

  function openLoupe() {
    const photo = document.querySelector('#p-photo');
    const title = document.querySelector('#p-name').textContent;
    const colour = document.querySelector('#spec-color').textContent;
    document.querySelector('#loupe-title').textContent = title + ' · ' + colour;
    enlarged.alt = photo.alt;
    magnification = 1;
    loupe.showModal();
    enlarged.src = photo.currentSrc || photo.src;
    if (enlarged.complete) fitLoupe();
    viewport.focus({preventScroll:true});
  }

  document.querySelector('#open-loupe').onclick = openLoupe;
  document.querySelector('#close-loupe').onclick = () => loupe.close();
  loupe.addEventListener('close', () => {
    document.querySelector('#open-loupe').focus({preventScroll:true});
  });
  enlarged.onload = () => fitLoupe();
  new ResizeObserver(() => fitLoupe()).observe(viewport);
  for (const btn of scales) {
    btn.onclick = () => {
      const x = (viewport.scrollLeft + viewport.clientWidth / 2) / Math.max(1, stage.offsetWidth);
      const y = (viewport.scrollTop + viewport.clientHeight / 2) / Math.max(1, stage.offsetHeight);
      magnification = Number(btn.dataset.scale);
      fitLoupe(x, y);
    };
  }
  let drag = null;
  viewport.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || magnification === 1) return;
    drag = {x:event.clientX, y:event.clientY, left:viewport.scrollLeft, top:viewport.scrollTop};
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('dragging');
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag) return;
    viewport.scrollLeft = drag.left - (event.clientX - drag.x);
    viewport.scrollTop = drag.top - (event.clientY - drag.y);
  });
  viewport.addEventListener('lostpointercapture', () => { drag = null; viewport.classList.remove('dragging'); });
  function closeLoupeOnNavigation() {
    if (loupe.open) loupe.close();
  }
  window.addEventListener('popstate', closeLoupeOnNavigation);
  window.addEventListener('hashchange', closeLoupeOnNavigation);
}
