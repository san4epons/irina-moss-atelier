(() => {
  'use strict';

  // Coordinates use the uncropped 5:6 portrait of each photographed piece.
  const seams = {
    bg: ['M83 158 C93 109 123 71 157 68 C194 63 217 109 228 158', '#dfd1bd'],
    berta: ['M62 243 Q65 247 73 248 L170 267', '#d2bd9f'],
    robbie: ['M231 134 L229 182 Q228 202 211 207 L201 209', '#c4b8a8'],
    maru: ['M105 162 L106 210 Q106 229 123 232 L143 232', '#b7aa96'],
    kelly: ['M90 123 Q122 119 156 116 L208 114', '#e1cbb0'],
    malika: ['M222 151 Q214 162 216 185 L216 259 Q216 276 204 275 L171 267', '#9cafd3'],
    belt: ['M45 191 C92 180 145 179 198 180', '#b9aa96'],
    case: ['M77 106 C112 100 158 115 194 129 Q222 139 228 159', '#c7b9a7'],
    ami: ['M52 204 L207 73 Q217 63 224 66', '#bbad99']
  };
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const hover = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const ns = 'http://www.w3.org/2000/svg';
  let maskId = 0;

  function stitch(link) {
    if (!motion.matches || !hover.matches) return;
    const plate = link.querySelector('[data-stitch-cover]');
    const seam = plate && seams[plate.dataset.stitchCover];
    if (!seam || plate.querySelector('.cover-stitch')) return;

    const overlay = document.createElementNS(ns, 'svg');
    overlay.setAttribute('class', 'cover-stitch');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.setAttribute('focusable', 'false');
    overlay.setAttribute('viewBox', '0 0 320 384');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', seam[0]);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('pathLength', '100');

    // The light travels along the seam, while every individual stitch stays sewn in place.
    const mask = document.createElementNS(ns, 'mask');
    mask.id = 'cover-seam-pass-' + (++maskId);
    mask.setAttribute('maskUnits', 'userSpaceOnUse');
    mask.setAttribute('x', '0');
    mask.setAttribute('y', '0');
    mask.setAttribute('width', '320');
    mask.setAttribute('height', '384');
    const sweep = path.cloneNode();
    sweep.setAttribute('stroke', 'white');
    sweep.setAttribute('stroke-width', '3.2');
    sweep.setAttribute('stroke-dasharray', '29 135');
    sweep.setAttribute('stroke-dashoffset', '32');
    mask.append(sweep);

    const thread = document.createElementNS(ns, 'g');
    thread.setAttribute('mask', 'url(#' + mask.id + ')');
    path.setAttribute('stroke', seam[1]);
    path.setAttribute('stroke-width', '1.25');
    path.setAttribute('stroke-dasharray', '1.7 1.6');
    thread.append(path);
    overlay.append(mask, thread);
    plate.append(overlay);

    // Let the current pass finish, even if the pointer briefly leaves and returns.
    const threadOpacity = plate.dataset.stitchCover === 'bg' ? .89 : .84;
    const pass = sweep.animate([
      {strokeDashoffset: '32px', opacity: 0},
      {strokeDashoffset: '9px', opacity: threadOpacity, offset: .16},
      {strokeDashoffset: '-78px', opacity: threadOpacity, offset: .84},
      {strokeDashoffset: '-100px', opacity: 0}
    ], {duration: 1120, easing: 'ease-in-out'});
    pass.finished.then(() => overlay.remove(), () => overlay.remove());
  }

  document.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    const link = event.target.closest('a');
    if (link && !link.contains(event.relatedTarget)) stitch(link);
  });
  document.addEventListener('focusin', event => {
    const link = event.target.closest('a:focus-visible');
    if (link) stitch(link);
  });
})();
