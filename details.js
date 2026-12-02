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
  form: {label:'Berta · общий план', variant:0},
  leather: {label:'Berta · зерно кожи и клапан', variant:2},
  strap: {label:'Berta · ремень на поясе', variant:1}
};
const studyFrame = document.querySelector('.atelier-plan-frame');
const studyButtons = document.querySelectorAll('button[data-detail]');
for (const button of studyButtons) {
  button.onclick = () => {
    const view = studyViews[button.dataset.detail];
    studyFrame.replaceChildren(window.makeFramePlan(view.label, 1500, 1000));
    document.querySelector('.study-link').href = modelDestination('berta', view.variant, 0);
    for (const other of studyButtons) other.setAttribute('aria-pressed', String(other === button));
  };
}
