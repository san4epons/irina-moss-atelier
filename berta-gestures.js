'use strict';

(() => {
  function createWaistGesture(svg) {
    const torso = svg.querySelector('[data-waist-torso]');
    const purse = svg.querySelector('[data-waist-purse]');
    const buckle = svg.querySelector('[data-waist-buckle]');
    const sideArms = [...svg.querySelectorAll('[data-waist-arm]')].map(group => ({
      side: Number(group.dataset.waistArm),
      sleeve: group.querySelector('[data-sleeve]'),
      crease: group.querySelector('[data-crease]'),
      cuff: group.querySelector('[data-cuff]'),
      hand: group.querySelector('[data-hand]')
    }));
    function smooth(t, start, end) {
      const n = Math.min(1, Math.max(0, (t - start) / (end - start)));
      return n * n * (3 - 2 * n);
    }
    function point(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
    function along(a, direction, length) {return [a[0] + direction[0] * length, a[1] + direction[1] * length];}
    function direction(a, b) {
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    }
    function xy(a) { return a[0].toFixed(2) + ' ' + a[1].toFixed(2); }

    function drawArm(arm, release, pinch, lean) {
      const {side} = arm;
      const left = side < 0;
      const shoulder = [left ? 131 : 248, (left ? 26 : 25) - lean];
      const wrist = point(left ? [137, 100] : [238, 101], left ? [111, 158] : [267, 155], release);
      // The wrist clears the hip before descending. Solve the elbow so neither
      // sleeve changes length as the hands pass from the waist to the sides.
      wrist[0] += side * Math.sin(Math.PI * release) * (left ? 14 : 17);
      wrist[0] += pinch * (left ? 2 : 5);
      wrist[1] -= pinch * (left ? .8 : 3.2);
      const upper = 65, lower = 72;
      const axis = direction(shoulder, wrist);
      const distance = Math.min(upper + lower, Math.hypot(wrist[0] - shoulder[0], wrist[1] - shoulder[1]));
      const projection = (upper * upper - lower * lower + distance * distance) / (2 * distance);
      const offset = Math.sqrt(Math.max(0, upper * upper - projection * projection));
      const elbow = [shoulder[0] + axis[0] * projection + side * axis[1] * offset,
                     shoulder[1] + axis[1] * projection - side * axis[0] * offset];
      const up = direction(shoulder, elbow), fore = direction(elbow, wrist);
      const outer = v => [side * v[1], -side * v[0]];
      const upperNormal = outer(up), lowerNormal = outer(fore);
      const bend = direction([0, 0], [upperNormal[0] + lowerNormal[0], upperNormal[1] + lowerNormal[1]]);
      const cap = along(shoulder, up, -8);
      const sOut = along(shoulder, upperNormal, 13), sIn = along(shoulder, upperNormal, -13);
      const eOut = along(elbow, bend, 11), eIn = along(elbow, bend, -8);
      const wOut = along(wrist, lowerNormal, 8), wIn = along(wrist, lowerNormal, -8);
      const foreOut = along(point(elbow, wrist, .34), lowerNormal, 11);
      const foreIn = along(point(elbow, wrist, .44), lowerNormal, -9);
      arm.sleeve.setAttribute('d',
        'M' + xy(sOut) + ' Q' + xy(along(point(shoulder, elbow, .28), upperNormal, 16)) + ' ' + xy(along(point(shoulder, elbow, .77), upperNormal, 12)) +
        ' Q' + xy(eOut) + ' ' + xy(foreOut) + ' L' + xy(wOut) + ' Q' + xy(along(wrist, fore, 1.5)) + ' ' + xy(wIn) +
        ' L' + xy(foreIn) + ' Q' + xy(eIn) + ' ' + xy(along(point(shoulder, elbow, .78), upperNormal, -10)) +
        ' L' + xy(sIn) + ' Q' + xy(along(cap, upperNormal, -9)) + ' ' + xy(cap) + ' Q' + xy(along(cap, upperNormal, 10)) + ' ' + xy(sOut) + 'Z');
      const cuffMid = along(wrist, fore, -4);
      arm.cuff.setAttribute('d', 'M' + xy(along(cuffMid, lowerNormal, -7.7)) + ' Q' + xy(along(cuffMid, fore, 1.2)) + ' ' + xy(along(cuffMid, lowerNormal, 7.8)));
      const fold = along(elbow, bend, -5);
      arm.crease.setAttribute('d','M' + xy(along(fold, up, -13)) + ' Q' + xy(fold) + ' ' + xy(along(fold, fore, 11)) +
        ' M' + xy(along(fold, up, -3)) + ' Q' + xy(along(fold, bend, -1)) + ' ' + xy(along(along(fold, fore, 8), bend, -3)));
      const turn = side * (44 * (1 - release) - 6 * release + 5.5 * pinch);
      arm.hand.setAttribute('transform', 'translate(' + xy(wrist) + ') rotate(' + turn.toFixed(2) + ') scale(' + (-side) + ' 1)');
    }

    return function draw(progress) {
      const pinch = smooth(progress, .05, .26) * (1 - smooth(progress, .28, .52));
      const lean = pinch * .9 + .55 * Math.sin(Math.PI * smooth(progress, .25, .92));
      torso.setAttribute('transform','translate(0 ' + (-lean).toFixed(2) + ')');
      const settle = Math.sin(Math.PI * smooth(progress, .38, .78));
      purse.setAttribute('transform', 'translate(' + (129 + 2.4 * pinch - .75 * settle).toFixed(2) + ' ' + (110 - 1.7 * pinch + .65 * settle).toFixed(2) + ') rotate(' + (2.5 - 1.9 * pinch + .8 * settle).toFixed(2) + ' 24 6) scale(1.43)');
      buckle.setAttribute('transform', 'translate(' + (pinch * 1.8).toFixed(2) + ' ' + (-pinch * .55).toFixed(2) + ')');
      for (const arm of sideArms) {
        const t = arm.side < 0 ? smooth(progress, .33, .85) : smooth(progress, .40, .95);
        drawArm(arm,t,pinch,lean);
      }
    };
  }

  function createShoulderGesture(svg) {
    const part = {};
    for (const node of svg.querySelectorAll('[data-shoulder-part]')) {
      part[node.getAttribute('data-shoulder-part')] = node;
    }
    // Wrist/grip, elbow and the top-left attachment of the case are choreographed
    // separately. After landing, the leather stays on the shoulder as the hand lets go.
    const reach = [
      [0,107,197,177,212], [.12,99,175,164,203], [.26,95,122,143,181],
      [.39,105,73,137,139], [.52,146,50,151,108], [.61,181,57,188,112],
      [.68,200,94,222,140], [.76,190,139,221,183], [.80,189,143,220,190],
      [.85,172,174,217,204], [.90,166,208,214,214], [.95,177,250,209,211], [1,205,272,205,208]
    ];
    const caseArc = [
      [0,68,263,11], [.12,64,244,10], [.26,64,207,5], [.39,77,184,-5],
      [.52,98,173,-14], [.62,110,179,-24], [.70,105,194,-25],
      [.77,91,209,-21], [.84,87,217,-13], [.92,91,214,-17], [1,90,215,-16]
    ];
    const guide = [
      [0,88,274,81,213], [.24,85,245,73,208], [.48,103,214,78,196],
      [.65,116,215,81,203], [.80,105,244,77,209], [1,95,274,86,215]
    ];
    const n = value => Math.round(value * 100) / 100;
    const xy = (x,y) => n(x)+' '+n(y);
    const cubic = x => x*x*(3-2*x);
    function portion(p,a,b) { return cubic(Math.max(0, Math.min(1, (p-a)/(b-a)))); }
    // Shape-preserving Hermite interpolation avoids a pause at every drawn pose.
    function tangent(table, i, col) {
      if (i===0 || i===table.length-1) return 0;
      const before=(table[i][col]-table[i-1][col])/(table[i][0]-table[i-1][0]);
      const after=(table[i+1][col]-table[i][col])/(table[i+1][0]-table[i][0]);
      return before*after>0 ? 2*before*after/(before+after) : 0;
    }
    function at(table,p) {
      let i=0;
      while (i<table.length-2 && p>table[i+1][0]) i++;
      const a=table[i], b=table[i+1], dt=b[0]-a[0], k=(p-a[0])/dt, h=k*(1-k);
      return a.slice(1).map((v,j)=>v+(b[j+1]-v)*cubic(k)
        +dt*h*((1-k)*tangent(table,i,j+1)-k*tangent(table,i+1,j+1)));
    }
    function limb(side, sx,sy,ex,ey,hx,hy,open) {
      const upper=Math.hypot(ex-sx,ey-sy), lower=Math.hypot(hx-ex,hy-ey);
      const ux=(ex-sx)/upper, uy=(ey-sy)/upper, fx=(hx-ex)/lower, fy=(hy-ey)/lower;
      const wx=hx-12*fx, wy=hy-12*fy;
      const normalLength=Math.hypot(ux+fx,uy+fy);
      const qx=-(uy+fy)/normalLength, qy=(ux+fx)/normalLength;
      const edge=(x,y,nx,ny,w)=>xy(x+nx*w,y+ny*w);
      const contour = 'M'+edge(sx,sy,-uy,ux,13.2)+' Q'+edge(ex,ey,qx,qy,10.8)+' '+edge(ex+2*fx,ey+2*fy,qx,qy,10.1)
        +' L'+edge(wx,wy,-fy,fx,6.6)+' Q'+xy(wx+fx,wy+fy)+' '+edge(wx,wy,-fy,fx,-6.6)
        +' L'+edge(ex+2*fx,ey+2*fy,qx,qy,-9)+' Q'+edge(ex,ey,qx,qy,-10.5)+' '+edge(sx,sy,-uy,ux,-13.2)
        +' Q'+xy(sx-20*ux,sy-20*uy)+' '+edge(sx,sy,-uy,ux,13.2)+'Z';
      part[side+'-sleeve'].setAttribute('d',contour);
      part[side+'-seam'].setAttribute('d','M'+edge(ex-7*ux,ey-7*uy,qx,qy,-6.5)
        +'q'+xy(5*ux+4*qx,5*uy+4*qy)+' '+xy(9*qx+3*fx,9*qy+3*fy)
        +'M'+edge(wx-4*fx,wy-4*fy,-fy,fx,-5.7)+'l'+xy(-11*fy,11*fx));
      part[side+'-hand'].setAttribute('transform','translate('+xy(hx,hy)+') rotate('+n(Math.atan2(fy,fx)*180/Math.PI)+')');
      part[side+'-fingers'].setAttribute('d','M-14-4q5 1 7-1l4-1q2-1 3 1l'+xy(1.7+3.4*open,1.3+1.5*open)
        +'q2 1 1 2l'+xy(-2.2+1.1*open,1.5)+'q1 1-1 2l-3 1q-2 2-6 1l-5-2Z');
    }
    return p => {
      const [hx,hy,ex,ey]=at(reach,p), [bx,by,rotation]=at(caseArc,p);
      const [gx,gy,gex,gey]=at(guide,p);
      const theta=rotation*Math.PI/180, ca=Math.cos(theta), sa=Math.sin(theta), size=1.38;
      const anchor=(x,y)=>[bx+size*(x*ca-y*sa),by+size*(x*sa+y*ca)];
      const [rightX,rightY]=anchor(41,4), [leftX,leftY]=anchor(0,6);
      const onShoulder=portion(p,.73,.80);
      const topX=hx+(190-hx)*onShoulder, topY=hy+(139-hy)*onShoulder;
      const drape=portion(p,.49,.79);
      const front='M'+xy(topX,topY)+'C'+xy(topX-5*drape+1,topY+13)+' '
        +xy(rightX+8+5*(1-drape),rightY-24)+' '+xy(rightX,rightY);
      const rear='M'+xy(topX,topY)+'C'+xy(topX-13+26*drape,topY-2)+' '
        +xy(leftX-11-18*drape,leftY-65+20*drape)+' '+xy(leftX,leftY);
      part['front-strap'].setAttribute('d',front);
      part['rear-strap'].setAttribute('d',rear);
      part.case.setAttribute('transform','translate('+xy(bx,by)+') rotate('+n(rotation)+') scale('+size+')');
      limb('lift',183,148,ex,ey,hx,hy,portion(p,.79,.92));
      limb('guide',117,147,gex,gey,gx,gy,1);
      const duck=portion(p,.19,.49)*(1-portion(p,.52,.78));
      part.head.setAttribute('transform','rotate('+n(-9*duck)+' 150 136) translate(0 '+n(3.2*duck)+')');
    };
  }

  function createWalkGesture(svg) {
    const part = name => svg.querySelector('[data-walk="' + name + '"]');
    const body = part('body');
    const bag = part('bag');
    const backArm = part('back-arm');
    const frontArm = part('front-arm');
    const shadow = part('shadow');
    const legs = ['far', 'near'].map(side => ({
      trousers: part(side + '-leg'),
      seam: part(side + '-seam'),
      shoe: part(side + '-shoe')
    }));

    function drawLeg(leg, hx, hy, ax, ay, rotation) {
      // The ankle follows a planted footprint while the hips advance. Only the
      // swinging foot lifts; its knee folds forward during the passing pose.
      const dx = ax - hx;
      const dy = ay - hy;
      const distance = Math.hypot(dx, dy);
      const bend = .66 * Math.sqrt(Math.max(0, 94 ** 2 - (distance / 2) ** 2));
      const kx = (hx + ax) / 2 + bend * dy / distance;
      const ky = (hy + ay) / 2 - bend * dx / distance;
      leg.trousers.setAttribute('d',
        `M${hx-13} ${hy-10} Q${hx} ${hy-16} ${hx+14} ${hy-9}
         Q${hx+18} ${hy+22} ${kx+9} ${ky-9}
         Q${kx+11} ${ky+2} ${kx+9} ${ky+12}
         L${ax+7} ${ay+1} Q${ax} ${ay+4} ${ax-9} ${ay}
         L${kx-9} ${ky+9} Q${kx-12} ${ky+2} ${kx-11} ${ky-7} Z`);
      leg.seam.setAttribute('d',
        `M${hx+6} ${hy+17} Q${kx+6} ${ky-7} ${kx+2} ${ky+3} L${ax+2} ${ay-8}`);
      leg.shoe.setAttribute('transform', `translate(${ax} ${ay}) rotate(${rotation})`);
    }

    return function draw(p) {
      const t = p * p * (3 - 2 * p);
      const shift = -32 + 116 * t;
      const cycle = Math.PI * 2 * t;
      const rise = -4 * Math.sin(cycle) ** 2;
      const swing = Math.cos(cycle);
      const first = Math.min(1, t / .53);
      const second = Math.max(0, (t - .47) / .53);
      const step = q => q * q * (3 - 2 * q);
      const lift = q => 26 * Math.sin(Math.PI * q) ** 1.35;
      drawLeg(legs[0], 102 + shift, 211 + rise, 94 + 119 * step(second),
        390 - lift(second), 13 * Math.sin(second * Math.PI * 2));
      drawLeg(legs[1], 91 + shift, 210 + rise, 31 + 126 * step(first),
        390 - lift(first), 13 * Math.sin(first * Math.PI * 2));
      body.setAttribute('transform', `translate(${shift} ${rise}) rotate(${-1.6*swing} 96 209)`);
      frontArm.setAttribute('transform', `rotate(${-12*swing} 60 88)`);
      backArm.setAttribute('transform', `rotate(${14*swing} 126 86)`);
      bag.setAttribute('transform', `rotate(${-2.7*Math.sin(cycle-.35)} 121 77)`);
      shadow.setAttribute('transform', `translate(${shift*.96} 0)`);
    };
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scenes = [];

  function register(selector, duration, createPose) {
    const block = document.querySelector(selector);
    if (!block) return;
    const svg = block.querySelector(':scope > svg');
    const replay = block.querySelector('[data-replay]');
    if (!svg || !replay) return;
    const scene = {svg, replay, duration, draw: createPose(svg), elapsed: 0, visible: false};
    scenes.push(scene);
    replay.addEventListener('click', () => {
      if (reducedMotion.matches) return;
      scene.elapsed = 0;
      paint(scene, 0);
      // The caption can be off to the side of a tall portrait at high zoom.
      // Bring the action into view only when the illustration cannot be seen.
      if (!scene.visible) svg.scrollIntoView({block: 'center', behavior: 'instant'});
      schedule();
    });
  }

  function paint(scene, progress) {
    scene.draw(progress);
    scene.svg.dataset.gestureProgress = progress.toFixed(4);
  }

  let frame = 0;
  let lastTime = null;
  let observer;

  function playing(scene) {
    return scene.visible && scene.elapsed < scene.duration;
  }

  function advance(now) {
    frame = 0;
    // Do not skip the arc of a wrist if the browser misses a frame mid-swipe.
    const delta = lastTime === null ? 0 : Math.min(64, now - lastTime);
    lastTime = now;
    for (const scene of scenes) {
      if (!playing(scene)) continue;
      scene.elapsed = Math.min(scene.duration, scene.elapsed + delta);
      paint(scene, scene.elapsed / scene.duration);
    }
    schedule();
  }

  function suspend() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = null;
  }

  function schedule() {
    if (document.hidden || reducedMotion.matches || !scenes.some(playing)) {
      suspend();
      return;
    }
    if (!frame) frame = requestAnimationFrame(advance);
  }

  function checkVisibility(entries) {
    for (const entry of entries) {
      const scene = scenes.find(item => item.svg === entry.target);
      if (!scene) continue;
      const available = entry.rootBounds?.height || document.documentElement.clientHeight;
      const trigger = Math.min(entry.boundingClientRect.height, available) * .42;
      // Once a gesture starts it keeps playing until it actually leaves the view.
      scene.visible = entry.isIntersecting && (scene.visible || entry.intersectionRect.height >= trigger);
    }
    schedule();
  }

  function configure() {
    observer?.disconnect();
    suspend();
    const animated = !reducedMotion.matches && 'IntersectionObserver' in window;
    if (animated) {
      observer = new IntersectionObserver(checkVisibility, {
        rootMargin: '-8% 0px -3% 0px',
        threshold: Array.from({length: 21}, (_, n) => n / 20)
      });
    }
    for (const scene of scenes) {
      scene.replay.hidden = !animated;
      scene.visible = false;
      scene.elapsed = animated ? 0 : scene.duration;
      paint(scene, animated ? 0 : 1);
      if (animated) observer.observe(scene.svg);
    }
  }

  register('.bst-waist', 2700, createWaistGesture);
  register('.bst-shoulder', 3350, createShoulderGesture);
  register('#city.bst-outfit', 2500, createWalkGesture);
  configure();
  reducedMotion.addEventListener('change', configure);
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('pagehide', suspend);
  window.addEventListener('pageshow', schedule);
})();
