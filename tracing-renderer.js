(() => {
  'use strict';

  // These outlines are traced in photograph coordinates. The fingers, vellum and
  // leather can then move independently while retaining their actual texture.
  const plates = {
    wide: {
      width: 960, height: 400, grip: [.667, .411],
      sheetBounds: [.28, .10, .715, .921], handBounds: [.65, .10, 1, .461],
      leaf: 'M403 46L662 75L679 340L279 298Z',
      sheet: 'M279 298L365 58 385 59 387 54 399 55 404 46 662 75 662 140 680 340 657 341 656 348 639 347 636 364 294 318 299 303Z',
      hand: 'M962 48C947 57 936 59 925 66 905 72 874 83 854 92L853 96C830 100 803 106 779 108 760 111 750 104 735 99 719 94 707 86 701 81 698 77 695 77 691 79 686 79 682 79 680 82 675 90 670 92 662 97 651 105 647 111 644 120L638 143Q637 148 637 153L633 159Q631 165 636 165L641 161Q637 168 640 173 644 177 647 165 652 167 659 162C669 156 678 153 690 151 708 147 721 158 746 153 763 156 774 150 787 148 806 145 828 146 862 148L868 163 962 157Z',
      fingerGap: 'M666 139Q672 130 679 122L687 117Q689 124 691 129 682 132 675 137Z',
      leather: 'M472 155L601 159Q547 228 516 295L468 293Q454 292 455 277Z'
    },
    phone: {
      width: 600, height: 750, grip: [.671, .464],
      sheetBounds: [.028, .222, .801, .842], handBounds: [.644, .305, 1, .497],
      leaf: 'M135 176L440 213L471 586L23 547Z',
      sheet: 'M23 547L87 190 112 193 114 186 131 188 135 176 440 213 438 252 471 586 446 586 446 597 427 596 424 624 44 575 46 551Z',
      hand: 'M602 259L565 272Q560 274 560 280C542 283 526 278 512 272 492 263 480 252 470 245 465 241 462 241 457 244 451 242 448 244 445 248L430 265Q416 272 407 281 400 289 400 300L397 323Q395 330 397 334L396 344Q395 349 399 349L405 343Q402 352 406 359 411 362 414 349 420 350 429 345C444 337 457 330 473 333 491 335 502 341 521 335 539 337 547 329 566 331L576 349 602 349Z',
      fingerGap: 'M433 321Q436 308 446 300L454 293 460 305Q454 310 444 316Z',
      leather: 'M234 334L369 340Q330 412 281 526L226 522Q209 520 212 501Z'
    }
  };

  function masks(plate) {
    const canvas = document.createElement('canvas');
    const scale = 2;
    canvas.width = plate.width * scale;
    canvas.height = plate.height * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    // Keep each mask in its own colour channel, including overlapping edges.
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, plate.width, plate.height);
    ctx.fillStyle = '#600000';
    ctx.fill(new Path2D(plate.sheet));
    ctx.fillStyle = '#ff0000';
    ctx.fill(new Path2D(plate.leaf));
    ctx.globalCompositeOperation = 'lighter';
    for (const [color, outline, hole] of [
      ['#0f0', plate.hand, plate.fingerGap], ['#00f', plate.leather]
    ]) {
      const path = new Path2D(outline);
      if (hole) path.addPath(new Path2D(hole));
      ctx.fillStyle = color;
      if (color === '#00f') {
        // The small shadow around the stationary sample belongs to the desk too.
        ctx.shadowColor = color;
        ctx.shadowBlur = 7 * scale;
        ctx.lineWidth = 6;
        ctx.strokeStyle = color;
        ctx.stroke(path);
      }
      ctx.fill(path, 'evenodd');
    }
    return canvas;
  }

  // Along this diagonal the image of the flat sheet stays precisely registered.
  // Distances on the turned side are measured along the arc of a cylinder.
  const foldGeometry = `
    float foldDistance(vec2 p) {
      bool phone = grip.y > .44;
      float amount = mix(t, smoothstep(0.,1.,t), .49);
      float line = mix(phone ? .87 : .92, phone ? -.40 : -.53, amount);
      return p.y + (phone ? .79 : 1.20)*(p.x-grip.x) - line;
    }`;

  const vertex = `
    precision mediump float;
    precision mediump int;
    attribute vec2 point;
    uniform vec4 region;
    uniform vec2 grip;
    uniform float t;
    uniform int layer;
    uniform bool shadow;
    varying vec2 uv;
    varying float turn;
    varying float height;
    ${foldGeometry}
    vec2 fold(vec2 p, out float a, out float h) {
      bool phone = grip.y > .44;
      float s = max(0.,foldDistance(p));
      float radius = phone ? .077 : .096;
      float bentArc = min(s/radius, 2.51);
      float tail = s-radius*bentArc;
      float along = radius*sin(bentArc) + tail*cos(bentArc);
      float raised = radius*(1.-cos(bentArc)) + tail*sin(bentArc);
      // The photograph already has a pinched corner. First lift that corner,
      // then let the rolling crease take its weight. The rest stays anchored.
      float local = smoothstep(grip.x-(phone ? .24 : .13), grip.x, p.x);
      local *= 1.-smoothstep(.075,.43,abs(p.y-grip.y));
      float pickup = .097*smoothstep(0.,.35,t)*local;
      float start = smoothstep(0.,.10,t);
      a = bentArc*start;
      h = raised*start + pickup;
      vec2 direction = phone ? vec2(.060,.953) : vec2(.031,.963);
      return direction*((along-s)*start) + vec2(.012,-.69)*h;
    }
    void main() {
      uv = mix(region.xy, region.zw, point);
      vec2 pos = uv;
      turn = 0.; height = 0.;
      if (layer == 1) pos += fold(uv,turn,height);
      if (layer == 2) pos += fold(grip,turn,height);
      if (shadow) pos += vec2(.022,.20)*height;
      gl_Position = vec4(pos.x * 2. - 1., 1. - pos.y * 2., 0., 1.);
    }`;

  const fragment = `
    precision mediump float;
    precision mediump int;
    uniform sampler2D sketch;
    uniform sampler2D finished;
    uniform sampler2D matte;
    uniform vec2 grip;
    uniform float t;
    uniform int layer;
    uniform bool shadow;
    varying vec2 uv;
    varying float turn;
    varying float height;
    ${foldGeometry}
    void main() {
      vec3 source = texture2D(sketch, uv).rgb;
      if (layer == 0 && t <= 0.) {gl_FragColor = vec4(source, 1.); return;}
      if (layer == 0 && t >= 1.) {gl_FragColor = vec4(texture2D(finished, uv).rgb, 1.); return;}
      vec3 mask = texture2D(matte, uv).rgb;
      float topLeaf = smoothstep(.38, 1., mask.r);
      float stack = smoothstep(0., .37, mask.r);
      bool phone = grip.y > .44;
      vec2 fibreAt = (phone ? vec2(.245,.286) : vec2(.437,.175))
                   + vec2(.044,.045) * (uv - grip);
      vec3 fibre = texture2D(sketch,fibreAt).rgb;
      if (layer == 0) {
        vec3 productPlate = texture2D(finished, uv).rgb;
        // Clear only the old hand and its shadow. The photographed light on the
        // table around it remains until the same moving crease crosses it.
        float clearArm = smoothstep(grip.x-.035,grip.x+.055,uv.x)
                       * smoothstep(grip.y-.13,grip.y+.025,uv.y)
                       * (1.-smoothstep(grip.y+.25,grip.y+.38,uv.y));
        float clearDeskX = phone ? .86 : .715;
        float safeWidth = 1.-clearDeskX;
        float reflected = safeWidth - abs(mod(abs(uv.x-clearDeskX), 2.*safeWidth)-safeWidth);
        vec3 bareDesk = texture2D(finished,vec2(clearDeskX+reflected,uv.y)).rgb;
        float clearing = max(mask.g,clearArm*smoothstep(0.,.19,t));
        vec3 base = mix(source,bareDesk,clearing);
        base = mix(base,mix(source,fibre,topLeaf),stack);
        base = mix(base,source,mask.b);
        // The real product is revealed in spatial order, following the fold.
        // A softer edge outside the sheet preserves the gradation on the stone.
        float d = foldDistance(uv);
        float feather = mix(.13,.036,stack);
        float show = smoothstep(-feather,feather,d)*smoothstep(.035,.22,t);
        show = max(show,smoothstep(.70,.96,t));
        base = mix(base,productPlate,show);
        gl_FragColor = vec4(base, 1.); return;
      }
      float coverage = layer == 1 ? topLeaf : mask.g;
      if (shadow) {
        float blur = layer == 1 ? .006 : .012;
        vec2 stepUV = blur * vec2(phone ? 1. : .45, phone ? .80 : 1.);
        vec3 a = texture2D(matte,uv+stepUV).rgb + texture2D(matte,uv-stepUV).rgb;
        vec3 b = texture2D(matte,uv+vec2(stepUV.x,-stepUV.y)).rgb
               + texture2D(matte,uv+vec2(-stepUV.x,stepUV.y)).rgb;
        float soft = layer == 1 ? smoothstep(.38,1.,(a.r+b.r)*.25) : (a.g+b.g)*.25;
        float density = layer == 1 ? .22 : .115;
        gl_FragColor = vec4(.19,.15,.105,mix(soft,coverage,.30)*density*smoothstep(.005,.15,height));
        return;
      }
      if (coverage < .001) discard;
      if (layer == 1) {
        float edgeX = phone ? mix(.391,.356,smoothstep(.446,.690,uv.y))
                            : mix(.492,.476,smoothstep(.393,.729,uv.y));
        float distanceFromEdge = max(0.,uv.x-edgeX);
        vec3 vellum = texture2D(sketch,vec2(edgeX-.021-.22*distanceFromEdge,uv.y)).rgb;
        source = mix(source,vellum*(1.-.58*distanceFromEdge),mask.b);
        source = mix(source,fibre,mask.g);
        // The underside picks up a little graphite through the vellum. Its
        // darker flank, grazing highlight and cast shadow all follow the arc.
        float back = smoothstep(.60,1.63,turn);
        source = mix(source,fibre*vec3(1.,.983,.953),back*.96);
        source *= 1. + .115*sin(turn*2.) - .115*smoothstep(.62,2.40,turn);
        coverage *= 1.-mask.b*(1.-smoothstep(.01,.095,height));
      }
      gl_FragColor = vec4(source,coverage);
    }`;

  function compile(gl, kind, source) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  }

  function mesh(columns, rows) {
    const pts = [];
    const indices = [];
    for (let y = 0; y <= rows; y++) {
      for (let x = 0; x <= columns; x++) pts.push(x / columns, y / rows);
    }
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const a = y * (columns + 1) + x, b = a + columns + 1;
        indices.push(a, b, a+1, a+1, b, b+1);
      }
    }
    return {points: new Float32Array(pts), indices: new Uint16Array(indices)};
  }

  window.createTracingRenderer = function (canvas, sketchImage, finishedImage, portrait) {
    const gl = canvas.getContext('webgl', {
      alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power'
    });
    if (!gl) return null;
    const shaders = [compile(gl, gl.VERTEX_SHADER, vertex), compile(gl, gl.FRAGMENT_SHADER, fragment)];
    const program = gl.createProgram();
    const textures = [], buffers = [];
    let disposed = false, previous = 0;
    function destroy() {
      if (disposed) return;
      disposed = true;
      textures.forEach(texture => gl.deleteTexture(texture));
      buffers.forEach(buffer => gl.deleteBuffer(buffer));
      gl.deleteProgram(program);
      shaders.forEach(shader => {if (shader) gl.deleteShader(shader);});
    }
    if (shaders.some(shader => !shader)) {destroy(); return null;}
    shaders.forEach(shader => gl.attachShader(program, shader));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {destroy(); return null;}
    gl.useProgram(program);
    const uniforms = Object.fromEntries(
      ['region','grip','t','layer','shadow','sketch','finished','matte'].map(name => [name,gl.getUniformLocation(program,name)])
    );
    const plate = portrait ? plates.phone : plates.wide;
    const geometry = mesh(64, 56);
    function buffer(target, data) {
      const value = gl.createBuffer();
      buffers.push(value);
      gl.bindBuffer(target, value);
      gl.bufferData(target, data, gl.STATIC_DRAW);
    }
    buffer(gl.ARRAY_BUFFER, geometry.points);
    const point = gl.getAttribLocation(program, 'point');
    gl.enableVertexAttribArray(point);
    gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
    buffer(gl.ELEMENT_ARRAY_BUFFER, geometry.indices);
    try {
      [sketchImage, finishedImage, masks(plate)].forEach((image, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        const texture = gl.createTexture();
        textures.push(texture);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      });
    } catch {destroy(); return null;}
    gl.uniform1i(uniforms.sketch, 0);
    gl.uniform1i(uniforms.finished, 1);
    gl.uniform1i(uniforms.matte, 2);
    gl.uniform2fv(uniforms.grip, plate.grip);
    const frame = [0,0,1,1];
    function pass(layer, region, shadow = false) {
      gl.uniform4fv(uniforms.region, region);
      gl.uniform1i(uniforms.layer, layer);
      gl.uniform1i(uniforms.shadow, shadow);
      gl.drawElements(gl.TRIANGLES, geometry.indices.length, gl.UNSIGNED_SHORT, 0);
    }
    function draw(progress) {
      if (disposed || gl.isContextLost()) return false;
      previous = Math.max(0, Math.min(1, progress));
      gl.uniform1f(uniforms.t, previous);
      gl.disable(gl.BLEND);
      pass(0, frame);
      if (previous > 0 && previous < 1) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        pass(2, plate.handBounds, true);
        pass(1, plate.sheetBounds, true);
        pass(1, plate.sheetBounds);
        pass(2, plate.handBounds);
      }
      return true;
    }
    function resize() {
      if (disposed) return;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.65, 1920/w, 1500/h);
      const width = Math.max(1, Math.round(w * dpr)), height = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      draw(previous);
    }
    resize();
    return {draw, resize, destroy};
  };
})();
