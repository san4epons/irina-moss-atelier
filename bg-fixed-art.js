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

  // Front panels wrap around a shallow torso. Points at the centre project
  // farther across the silhouette than those on the side seams. The twist
  // diminishes towards the hem so the model keeps her weight on the same foot.
  function jacketTurn(x, y) {
    const twist = 1 - .76 * ramp(164, 318, y);
    const angle = 44 * rad * twist;
    const radius = Math.max(0, 1 - ((x - 195) / 65) ** 2);
    const depth = 26 * Math.sqrt(radius);
    return [195 + (x - 195) * Math.cos(angle) - depth * Math.sin(angle),
            y - (x - 195) * .075 * twist];
  }

  function headTurn(x, y) {
    // The ear keeps its depth while the brow, nose and near cheek turn away.
    const facialDepth = 4 * Math.exp(-(((x - 177) / 24) ** 2));
    return [196 + (x - 196) * .88 - facialDepth - 5, y + (x - 195) * .047];
  }

  function morphProjection(group, project) {
    const paths = [...group.querySelectorAll('path')].map(path => {
      const base = path.getAttribute('d');
      // These garment and facial outlines use absolute, paired x/y points.
      const segments = base.match(/[MLCQHZ]|-?[\d.]+/g);
      const points = [];
      for (let i = 0; i < segments.length; i++) {
        if (/[A-Z]/.test(segments[i])) continue;
        const x = Number(segments[i]), y = Number(segments[i + 1]);
        const end = project(x, y);
        points.push({i, x, y, dx:end[0] - x, dy:end[1] - y});
        i++;
      }
      return {path, base, segments, points};
    });
    const details = [...group.querySelectorAll('circle')].map(node => {
      const x = Number(node.getAttribute('cx')), y = Number(node.getAttribute('cy'));
      return {node, x, y, end:project(x, y)};
    });
    let last = -1;
    return amount => {
      if (last === amount) return;
      last = amount;
      for (const {path, base, segments, points} of paths) {
        if (!amount) {path.setAttribute('d', base); continue;}
        for (const {i, x, y, dx, dy} of points) {
          segments[i] = round(x + dx * amount);
          segments[i + 1] = round(y + dy * amount);
        }
        path.setAttribute('d', segments.join(' '));
      }
      for (const {node, x, y, end} of details) {
        node.setAttribute('cx', round(mix(x, end[0], amount)));
        node.setAttribute('cy', round(mix(y, end[1], amount)));
      }
    };
  }

  window.createBGFixedArt = function createBGFixedArt(svg) {
    const parts = Object.fromEntries([...svg.querySelectorAll('[data-art]')]
      .map(node => [node.dataset.art, node]));
    const set = (name, attr, value) => parts[name].setAttribute(attr, value);
    const turnJacket = morphProjection(parts.jacket, jacketTurn);
    const turnFace = morphProjection(parts.head, headTurn);

    function draw(progress) {
      const p = Math.min(1, Math.max(0, progress));
      const turnIn = ramp(.035, .425, p);
      const returnTurn = ramp(.555, .96, p);
      const turn = turnIn * (1 - .60 * returnTurn);
      const drop = ramp(.55, .97, p);
      const settle = ramp(.78, 1, p);
      const shift = Math.sin(Math.PI * drop);
      set('body', 'transform', 'translate(' + round(4 * drop + 2 * turn) + ' 0) rotate(' + round(mix(-1.7, 1.8, drop) - shift * 1.1 + turn * .9) + ' 192 306)');
      set('back-arm', 'transform', 'translate(' + round(18 * turn) + ' ' + round(-2.5 * turn) + ') rotate(' + round(-3 * turn) + ' 145 121)');
      set('head', 'transform', 'rotate(' + round(-1 - 4.5 * turn + 1.8 * shift - 1.8 * settle) + ' 197 97)');
      turnJacket(turn);
      turnFace(turn);

      // Project the same 29 cm baguette face, then expose its 5 cm gusset.
      // The short handle is rigidly attached throughout the turn and descent.
      const bagX = 247 - 5 * turn + 8 * drop + 9 * shift;
      const bagY = 117 - 1.5 * turn + 127 * drop;
      const tilt = mix(-4, 3, drop) + shift * 4 - 1.8 * turn;
      const scale = .465;
      const angle = tilt * rad, yaw = 54 * rad * turn;
      const faceWidth = Math.cos(yaw);
      const slope = .038 * turn;
      function onBag(x, y) {
        const dx = (x - 164) * faceWidth * scale;
        const dy = (y - 12 - (x - 164) * slope) * scale;
        return [bagX + dx * Math.cos(angle) - dy * Math.sin(angle), bagY + dx * Math.sin(angle) + dy * Math.cos(angle)];
      }
      set('bag', 'transform', 'translate(' + round(bagX) + ' ' + round(bagY) + ') rotate(' + round(tilt) + ') scale(' + scale + ') matrix(' + faceWidth.toFixed(5) + ' ' + (-slope).toFixed(5) + ' 0 1 0 0) translate(-164 -12)');
      const depth = 230 * (5 / 29) * Math.tan(yaw);
      const rim = 245 + depth * .21, side = 268 + depth;
      const gusset = 'M241 101 Q' + round(rim) + ' 96 ' + round(rim + 5) + ' 108' +
        ' C' + round(rim + 12) + ' 133 ' + round(side - 2) + ' 165 ' + round(side) + ' 183' +
        ' Q' + round(side + 3) + ' 196 ' + round(side - 9) + ' 200 L257 208' +
        ' Q272 204 268 189 C262 163 251 128 245 105 Q244 101 241 101Z';
      set('gusset', 'd', gusset);
      set('gusset', 'opacity', round(ramp(.02, .44, turn)));
      const left = onBag(51, 135), right = onBag(246, 110);
      const shoulderX = mix(247, 235, drop) - 7 * turn, shoulderY = 116 - 3 * turn;
      const strap = 'M' + point(left) + ' Q' + round(left[0] + 8) + ' ' + round(mix(left[1], shoulderY, .6)) + ' ' + round(shoulderX - 2) + ' ' + round(shoulderY + 2) +
        ' Q' + round(shoulderX + 2) + ' ' + round(shoulderY - 5) + ' ' + round(shoulderX + 7) + ' ' + round(shoulderY + 2) +
        ' Q' + round(right[0] - 8) + ' ' + round(mix(shoulderY, right[1], .58)) + ' ' + point(right);
      set('strap-outer', 'd', strap);
      set('strap-inner', 'd', strap);
      set('long-strap', 'opacity', round(ramp(.56, .72, p)));

      const shoulder = [244 - 11 * turn, 126 - 3.5 * turn];
      const wrist = [232 - 35 * turn - 15 * drop + 3 * shift, 151 - 3 * turn + 127 * drop - 4 * settle];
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
