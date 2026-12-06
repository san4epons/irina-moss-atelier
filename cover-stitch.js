(() => {
  'use strict';

  // Each line follows a continuous section of the matching drawing in assets/covers.
  const seams = {
    maru: ['translate(52 73) scale(1.09)', 'M182 135q11 6 13 19l11 76q1 8 6 10', '#c4b8a5'],
    bg: ['translate(25 124) scale(1.43)', 'M48 132Q60 134 70 148C103 187 169 161 236 103', '#a28f78'],
    kelly: ['translate(7 80) scale(1.23)', 'M103 182q12 91 47 128 21 24 49 25', '#f2dfc5'],
    robbie: ['translate(-44 28) scale(1.82)', 'M88 190q1 14 13 16l118-6', '#bab9ac'],
    berta: [
      'translate(-18 143) scale(.86) matrix(1.061 .197 0 1.23 253.801 213.115)',
      'M-79-65q-2 42 1 69 2 15 16 18l97 2q20 0 33-6 12-6 12-24l1-57',
      '#cdbfb1'
    ],
    malika: ['translate(-22 100) scale(1.31)', 'M86 147q0 30 18 35l155 39q13 4 17-7', '#b6bdc9'],
    belt: ['translate(32 123) scale(1.08)', 'M75 171q41-12 112-18', '#c3b9a5'],
    case: ['translate(31 91) scale(1.08)', 'M238 309q-7-49-2-111 2-40 12-49', '#c5b7a7'],
    ami: ['translate(60 130) scale(.96)', 'M61 194q-1 9 8 20l85 87', '#c2b5a2']
  };
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const hover = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const ns = 'http://www.w3.org/2000/svg';

  function stitch(link) {
    if (!motion.matches || !hover.matches) return;
    const plate = link.querySelector('[data-stitch-cover]');
    const seam = plate && seams[plate.dataset.stitchCover];
    if (!seam || plate.querySelector('.cover-stitch')) return;

    const overlay = document.createElementNS(ns, 'svg');
    overlay.setAttribute('class', 'cover-stitch');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.setAttribute('focusable', 'false');
    overlay.setAttribute('viewBox', '0 0 500 600');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('transform', seam[0]);
    path.setAttribute('d', seam[1]);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', seam[2]);
    path.setAttribute('stroke-width', '1.15');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('pathLength', '100');
    path.setAttribute('stroke-dasharray', '1.2 1.3 1.2 1.3 1.2 108');
    path.setAttribute('opacity', '0');
    overlay.append(path);
    plate.append(overlay);

    // Let the current pass finish, even if the pointer briefly leaves and returns.
    const threadOpacity = plate.dataset.stitchCover === 'bg' ? .64 : .55;
    const pass = path.animate([
      {strokeDashoffset: '7px', opacity: 0},
      {strokeDashoffset: '-7px', opacity: threadOpacity, offset: .16},
      {strokeDashoffset: '-87px', opacity: threadOpacity, offset: .84},
      {strokeDashoffset: '-100px', opacity: 0}
    ], {duration: 1050, easing: 'ease-in-out'});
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
