const scene = document.querySelector('#scene'),
  gl = scene.getContext('webgl2', {
    alpha: false,
    preserveDrawingBuffer: capture,
    antialias: false,
    powerPreference: 'high-performance',
  });
if (!gl) throw Error('请用已开启硬件加速的 Chrome 或 Edge 浏览器观看');
const hdr = gl.getExtension('EXT_color_buffer_float');
function shader(type, source) {
  const s = gl.createShader(type);
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
  return s;
}
function program(vs, fs) {
  let p = gl.createProgram();
  gl.attachShader(p, shader(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  let u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    let name = gl.getActiveUniform(p, i).name;
    u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}
const sky = program(panelVS, skyFS),
  blur = program(panelVS, downFS),
  compose = program(panelVS, finalFS);
function geometry(prog, arr, stride, quads) {
  let vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array(arr),
    arr === dragonPoints ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW,
  );
  for (let i = 0; i < stride / 4; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, stride * 4, i * 16);
    if (quads) gl.vertexAttribDivisor(i, 1);
  }
  let count = arr.length / stride;
  if (arr !== dragonPoints) arr.length = 0;
  gl.bindVertexArray(null);
  return { vao, count, prog, quads, buffer };
}

const plain = program(worldVS, pinFS);
const stars = geometry(plain, flakes, 8, false),
  city = geometry(plain, bank, 8, false);
const hoop = geometry(program(ringVS, pinFS), beads, 8, false);
const dragon = geometry(program(dragonVS, pinFS), dragonPoints, 8, false);
const trail = program(trailVS, trailFS),
  heads = program(coreVS, coreFS);
const sparksDraw = geometry(trail, sparks, 12, true),
  cores = geometry(trail, wakes, 12, true);
const vapor = geometry(program(veilVS, veilFS), clouds, 12, true);
const noiseMap = gl.createTexture();
gl.activeTexture(gl.TEXTURE7);
gl.bindTexture(gl.TEXTURE_2D, noiseMap);
gl.texImage2D(
  gl.TEXTURE_2D,
  0,
  gl.R8,
  512,
  512,
  0,
  gl.RED,
  gl.UNSIGNED_BYTE,
  Uint8Array.from({ length: 512 * 512 }, () => rand() * 256),
);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
gl.activeTexture(gl.TEXTURE0);
let passes = [],
  W,
  H;
