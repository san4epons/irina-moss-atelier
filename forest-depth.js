(() => {
  const scene = document.querySelector('.forest-campaign');
  const stage = scene?.querySelector('.forest-stage');
  const image = stage?.querySelector('.forest-image');
  const canvas = stage?.querySelector('.forest-relief');
  if (!image || !canvas) return;

  // Sample the photographed scene at different depths around a camera pivot on the bag.
  // UV coordinates run from the top left, in the uncropped source photograph.
  const vertexSource = `
    attribute vec2 position;
    varying vec2 frameUV;
    void main() {
      frameUV = vec2(position.x, -position.y) * 0.5 + 0.5;
      gl_Position = vec4(position, 0.0, 1.0);
    }`;
  const fragmentSource = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform sampler2D photo;
    uniform vec4 crop;
    uniform vec4 bagBody;
    uniform vec4 bagHandle;
    uniform vec2 shift;
    varying vec2 frameUV;
    void main() {
      vec2 uv = crop.xy + frameUV * crop.zw;
      vec2 body = abs((uv - bagBody.xy) / bagBody.zw);
      float silhouette = 1.0 - smoothstep(0.78, 1.14, max(body.x, body.y));
      float oval = length((uv - bagHandle.xy) / bagHandle.zw);
      float handle = (1.0 - smoothstep(0.14, 0.36, abs(oval - 1.0))) *
        (1.0 - smoothstep(0.02, 0.07, uv.y - bagHandle.y));
      float ground = smoothstep(bagBody.y - 0.08, 1.0, uv.y);
      float depth = max(ground, max(silhouette, handle) * 0.72);
      vec2 margin = smoothstep(vec2(0.0), vec2(0.035), min(uv, 1.0 - uv));
      gl_FragColor = texture2D(photo, uv + shift * (depth - 0.72) * margin);
    }`;

  let renderer = null;
  let failed = false;
  let viewX = 0;
  let viewY = 0;
  let frame = 0;
  let boundsChanged = true;

  function initialize() {
    const gl = canvas.getContext('webgl', {
      alpha:false, antialias:false, depth:false, stencil:false, powerPreference:'low-power'
    });
    if (!gl) return null;
    const program = gl.createProgram();
    function attach(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER, vertexSource);
    attach(gl.FRAGMENT_SHADER, fragmentSource);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return {
      gl, source:'', crop:gl.getUniformLocation(program, 'crop'),
      body:gl.getUniformLocation(program, 'bagBody'), handle:gl.getUniformLocation(program, 'bagHandle'),
      shift:gl.getUniformLocation(program, 'shift'), dx:0, dy:0
    };
  }

  function prepareFrame(r) {
    const gl = r.gl;
    const width = image.clientWidth, height = image.clientHeight;
    if (!width || !height) return false;
    const density = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(2700000 / (width * height)));
    const w = Math.round(width * density), h = Math.round(height * density);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const sx = width / (scale * image.naturalWidth);
    const sy = height / (scale * image.naturalHeight);
    const style = getComputedStyle(stage);
    const x = parseFloat(style.getPropertyValue('--forest-photo-x'));
    const y = parseFloat(style.getPropertyValue('--forest-photo-y'));
    gl.uniform4f(r.crop, (1 - sx) * (Number.isFinite(x) ? x : .5),
      (1 - sy) * (Number.isFinite(y) ? y : .5), sx, sy);
    if (image.naturalHeight > image.naturalWidth) {
      gl.uniform4f(r.body, .595, .395, .257, .112);
      gl.uniform4f(r.handle, .589, .270, .16, .061);
    } else {
      gl.uniform4f(r.body, .69, .565, .19, .197);
      gl.uniform4f(r.handle, .691, .346, .11, .106);
    }
    r.dx = Math.min(20, width * .025) / width * sx;
    r.dy = Math.min(12, height * .02) / height * sy;
    boundsChanged = false;
    return true;
  }

  function paint() {
    frame = 0;
    if (failed || document.hidden || !image.complete || !image.naturalWidth ||
        (!viewX && !viewY) || scene.querySelector('.forest-toggle')?.getAttribute('aria-pressed') === 'true') {
      canvas.hidden = true;
      return;
    }
    try {
      if (!renderer) renderer = initialize();
      if (!renderer) { failed = true; return; }
      const r = renderer, gl = r.gl;
      if (gl.isContextLost()) { canvas.hidden = true; return; }
      if (r.source !== image.currentSrc) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
        if (gl.getError() !== gl.NO_ERROR) { canvas.hidden = true; failed = true; return; }
        r.source = image.currentSrc;
        boundsChanged = true;
      }
      if (boundsChanged && !prepareFrame(r)) return;
      gl.uniform2f(r.shift, viewX * r.dx, viewY * r.dy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // The browser and GPU use slightly different image filters. Blend the
      // first degrees of travel so the transition away from the still is quiet.
      canvas.style.opacity = String(Math.min(1, Math.max(Math.abs(viewX), Math.abs(viewY)) * 8));
      canvas.hidden = false;
    } catch {
      canvas.hidden = true;
      failed = true;
    }
  }

  function redraw() {
    if (!frame && !failed && (viewX || viewY) && !document.hidden) frame = requestAnimationFrame(paint);
  }
  scene.addEventListener('forestview', ({detail}) => {
    viewX = detail.x;
    viewY = detail.y;
    if (viewX || viewY) redraw();
    else canvas.hidden = true;
  });
  const invalidate = () => { boundsChanged = true; redraw(); };
  new ResizeObserver(invalidate).observe(image);
  image.addEventListener('load', invalidate);
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); canvas.hidden = true; });
  canvas.addEventListener('webglcontextrestored', () => { renderer = null; failed = false; invalidate(); });
  document.addEventListener('visibilitychange', redraw);
})();
