'use strict';

const leatherNote = document.createElement('span');
leatherNote.id = 'leather-explanation';
leatherNote.className = 'material-note';
leatherNote.setAttribute('role', 'tooltip');
leatherNote.hidden = true;
leatherNote.textContent = 'Натуральную кожу получают выделкой шкур животных. Природное переплетение волокон придаёт ей прочность и гибкость. На сгибах и при боковом свете особенно заметна её фактура.';
let leatherTrigger = null;
let leatherPinned = false;

function closeLeatherNote() {
  leatherTrigger?.setAttribute('aria-expanded', 'false');
  leatherNote.hidden = true;
  leatherTrigger = null;
  leatherPinned = false;
}

function positionLeatherNote() {
  if (!leatherTrigger) return;
  const anchor = leatherTrigger.getBoundingClientRect();
  const viewport = window.visualViewport;
  const leftEdge = viewport?.offsetLeft || 0;
  const topEdge = viewport?.offsetTop || 0;
  const rightEdge = leftEdge + (viewport?.width || document.documentElement.clientWidth);
  const bottomEdge = topEdge + (viewport?.height || window.innerHeight);
  const header = document.querySelector('.mast');
  const top = Math.max(topEdge, header?.getBoundingClientRect().bottom || 0);
  const gap = 8;
  if (!leatherTrigger.isConnected || anchor.bottom <= top || anchor.top >= bottomEdge ||
      anchor.right <= leftEdge || anchor.left >= rightEdge || !anchor.width) {
    closeLeatherNote();
    return;
  }

  leatherNote.style.maxWidth = Math.max(0, rightEdge - leftEdge - 2 * gap) + 'px';
  const above = Math.max(0, anchor.top - top - 2 * gap);
  const below = Math.max(0, bottomEdge - anchor.bottom - 2 * gap);
  const placeBelow = leatherNote.scrollHeight + 2 > above && below > above;
  leatherNote.style.maxHeight = (placeBelow ? below : above) + 'px';
  const x = Math.max(leftEdge + gap, Math.min(anchor.right + 12 - leatherNote.offsetWidth, rightEdge - gap - leatherNote.offsetWidth));
  const y = placeBelow ? anchor.bottom + gap : anchor.top - gap - leatherNote.offsetHeight;
  leatherNote.style.left = x + 'px';
  leatherNote.style.top = y + 'px';
}

function showLeatherNote(trigger) {
  if (leatherTrigger !== trigger) closeLeatherNote();
  leatherTrigger = trigger;
  trigger.setAttribute('aria-expanded', 'true');
  leatherNote.hidden = false;
  positionLeatherNote();
}

function leaveLeatherNote(event) {
  if (event.pointerType !== 'mouse' || leatherPinned || leatherTrigger?.matches(':focus-visible')) return;
  if (!leatherNote.contains(event.relatedTarget) && !leatherTrigger?.contains(event.relatedTarget)) closeLeatherNote();
}

function addLeatherHelp(valueCell) {
  if (!leatherNote.isConnected) document.body.append(leatherNote);
  const hint = document.createElement('span');
  hint.className = 'material-help';
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'material-trigger';
  trigger.textContent = '?';
  trigger.setAttribute('aria-label', 'О натуральной коже');
  trigger.setAttribute('aria-controls', leatherNote.id);
  trigger.setAttribute('aria-describedby', leatherNote.id);
  trigger.setAttribute('aria-expanded', 'false');
  hint.append(trigger);
  valueCell.append('\u00a0', hint);
  trigger.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') showLeatherNote(trigger);
  });
  trigger.addEventListener('pointerleave', leaveLeatherNote);
  trigger.addEventListener('focus', () => {
    if (trigger.matches(':focus-visible')) showLeatherNote(trigger);
  });
  trigger.addEventListener('blur', () => {
    if (leatherTrigger === trigger) closeLeatherNote();
  });
  trigger.addEventListener('click', () => {
    if (leatherTrigger === trigger && leatherPinned) closeLeatherNote();
    else {
      showLeatherNote(trigger);
      leatherPinned = true;
    }
  });
}

leatherNote.addEventListener('pointerleave', leaveLeatherNote);
window.addEventListener('resize', positionLeatherNote);
window.addEventListener('scroll', positionLeatherNote, {passive: true});
window.visualViewport?.addEventListener('resize', positionLeatherNote);
window.visualViewport?.addEventListener('scroll', positionLeatherNote, {passive: true});
document.addEventListener('pointerdown', event => {
  if (leatherTrigger && !leatherTrigger.contains(event.target) && !leatherNote.contains(event.target)) closeLeatherNote();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && leatherTrigger) {
    event.preventDefault();
    event.stopPropagation();
    closeLeatherNote();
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
