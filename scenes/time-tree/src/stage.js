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

const stars = geometry(program(starsVS, sparkFS), points, 16, false);
const heart = geometry(program(heartVS, sparkFS), shards, 8, false);

const fire = geometry(program(jetVS, jetFS), jets, 16, true);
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
  [0, 0.012, 28.75, 1.31, 1.08, 0.04, 29.3, 0],
  [2, 0.012, 27.1, 1.54, 1.72, 0.04, 29.5, 0],
  [4.7, 0.012, 24.77, 1.87, 3.55, 0.05, 31.4, 0],
  [7.4, 0.012, 22.6, 1.89, 4.21, 0.03, 33, 0],
  [8.6, 0.16, 21.4, 1.54, 4.2, 0.02, 34, -0.02],
  [10.5, 1.03, 14.2, 0.71, 3.79, 0.7, 43, -0.089],
  [12.15, 2.03, 6.74, 1.01, 3.17, 0.95, 62, -0.041],
  [13.75, 2.95, 3.22, 2.24, 3.68, 0.63, 73, 0.065],
  [15.1, 3.58, 1.86, 3.19, 3.87, 0.37, 77, 0.042],
  [16.0, 3.85, 1.47, 3.55, 3.89, 0.33, 78, 0.017],
  [16.63, 4.03, 2.3, 3.18, 3.8, 0.32, 80, -0.023],
  [17.55, 4.25, 3.82, 2.33, 3.55, 0.03, 78, -0.045],
  [18.5, 4.48, 5.46, 1.78, 2.84, -0.37, 72, -0.068],
  [19.65, 4.92, 8.13, 1.58, 3.11, -0.43, 63, 0.064],
  [20.7, 5.48, 13.91, 1.33, 3.89, -0.29, 48, 0.045],
  [22.42, 6.03, 21.76, 1.5, 4.05, 0.05, 35, 0.011],
  [24.5, 6.22, 23.65, 1.63, 4.04, 0.02, 32.4, 0],
  [28.9, 6.347, 23.44, 1.7, 4.12, 0, 32.3, 0],
  [32, 6.42, 24.3, 1.8, 4.25, 0, 32.3, 0],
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
let wide = new URLSearchParams(location.search).has('wide'),
  orbit = 0,
  pitch = 0,
  zoom = 1;
function camera(t) {
  let [, theta, r, y, ty, lead, fov, bank] = wide
    ? [0, 0.01, 23.5, 1.65, 4.03, 0, 33, 0]
    : sample(t);
  theta += orbit;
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
    strength = 0.9 * (1 - 0.41 * smooth(10, 14, t) * (1 - smooth(16.5, 19.85, t)));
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
  if (t < 3.99 || (t > 12.13 && t < 18.5)) draw(heart);
  if (t >= 16.25) {
    const past = camera(t - 0.012),
      u = use(fire.prog);
    gl.uniform3fv(u.prevEye, past.eye);
    gl.uniform3fv(u.prevSide, past.side);
    gl.uniform3fv(u.prevUp, past.up);
    gl.uniform3fv(u.prevFront, past.front);
    gl.uniform1f(u.prevFocal, past.focal);
    draw(smoke, 1);
    draw(fire);
    draw(heads);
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
  const n = capture && seconds > 9.1 && seconds < 22.2 ? 4 : 1;
  for (let i = 0; i < n; i++) frameAt(seconds + ((i - (n - 1) / 2) * 0.007) / n, 1 / (i + 1));
}
resize();
window.render = render;
window.ready = true;
