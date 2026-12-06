(() => {
  const scene = document.querySelector('.forest-campaign');
  if (!scene) return;
  const stage = scene.querySelector('.forest-stage');
  const canvas = scene.querySelector('.forest-snow');
  const toggle = scene.querySelector('.forest-toggle');
  const label = toggle.querySelector('.forest-toggle-label');
  const context = canvas.getContext('2d');
  if (!context) return;

  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motionPreference.matches;
  let visible = false;
  let frame = 0;
  let previous = null;
  let elapsed = 0;
  let width = 0;
  let height = 0;
  let particles = [];
  let aimX = 0;
  let aimY = 0;
  let cameraX = 0;
  let cameraY = 0;
  let publishedX = null;
  let publishedY = null;
  const runTilt = attachForestTilt(scene.querySelector('.forest-tilt'), (x, y) => {
    aimX = x;
    aimY = y;
  });

  // A soft edge stays subpixel-sized in the distance. Only nearby flakes bloom.
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 24;
  const brush = sprite.getContext('2d');
  const glow = brush.createRadialGradient(12, 12, 0, 12, 12, 12);
  glow.addColorStop(0, 'rgba(248,252,250,1)');
  glow.addColorStop(.4, 'rgba(238,247,244,.88)');
  glow.addColorStop(.72, 'rgba(226,240,236,.36)');
  glow.addColorStop(1, 'rgba(226,240,236,0)');
  brush.fillStyle = glow;
  brush.fillRect(0, 0, 24, 24);

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const w = Math.round(bounds.width);
    const h = Math.round(bounds.height);
    if (!w || !h) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    if (w === width && h === height && canvas.width === Math.round(w * ratio)) return;
    publishedX = null;
    width = w;
    height = h;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.max(34, Math.min(175, Math.round(width * height / 4200)));
    particles = Array.from({length: count}, () => {
      const depth = Math.random() ** 1.7;
      return {
        x: Math.random() * (width + 60) - 30,
        y: Math.random() * (height + 40) - 20,
        depth,
        size: 1.25 + 4.9 * depth,
        opacity: .46 + .4 * Math.random(),
        speed: 11 + depth * 44 + 5 * Math.random(),
        phase: Math.random() * Math.PI * 2
      };
    });
    if (visible && !document.hidden) paint(0);
  }

  function paint(dt) {
    elapsed += dt;
    const ease = 1 - Math.exp(-dt * 5);
    cameraX += (aimX - cameraX) * ease;
    cameraY += (aimY - cameraY) * ease;
    const normalizedX = Number(cameraX.toFixed(3));
    const normalizedY = Number(cameraY.toFixed(3));
    const x = normalizedX * Math.min(18, width * .028);
    const y = normalizedY * Math.min(9, height * .02);
    if (normalizedX !== publishedX || normalizedY !== publishedY) {
      publishedX = normalizedX;
      publishedY = normalizedY;
      scene.style.setProperty('--forest-x', x.toFixed(2) + 'px');
      scene.style.setProperty('--forest-y', y.toFixed(2) + 'px');
      scene.style.setProperty('--forest-roll', (cameraX * .13).toFixed(3) + 'deg');
      scene.dispatchEvent(new CustomEvent('forestview', {detail:{x:normalizedX, y:normalizedY}}));
    }
    context.clearRect(0, 0, width, height);
    const breeze = 3.2 + 1.7 * Math.sin(elapsed * .17);
    for (const flake of particles) {
      flake.y += flake.speed * dt;
      flake.x += (breeze + 1.8 * Math.sin(elapsed * .54 + flake.phase)) * (.3 + flake.depth * 2.5) * dt;
      if (flake.y > height + 18) {
        flake.y = -16;
        flake.x = Math.random() * (width + 60) - 30;
      }
      if (flake.x > width + 30) flake.x = -28;
      const left = flake.x + x * flake.depth * 1.4;
      const top = flake.y + y * flake.depth * 1.4;
      context.globalAlpha = flake.opacity;
      context.drawImage(sprite, left, top, flake.size, flake.size * 1.14);
    }
    context.globalAlpha = 1;
  }

  function step(now) {
    if (previous === null || now - previous >= 1000 / 32) {
      paint(previous === null ? 0 : Math.min((now - previous) / 1000, .08));
      previous = now;
    }
    frame = requestAnimationFrame(step);
  }

  function sync() {
    cancelAnimationFrame(frame);
    previous = null;
    if (paused) { aimX = aimY = cameraX = cameraY = 0; }
    toggle.setAttribute('aria-pressed', String(paused));
    label.textContent = paused ? 'Продолжить' : 'Пауза';
    toggle.setAttribute('aria-label', paused ? 'Продолжить движение сцены' : 'Пауза — остановить движение сцены');
    scene.dispatchEvent(new CustomEvent('forestmotion', {detail: {paused}}));
    runTilt(!paused && visible && !document.hidden);
    if (!visible || document.hidden) return;
    paint(0);
    if (!paused) frame = requestAnimationFrame(step);
  }

  const limit = value => Math.max(-1, Math.min(1, value));
  stage.addEventListener('pointermove', event => {
    if (paused || event.pointerType !== 'mouse' || !event.isPrimary || !width || !height) return;
    const box = stage.getBoundingClientRect();
    aimX = limit((event.clientX - box.left) * 2 / box.width - 1);
    aimY = limit((event.clientY - box.top) * 2 / box.height - 1);
  });
  stage.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') aimX = aimY = 0;
  });
  stage.addEventListener('keydown', event => {
    if (paused || event.target !== stage) return;
    const offsets = {ArrowLeft:[-.4,0], ArrowRight:[.4,0]};
    const offset = offsets[event.key];
    if (!offset) return;
    event.preventDefault();
    aimX = limit(aimX + offset[0]);
    aimY = limit(aimY + offset[1]);
  });
  toggle.addEventListener('click', () => { paused = !paused; sync(); });
  motionPreference.addEventListener('change', event => { paused = event.matches; sync(); });
  document.addEventListener('visibilitychange', sync);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(stage);
  resize();
  sync();
  toggle.hidden = false;
})();
