'use strict';

window.makeFramePlan = function makeFramePlan(label, width, height, className = '') {
  function gcd(a, b) {
    return b === 0 ? a : gcd(b, a % b);
  }

  const divisor = gcd(width, height);
  const ratio = (width / divisor) + ':' + (height / divisor);
  const dimensions = ratio + ' · ' + width + ' × ' + height + ' px';
  const frame = document.createElement('span');
  frame.className = ['frame-plan', className].filter(Boolean).join(' ');
  frame.style.setProperty('--frame-ratio', width + ' / ' + height);
  frame.setAttribute('role', 'img');
  frame.setAttribute('aria-label', label + '. ' + dimensions);
  const caption = document.createElement('span');
  caption.className = 'frame-plan-label';
  caption.textContent = label;
  const size = document.createElement('small');
  size.textContent = dimensions;
  frame.append(caption, size);
  return frame;
};