function resize() {
  let scale = capture
    ? 1
    : Math.min(2.15, devicePixelRatio, Math.sqrt(2270000 / (innerWidth * innerHeight)));
  W = scene.width = Math.round(innerWidth * scale);
  H = scene.height = Math.round(innerHeight * scale);
  for (let x of passes) {
    gl.deleteFramebuffer(x.buf);
    gl.deleteTexture(x.tex);
  }
  passes = [];
  for (let i = 0; i < 7; i++) {
    let w = Math.max(1, W >> i),
      h = Math.max(1, H >> i);
    let tex = gl.createTexture(),
      buf = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      hdr ? gl.RGBA16F : gl.RGBA8,
      w,
      h,
      0,
      gl.RGBA,
      hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
      null,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buf);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('无法创建画布');
    passes.push({ w, h, tex, buf });
  }
}
// Time, azimuth, radius, eye elevation, target height, lateral lead, FOV, camera roll.
const path = [
  [0, -0.153, 44.0, 0.04, 5.56, 0.0, 30.4, 0.0],
  [4.2, -0.112, 40.6, 1.03, 4.59, 0.02, 29.2, -0.01],
  [8.8, 0.031, 37.4, 1.32, 4.78, 0.08, 30.4, -0.009],
  [10.6, 0.241, 32.75, 2.1, 5.32, 0.49, 34.7, -0.043],
  [12.7, 0.655, 21.85, 7.71, 6.93, 0.78, 49.2, -0.085],
  [13.96, 0.82, 15.82, 13.85, 7.67, 0.43, 61.3, -0.057],
  [15.7, 1.067, 10.96, 19.64, 8.81, 0.13, 79.5, 0.042],
  [16.9, 1.163, 5.81, 17.45, 9.37, 0.0, 79.1, 0.095],
  [17.9, 1.243, 2.53, 12.86, 8.45, 0.01, 81.3, 0.048],
  [18.7, 1.371, 1.32, 9.03, 5.85, -0.65, 83.2, -0.031],
  [19.68, 1.52, 0.78, 5.37, 2.86, 0.79, 78.8, -0.116],
  [20.35, 1.69, 2.63, 1.79, -0.45, 0.76, 75.5, -0.09],
  [21.0, 1.9, 4.41, -1.11, -1.91, 0.04, 72, 0.036],
  [21.76, 2.09, 8.7, -2.32, 3.1, 0.16, 79.2, 0.048],
  [22.8, 2.35, 18.24, -2.75, 7.48, 0.27, 65, 0.02],
  [24.8, 2.59, 31.5, -2.71, 5.88, 0.05, 39.15, 0.013],
  [27.8, 2.703, 35.32, -2.65, 5.65, 0, 33.6, 0],
  [32, 2.767, 37.2, -2.53, 5.69, 0, 33.8, 0],
];
function sample(t) {
  let i = 0;
  while (i < path.length - 2 && path[i + 1][0] < t) i++;
  let a = path[i],
    b = path[i + 1],
    p = path[Math.max(i - 1, 0)],
    q = path[Math.min(i + 2, path.length - 1)];
  let d = b[0] - a[0],
    u = clamp((t - a[0]) / d);
  return a.map((v, k) => {
    let m1 = (d * (b[k] - p[k])) / (b[0] - p[0]),
      m2 = (d * (q[k] - a[k])) / (q[0] - a[0]);
    if (i === 0 || i === path.length - 2) {
      if (i === 0) m1 = 0;
      else m2 = 0;
    }
    return mix(v, b[k], u * u * (3 - 2 * u)) + u * (1 - u) * (m1 * (1 - u) - m2 * u);
  });
}
const params = new URLSearchParams(location.search);
let modeId = params.has('dragon') ? 2 : params.has('wide') ? 1 : 0;
let wide = modeId > 0,
  orbit = 0,
  pitch = 0,
  zoom = 1;
