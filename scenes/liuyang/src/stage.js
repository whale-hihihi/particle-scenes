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
    arr === cast ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW,
  );
  for (let i = 0; i < stride / 4; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, stride * 4, i * 16);
    if (quads) gl.vertexAttribDivisor(i, 1);
  }
  let count = arr.length / stride;
  if (arr !== cast) arr.length = 0;
  gl.bindVertexArray(null);
  return { vao, count, prog, quads, buffer };
}

const plain = program(worldVS, pinFS);
const stars = geometry(plain, flakes, 8, false),
  city = geometry(plain, bank, 8, false);
const bulbs = geometry(program(bulbVS, pinFS), cast, 12, false);
const trail = program(fireVS, fireFS);
const fireLayers = groups
  .filter(Boolean)
  .map((g) => ({ mesh: geometry(trail, g.points, 16, true), start: g.start, end: g.end }));
const vapor = geometry(program(veilVS, veilFS), clouds, 16, true);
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
let modeId = params.has('air') ? 2 : params.has('wide') ? 1 : 0;
let wide = modeId > 0,
  orbit = 0,
  pitch = 0,
  zoom = 1;
function camera(t) {
  let [, theta, r, y, ty, lead, fov, bank] =
    modeId === 1 ? wideShot : modeId === 2 ? airShot : sample(t);
  theta += orbit;
  const adj = Math.max(1, (1.58 * H) / W),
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
  let t = ((seconds % 24) + 24) % 24;
  const cam = camera(t),
    past = camera(t - 0.011);
  const warmth = tone(t),
    strength = exposure(t);
  updateLights(t);
  pose(t, bulbs.buffer);
  function use({ p, u }) {
    gl.useProgram(p);
    gl.uniform1f(u.t, t);
    gl.uniform1f(u.focal, cam.focal);
    gl.uniform1f(u.strength, strength);
    gl.uniform1f(u.warmth, warmth);

    gl.uniform2f(u.res, W, H);
    gl.uniform1i(u.grain, 7);
    if (u['lights[0]']) gl.uniform4fv(u['lights[0]'], lightData);
    if (u['glow[0]']) gl.uniform4fv(u['glow[0]'], glowData);
    for (let k of ['eye', 'front', 'up', 'side']) gl.uniform3fv(u[k], cam[k]);
    return u;
  }
  function draw(g) {
    gl.bindVertexArray(g.vao);
    const u = use(g.prog);
    if (g.prog === trail) {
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
  draw(bulbs);
  for (const layer of fireLayers) if (t >= layer.start && t < layer.end) draw(layer.mesh);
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
  const n = capture && !wide && seconds > 10 && seconds < 16 ? 2 : 1;
  for (let i = 0; i < n; i++) frameAt(seconds + ((i - (n - 1) / 2) * 0.007) / n, 1 / (i + 1));
}
resize();
window.render = render;
window.ready = true;
