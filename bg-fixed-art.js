(() => {
  const rad = Math.PI / 180;
  const mix = (a, b, t) => a + (b - a) * t;
  const round = n => Number(n.toFixed(2));
  function ramp(from, to, p) {
    const t = Math.max(0, Math.min(1, (p - from) / (to - from)));
    return t * t * (3 - 2 * t);
  }
  function offset(p, axis, distance) {
    return [p[0] + axis[0] * distance, p[1] + axis[1] * distance];
  }
  function point(p) { return round(p[0]) + ' ' + round(p[1]); }
  function direction(from, to) {
    const x = to[0] - from[0], y = to[1] - from[1];
    const length = Math.hypot(x, y);
    return [x / length, y / length];
  }
  function normal(axis) { return [-axis[1], axis[0]]; }

  // Solve the shoulder–elbow–wrist triangle as the hand descends. Neither
  // segment changes length when the model releases the short handle.
  function elbowFor(shoulder, wrist) {
    const upper = 85, lower = 72;
    const axis = direction(shoulder, wrist);
    const distance = Math.hypot(wrist[0] - shoulder[0], wrist[1] - shoulder[1]);
    const projection = (upper * upper - lower * lower + distance * distance) / (2 * distance);
    const side = Math.sqrt(Math.max(0, upper * upper - projection * projection));
    return offset(offset(shoulder, axis, projection), normal(axis), -side);
  }

  window.createBGFixedArt = function createBGFixedArt(svg) {
    const parts = Object.fromEntries([...svg.querySelectorAll('[data-art]')]
      .map(node => [node.dataset.art, node]));
    const set = (name, attr, value) => parts[name].setAttribute(attr, value);
    function draw(progress) {
      const p = Math.min(1, Math.max(0, progress));
      const reach = ramp(0, .24, p);
      const drop = ramp(.15, .95, p);
      const settle = ramp(.70, 1, p);
      const shift = Math.sin(Math.PI * drop);
      set('body', 'transform', 'translate(' + round(4 * drop) + ' 0) rotate(' + round(mix(-1.7, 1.8, drop) - shift * 1.1) + ' 192 306)');
      set('head', 'transform', 'rotate(' + round(-1 + 3.8 * shift - 1.8 * settle) + ' 197 97)');

      // The short handle is part of the actual product drawing. The detachable
      // shoulder strap takes the weight while the bag settles at the hip.
      const bagX = 247 + 8 * drop + 9 * shift;
      const bagY = 117 - 3 * reach + 130 * drop;
      const tilt = mix(-4, 3, drop) + shift * 4;
      const scale = .465;
      const angle = tilt * rad;
      function onBag(x, y) {
        const dx = (x - 164) * scale, dy = (y - 12) * scale;
        return [bagX + dx * Math.cos(angle) - dy * Math.sin(angle), bagY + dx * Math.sin(angle) + dy * Math.cos(angle)];
      }
      set('bag', 'transform', 'translate(' + round(bagX) + ' ' + round(bagY) + ') rotate(' + round(tilt) + ') scale(' + scale + ') translate(-164 -12)');
      const left = onBag(51, 135), right = onBag(246, 110);
      const shoulderX = mix(247, 235, drop), shoulderY = 116;
      const strap = 'M' + point(left) + ' Q' + round(left[0] + 8) + ' ' + round(mix(left[1], shoulderY, .6)) + ' ' + round(shoulderX - 2) + ' ' + round(shoulderY + 2) +
        ' Q' + round(shoulderX + 2) + ' ' + round(shoulderY - 5) + ' ' + round(shoulderX + 7) + ' ' + round(shoulderY + 2) +
        ' Q' + round(right[0] - 8) + ' ' + round(mix(shoulderY, right[1], .58)) + ' ' + point(right);
      set('strap-outer', 'd', strap);
      set('strap-inner', 'd', strap);
      set('long-strap', 'opacity', round(ramp(.19, .40, p)));

      const shoulder = [244, 126];
      const wrist = [232 + 9 * reach - 24 * drop + 3 * shift, 151 - 3 * reach + 127 * drop - 4 * settle];
      const elbow = elbowFor(shoulder, wrist);
      const up = direction(shoulder, elbow), fore = direction(elbow, wrist);
      const nu = normal(up), nf = normal(fore);
      const cap = offset(shoulder, up, -13);
      const wristEdge = offset(wrist, fore, -7);
      const elbowIn = offset(elbow, up, -10);
      const bend = offset(elbow, fore, 9);
      const innerTop = offset(shoulder, nu, 15), outerTop = offset(shoulder, nu, -14);
      const sleeve = 'M' + point(innerTop) + ' Q' + point(offset(elbowIn, nu, 13)) + ' ' + point(offset(elbow, nu, 12)) +
        ' Q' + point(elbow) + ' ' + point(offset(bend, nf, 12)) +
        ' L' + point(offset(wristEdge, nf, 11)) + ' Q' + point(offset(wristEdge, fore, 3)) + ' ' + point(offset(wristEdge, nf, -11)) +
        ' L' + point(offset(elbow, nf, -12)) + ' Q' + point(offset(elbow, up, 15)) + ' ' + point(offset(elbow, nu, -14)) +
        ' Q' + point(offset(offset(shoulder, up, 27), nu, -17)) + ' ' + point(outerTop) +
        ' Q' + point(offset(cap, nu, -11)) + ' ' + point(cap) + ' Q' + point(offset(cap, nu, 12)) + ' ' + point(innerTop) + 'Z';
      set('sleeve', 'd', sleeve);
      set('seam', 'd', 'M' + point(offset(offset(shoulder, up, 10), nu, -10)) + ' Q' + point(offset(offset(shoulder, up, 41), nu, -12)) + ' ' + point(offset(elbowIn, nu, -8)) +
        ' M' + point(offset(offset(wrist, fore, -34), nf, 6)) + ' L' + point(offset(offset(wrist, fore, -15), nf, 6)));
      set('elbow', 'd', 'M' + point(offset(elbowIn, nu, 7)) + ' Q' + point(offset(elbow, nu, 3)) + ' ' + point(offset(bend, nf, -5)));
      const handAngle = Math.atan2(fore[1], fore[0]) / rad - 90 + 5 * settle;
      set('hand', 'transform', 'translate(' + point(wrist) + ') rotate(' + round(handAngle) + ')');
    }
    return draw;
  };
})();
