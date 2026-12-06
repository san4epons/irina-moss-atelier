(() => {
  'use strict';

  // The axis and range follow the photographed seam in the 320 × 384 portrait.
  const seams = {
    bg: ['M83 158 C93 109 123 71 157 68 C194 63 217 109 228 158', '#dfd1bd', 'x', 83, 228],
    berta: ['M62 243 Q65 247 73 248 L170 267', '#d2bd9f', 'x', 62, 170],
    robbie: ['M231 134 L229 182 Q228 202 211 207 L201 209', '#c4b8a8', 'y', 134, 209],
    maru: ['M105 162 L106 210 Q106 229 123 232 L143 232', '#b7aa96', 'y', 162, 232],
    kelly: ['M90 123 Q122 119 156 116 L208 114', '#e1cbb0', 'x', 90, 208],
    malika: ['M222 151 Q214 162 216 185 L216 259 Q216 276 204 275 L171 267', '#9cafd3', 'y', 151, 276],
    belt: ['M45 191 C92 180 145 179 198 180', '#b9aa96', 'x', 45, 198],
    case: ['M77 106 C112 100 158 115 194 129 Q222 139 228 159', '#c7b9a7', 'x', 77, 228],
    ami: ['M52 204 L207 73 Q217 63 224 66', '#bbad99', 'x', 52, 224]
  };
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const hover = matchMedia('(any-hover: hover) and (any-pointer: fine)');

  function stitch(link) {
    if (!motion.matches || !hover.matches) return;
    const plate = link.querySelector('[data-stitch-cover]');
    const seam = plate && seams[plate.dataset.stitchCover];
    if (!seam || plate.querySelector('.cover-stitch')) return;

    // Keep the thread itself static. Only the band of light behind its mask
    // moves, so an SVG stroke animation never forces a layout on each frame.
    const [path, color, axis, from, to] = seam;
    const horizontal = axis === 'x';
    const extent = horizontal ? 320 : 384;
    const mask = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 384"><path d="' + path +
      '" fill="none" stroke="white" stroke-width="1.25" stroke-linecap="round" pathLength="100" stroke-dasharray="1.7 1.6"/></svg>';
    const maskUrl = 'url("data:image/svg+xml,' + encodeURIComponent(mask) + '")';
    const overlay = document.createElement('span');
    overlay.className = 'cover-stitch';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.style.maskImage = maskUrl;
    overlay.style.webkitMaskImage = maskUrl;

    const light = document.createElement('span');
    const band = (to - from) * .48;
    light.className = 'cover-thread-light';
    light.style[horizontal ? 'left' : 'top'] = (from / extent * 100) + '%';
    light.style[horizontal ? 'width' : 'height'] = (band / extent * 100) + '%';
    light.style.background = 'linear-gradient(to ' + (horizontal ? 'right' : 'bottom') +
      ', transparent, ' + color + ' 38%, ' + color + ' 62%, transparent)';
    overlay.append(light);
    plate.append(overlay);

    const shift = horizontal ? 'translateX' : 'translateY';
    const pass = light.animate([
      {transform: shift + '(-100%)'}, {transform: shift + '(' + (100 * (to - from) / band) + '%)'}
    ], {duration: 900, easing: 'ease-in-out'});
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
