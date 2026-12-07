'use strict';

window.makeFramePlan = function makeFramePlan(label, width, height, className = '') {
  const frame = document.createElement('span');
  frame.className = ['frame-plan', className].filter(Boolean).join(' ');
  frame.style.setProperty('--frame-ratio', width + ' / ' + height);
  frame.setAttribute('role', 'img');
  frame.setAttribute('aria-label', label);
  const caption = document.createElement('span');
  caption.className = 'frame-plan-label';
  caption.textContent = label;
  frame.append(caption);
  return frame;
};