function camera(t) {
  let [, theta, r, y, ty, lead, fov, bank] =
    modeId === 1
      ? [0, 0, 39.2, 1.45, 4.47, 0, 29.7, 0]
      : modeId === 2
        ? [0, 2.695, 36.3, -2.68, 5.69, 0, 33.8, 0]
        : sample(t);
  theta += orbit;
  const adj = Math.max(1, (1.19 * H) / W),
    pull = smooth(8, 21, r);
  const limited = Math.min(1.15, adj);
  r *= mix(1, limited, pull);
  fov = mix(
    fov + clamp(adj - 1) * 17,
    (Math.atan((Math.tan((fov * pi) / 360) * adj) / limited) * 360) / pi,
    pull,
  );
  r *= zoom;
  y += pitch * r;
  let eye = polar(theta, r, y),
    target = polar(theta + pi / 2, lead, ty);
  let front = norm(sub(target, eye));
  const h = norm(cross(front, [0, 1, 0])),
    u = cross(h, front);
  const side = add(scale(h, cos(bank)), scale(u, sin(bank)));
  const up = cross(side, front);
  return { eye, side, front, up, focal: H / (2 * Math.tan((fov * pi) / 360)) };
}
function viewport(pass) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, pass ? pass.buf : null);
  gl.viewport(0, 0, pass ? pass.w : W, pass ? pass.h : H);
}
function bind(tex, i) {
  gl.activeTexture(gl.TEXTURE0 + i);
  gl.bindTexture(gl.TEXTURE_2D, tex);
}
const full = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
function frameAt(seconds, weight) {
  let t = ((seconds % 32) + 32) % 32;
  const cam = camera(t),
    past = camera(t - 0.01);
  const warmth =
    modeId === 1 ? 0.018 : modeId === 2 ? 0.985 : 0.012 + 0.968 * smooth(18.62, 23.9, t);
  const dragonOpacity = modeId === 1 ? 0 : smooth(21.8, 23.68, t) * (1 - smooth(30.62, 31.98, t));
  const strength =
    0.95 *
    (modeId === 0
      ? 1 +
        0.18 * smooth(12, 16, t) * (1 - smooth(17, 18.6, t)) -
        0.13 * smooth(17.2, 18.7, t) * (1 - smooth(20, 22, t))
      : 1);
  updateLights(t);
  function use({ p, u }) {
    gl.useProgram(p);
    gl.uniform1f(u.t, t);
    gl.uniform1f(u.focal, cam.focal);
    gl.uniform1f(u.strength, strength);
    gl.uniform1f(u.warmth, warmth);
    gl.uniform1f(u.dragonOpacity, dragonOpacity);
    gl.uniform2f(u.res, W, H);
    gl.uniform1i(u.grain, 7);
    if (u['lights[0]']) gl.uniform4fv(u['lights[0]'], lightData);
    if (u['glow[0]']) gl.uniform4fv(u['glow[0]'], glowData);
    for (let k of ['eye', 'front', 'up', 'side']) gl.uniform3fv(u[k], cam[k]);
    return u;
  }
  function draw(g, k = 0) {
    gl.bindVertexArray(g.vao);
    const u = use(g.prog);
    if (g.prog === trail) {
      gl.uniform1f(u.isCore, k);
      gl.uniform3fv(u.prevEye, past.eye);
      gl.uniform3fv(u.prevSide, past.side);
      gl.uniform3fv(u.prevUp, past.up);
      gl.uniform1f(u.prevFocal, past.focal);
      gl.uniform3fv(u.prevFront, past.front);
    }
    if (g.quads) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, g.count);
    else gl.drawArrays(gl.POINTS, 0, g.count);
  }
  gl.disable(gl.BLEND);
  viewport(passes[0]);
  use(sky);
  full();
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  draw(stars);
  draw(city);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  draw(vapor);
  gl.blendFunc(gl.ONE, gl.ONE);
  draw(hoop);
  if (t >= 4.08) {
    draw(sparksDraw);
    draw(cores, 1);
    gl.bindVertexArray(null);
    use(heads);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 32);
  }
  if (dragonOpacity > 0) {
    poseDragon(t, dragon.buffer, 2.685);
    draw(dragon);
  }
  gl.disable(gl.BLEND);
  gl.bindVertexArray(null);
  let u = use(blur);
  gl.uniform1i(u.src, 0);
  for (let i = 1; i < passes.length; i++) {
    let src = passes[i - 1];
    viewport(passes[i]);
    bind(src.tex, 0);
    gl.uniform1f(u.first, i === 1 ? 1 : 0);
    gl.uniform2f(u.dx, 1 / src.w, 1 / src.h);
    full();
  }
  viewport(null);
  u = use(compose);
  passes.forEach(({ tex }, i) => {
    bind(tex, i);
    gl.uniform1i(u['s' + i], i);
  });
  if (weight < 1) {
    gl.enable(gl.BLEND);
    gl.blendColor(0, 0, 0, weight);
    gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
  }
  full();
  gl.disable(gl.BLEND);
}
// Temporal supersampling for the steepest passes. Average in the display space
// to keep the individual cores of fast-moving lights visible.
function render(seconds) {
  const n = capture && !wide && seconds > 10.8 && seconds < 24 ? 3 : 1;
  for (let i = 0; i < n; i++) frameAt(seconds + ((i - (n - 1) / 2) * 0.007) / n, 1 / (i + 1));
}
resize();
window.render = render;
window.ready = true;
