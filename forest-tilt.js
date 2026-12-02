// The scene calls the returned function when it becomes visible or resumes.
function attachForestTilt(button, aim) {
  const sensor = window.DeviceOrientationEvent;
  if (!window.isSecureContext || !sensor || !navigator.maxTouchPoints) return () => {};

  const needsPermission = typeof sensor.requestPermission === 'function';
  const label = button.querySelector('.forest-tilt-label') || button;
  const preference = 'irina-moss:forest-tilt';
  let wanted = true;
  try { wanted = localStorage.getItem(preference) !== 'off'; } catch {}

  let running = false;
  let listening = false;
  let neutral = null;
  let accessObserved = false;
  let requesting = false;
  let denied = false;
  let waiting = false;
  let noSignal = false;
  let timeout;

  function render() {
    button.hidden = !running || (wanted && !neutral && !needsPermission && !waiting && !noSignal);
    button.disabled = denied || requesting || waiting || noSignal;
    let text = neutral ? 'Выключить наклон' : 'Включить наклон';
    if (denied) text = 'Нет доступа к наклону';
    else if (noSignal) text = 'Датчик недоступен';
    else if (requesting || waiting) text = 'Подключение…';
    label.textContent = text;
    button.title = text;
    button.toggleAttribute('data-active', Boolean(neutral));
  }

  // Express gravity in screen coordinates. This works without compass access
  // and keeps the response continuous when a near-upright phone rolls sideways.
  function read({beta, gamma}) {
    if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return;
    const rad = Math.PI / 180;
    const angle = screen.orientation?.angle ?? window.orientation ?? 0;
    const rotation = angle * rad;
    const side = Math.sin(gamma * rad) * Math.cos(beta * rad);
    const top = Math.sin(beta * rad);
    const front = Math.cos(gamma * rad) * Math.cos(beta * rad);
    const x = side * Math.cos(rotation) + top * Math.sin(rotation);
    const y = top * Math.cos(rotation) - side * Math.sin(rotation);
    const pitch = Math.atan2(y, front);
    if (!neutral || neutral.angle !== angle) {
      accessObserved = true;
      neutral = {x, pitch, angle};
      clearTimeout(timeout);
      waiting = noSignal = false;
      aim(0, 0);
      render();
      return;
    }
    const delta = pitch - neutral.pitch;
    aim(quiet(x - neutral.x), quiet(Math.atan2(Math.sin(delta), Math.cos(delta))));
  }

  // Ignore about a degree of hand tremor and reach full travel at a gentle tilt.
  function quiet(value) {
    return Math.sign(value) * Math.min(1, Math.max(0, Math.abs(value) - .018) / .30);
  }

  function sync() {
    const listen = running && wanted && !denied;
    if (listen !== listening) {
      listening = listen;
      if (listen) window.addEventListener('deviceorientation', read);
      else {
        window.removeEventListener('deviceorientation', read);
        clearTimeout(timeout);
        neutral = null;
        waiting = noSignal = false;
        aim(0, 0);
      }
    }
    render();
  }

  function remember(enabled) {
    wanted = enabled;
    try {
      if (enabled) localStorage.removeItem(preference);
      else localStorage.setItem(preference, 'off');
    } catch {}
  }

  button.addEventListener('click', async () => {
    if (neutral) {
      remember(false);
      sync();
      return;
    }
    if (needsPermission && !accessObserved) {
      requesting = true;
      render();
      try {
        denied = await sensor.requestPermission() !== 'granted';
      } catch {
        denied = true;
      }
      requesting = false;
      if (denied) { sync(); return; }
    }
    remember(true);
    sync();
    if (listening && !neutral) {
      waiting = true;
      render();
      timeout = setTimeout(() => {
        waiting = false;
        noSignal = true;
        render();
      }, 3500);
    }
  });

  // Listen passively first, including on devices that granted access on an earlier visit.
  // Request permission only from the button when readings are gated behind a gesture.
  return active => {
    running = active;
    sync();
  };
}
