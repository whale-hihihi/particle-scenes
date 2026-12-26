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
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
  for (let i = 0; i < stride / 4; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, stride * 4, i * 16);
    if (quads) gl.vertexAttribDivisor(i, 1);
  }
  let count = arr.length / stride;
  arr.length = 0;
  gl.bindVertexArray(null);
  return { vao, count, prog, quads };
}
const rush = geometry(program(closeVS, closeFS), closeData, 12, true);
const stars = geometry(program(starsVS, sparkFS), points, 12, false);
const heart = geometry(program(heartVS, sparkFS), shards, 8, false);
const comets = geometry(program(cometVS, sparkFS), coils, 8, false);
const fire = geometry(program(jetVS, jetFS), jets, 12, true);
const wisps = program(wispVS, wispFS);
const smoke = geometry(wisps, vapor, 8, true);
const heads = geometry(wisps, flares, 8, true);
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
// Time, orbit, radius, eye elevation, target height, lateral lead, FOV, camera roll.
const path = [
  [0, -0.3, 25.4, 1.8, 4.33, 0.06, 33, 0],
  [3, -0.16, 23.1, 1.2, 4.33, 0.15, 34, -0.013],
  [5, 0.01, 21.0, 0.93, 4.26, 0.32, 37, -0.021],
  [7, 0.33, 14.7, 1.02, 3.96, 0.68, 48, -0.067],
  [7.92, 0.52, 11.4, 1.68, 3.84, 0.56, 51, -0.061],
  [8.36, 0.6, 10.08, 2.02, 3.76, 0.32, 52, -0.082],
  [9.18, 0.8, 7.51, 2.2, 3.01, 0.78, 63, 0.026],
  [9.71, 0.93, 6.89, 1.94, 3.07, 1.18, 60, 0.048],
  [10.1, 1.01, 6.28, 1.57, 3.1, 1.12, 58, 0.068],
  [10.76, 1.18, 4.9, 0.87, 2.64, 0.68, 70, -0.018],
  [11.48, 1.42, 4.02, 0.61, 2.51, 0.62, 73, -0.033],
  [13, 1.99, 2.42, 1.28, 3.31, 0.94, 77, 0.121],
  [15, 2.89, 2.62, 3.56, 5.7, 1.32, 75, 0.062],
  [16.8, 3.55, 3.75, 6.05, 7.81, 0.68, 77, -0.055],
  [18.7, 4.16, 5.84, 8.25, 7.53, 0.83, 75, -0.106],
  [20, 4.56, 7.23, 9.33, 7.23, 0.14, 67, -0.071],
  [21.4, 4.97, 12.5, 8.5, 5.24, -0.38, 53, 0.026],
  [23.3, 5.34, 19.8, 5.12, 4.12, -0.37, 40, 0.049],
  [25.5, 5.63, 22.2, 2.5, 4.25, -0.17, 35, 0.016],
  [28.4, 5.86, 22.92, 1.41, 4.37, -0.01, 34, 0],
  [32, tau - 0.3, 25.4, 1.8, 4.33, 0.06, 33, 0],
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
let wide = false,
  orbit = 0,
  pitch = 0,
  zoom = 1;
function camera(t) {
  let [, theta, r, y, ty, lead, fov, bank] = wide
    ? [0, 0.01, 22.9, 1.32, 4.37, 0, 33, 0]
    : sample(t);
  theta += orbit;
  // Two small swerves, easing back into the continuous climb.
  if (!wide) {
    const drift = (time, width) => Math.exp(-(((t - time) / width) ** 2));
    r +=
      0.43 * drift(8.17, 0.38) -
      0.43 * drift(8.94, 0.29) +
      0.31 * drift(10.05, 0.28) -
      0.19 * drift(10.63, 0.32);
    bank += 0.038 * drift(8.63, 0.24) - 0.046 * drift(10.34, 0.21);
  }
  const adj = Math.max(1, (1.325 * H) / W),
    pull = smooth(6.8, 18, r);
  // Increase the lens angle before backing up on portrait displays to stay within the mountains.
  const limited = Math.min(1.14, adj);
  r *= mix(1, limited, pull);
  fov = mix(
    fov + clamp(adj - 1) * 16,
    (Math.atan((Math.tan((fov * pi) / 360) * adj) / limited) * 360) / pi,
    pull,
  );
  r *= zoom * (1 + 0.121 * smooth(9, 22, r));
  y += pitch * r;
  let eye = polar(theta, r, y),
    target = polar(theta + pi / 2, lead, ty);
  let front = norm(sub(target, eye));
  let s = norm(cross(front, [0, 1, 0])),
    u = cross(s, front);
  let side = add(scale(s, cos(bank)), scale(u, sin(bank)));
  let up = cross(side, front);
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
    strength = 0.91 * (1 - 0.35 * smooth(9, 13, t) * (1 - smooth(15, 18, t)));
  function use({ p, u }) {
    gl.useProgram(p);
    gl.uniform1f(u.t, t);
    gl.uniform1f(u.focal, cam.focal);
    gl.uniform1f(u.strength, strength);
    gl.uniform1f(u.shutter, 1);
    gl.uniform2f(u.res, W, H);
    gl.uniform1i(u.grain, 7);
    for (let k of ['eye', 'front', 'up', 'side']) gl.uniform3fv(u[k], cam[k]);
    return u;
  }
  function draw(g, fog = 0) {
    gl.bindVertexArray(g.vao);
    let u = use(g.prog);
    gl.uniform1f(u.fog, fog);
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
  draw(comets);
  if (t > 15 && t < 23) draw(heart);
  if (t > 2.05 && t < 31.9) {
    draw(smoke, 1);
    draw(fire);
    draw(heads);
  }
  if (t > 7.8 && t < 12.95) {
    const past = camera(t - 0.014),
      u = use(rush.prog);
    gl.uniform3fv(u.prevEye, past.eye);
    gl.uniform3fv(u.prevSide, past.side);
    gl.uniform3fv(u.prevUp, past.up);
    gl.uniform3fv(u.prevFront, past.front);
    gl.uniform1f(u.prevFocal, past.focal);
    draw(rush);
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
  const n = capture && seconds > 6.2 && seconds < 22.6 ? 4 : 1;
  for (let i = 0; i < n; i++) frameAt(seconds + ((i - (n - 1) / 2) * 0.01) / n, 1 / (i + 1));
}
resize();
window.render = render;
window.ready = true;
