'use strict';

(() => {
  const svg = document.querySelector('.turntable-object');
  if (!svg) return;

  const planes = [...svg.querySelectorAll('[data-turn-plane]')];
  const straps = [...svg.querySelectorAll('[data-turn-strap]')];
  const shadow = svg.querySelector('[data-turn-shadow]');
  const unit = Math.PI / 180;
  const scale = 1.28;
  let previous = -1;

  // Local coordinates on the front, back, lid and two gussets stay attached
  // to the leather as the camera moves. Positive z points towards the lens.
  const surfaces = {
    rear:  [[0, 0, -40], [1, 0, 0], [0, 1, 0]],
    top:   [[0, -69, -40], [1, 0, 0], [0, 0, 1]],
    front: [[0, 0, 32], [1, 0, 0], [0, 1, 0]],
    flap:  [[0, 0, 38], [1, 0, 0], [0, 1, 0]],
    roll:  [[0, -73, -25], [1, 0, 0], [0, 0, 1]],
    right: [[112, 0, 32], [0, 0, -1], [0, 1, 0]],
    left:  [[-112, 0, 32], [0, 0, -1], [0, 1, 0]],
    hardware: [[0, 0, -19], [1, 0, 0], [0, 1, 0]],
    pull: [[0, 0, 29], [1, 0, 0], [0, 1, 0]]
  };
  const rounded = value => Math.round(value * 1000) / 1000;

  // The belt bends backwards around the bag; its two broad faces and the
  // narrow turned ends follow the same camera as the case, rather than a zoom.
  const outer = [
    ['M',110,-70,-23], ['C',145,-73,-28,185,-76,-38,216,-71,-58],
    ['Q',223,-69,-62,224,-64,-63], ['L',224,-44,-63],
    ['Q',224,-40,-63,217,-40,-58], ['C',181,-43,-37,145,-43,-28,110,-40,-23], ['Z']
  ];
  const returnEnd = [
    ['M',215,-71,-58], ['Q',224,-70,-64,224,-65,-63], ['L',224,-43,-63],
    ['Q',223,-39,-62,216,-40,-58], ['Q',223,-42,-62,223,-46,-62],
    ['L',223,-64,-62], ['Q',223,-69,-62,215,-71,-58], ['Z']
  ];
  const upperSeam = [['M',110,-67.5,-23],['C',151,-71,-30,185,-72.5,-39,216,-68.5,-58]];
  const lowerSeam = [['M',110,-42.5,-23],['C',150,-46,-29,181,-45.5,-37,216,-42.5,-58]];
  const strapParts = {outer, returnEnd, upperSeam, lowerSeam};

  window.paintBertaAngle = progress => {
    const p = Math.max(0, Math.min(1, progress));
    if (!Number.isFinite(p) || Math.abs(previous - p) < .0005) return;
    previous = p;
    const yaw = (34 - 47 * p) * unit;
    const pitch = (16 - 6 * p) * unit;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const center = 281 + 33 * p;

    function project(x, y, z) {
      return [scale * (x * c - z * s), scale * (y * cp + (x * s + z * c) * sp)];
    }

    for (const plane of planes) {
      const name = plane.dataset.turnPlane;
      const [origin, horizontal, vertical] = surfaces[name];
      const [ox, oy] = project(...origin);
      const [a, b] = project(...horizontal);
      const [c, d] = project(...vertical);
      plane.setAttribute('transform', 'matrix(' + [a,b,c,d,center+ox,202+oy].map(rounded).join(' ') + ')');
      if (name === 'right' || name === 'left') {
        plane.setAttribute('visibility', (name === 'right' ? yaw >= 0 : yaw < 0) ? 'visible' : 'hidden');
      }
    }
    for (const strap of straps) {
      const side = Number(strap.dataset.side);
      const path = strapParts[strap.dataset.turnStrap].map(([command, ...coords]) => {
        const points = [];
        for (let i = 0; i < coords.length; i += 3) {
          const xLocal = coords[i];
          const spread = Math.max(0, (xLocal - 110) / 114);
          const sideBias = side < 0 ? spread : 0;
          const [x,y] = project(side * (xLocal + 8 * sideBias), coords[i+1], coords[i+2] + 21 * sideBias);
          points.push(rounded(center + x), rounded(202 + y));
        }
        return command + points.join(' ');
      }).join('');
      strap.setAttribute('d', path);
    }
    const [footX, footY] = project(0, 94, 28);
    const slope = Math.atan2(s * sp, c) / unit;
    shadow.setAttribute('transform', 'translate(' + rounded(center + footX) + ' ' +
      rounded(205 + footY) + ') rotate(' + rounded(slope) + ')');
  };
  window.paintBertaAngle(0);
})();
