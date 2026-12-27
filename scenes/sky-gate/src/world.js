// Visual coordinate system: y up. World scale is an artistic convention.
const pi = Math.PI,
  tau = 2 * pi,
  { sin, cos, sqrt, exp, abs } = Math;
const mix = (a, b, x) => a + (b - a) * x;
function clamp(x, a = 0, b = 1) {
  return Math.min(b, Math.max(a, x));
}
function smooth(a, b, x) {
  let t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
const add = (a, b) => a.map((v, i) => v + b[i]),
  scale = (a, x) => a.map((v) => x * v),
  sub = (a, b) => a.map((v, i) => v - b[i]),
  norm = (p) => scale(p, 1 / (Math.hypot(...p) || 1));
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
const polar = (a, r, y) => [sin(a) * r, y, cos(a) * r];
let seed = 2401207;
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const range = (a, b) => mix(a, b, rand()),
  bell = () => rand() + rand() + rand() - 1.5;
const scatter = (k) => [k * bell(), k * bell(), k * bell()];

const beads = [],
  flakes = [],
  clouds = [],
  bank = [],
  sparks = [],
  wakes = [];
const height = 10,
  g = 9.81 / 5.8,
  water = -7.6,
  STEP = 1 / 120;
function makeRings() {
  for (let j = 0; j < 3; j++) {
    const N = [112, 104, 96][j],
      r = 9.6 - j * 0.63;
    for (let i = 0; i < N; i++) {
      let a = (tau * (i + 0.2 * j)) / N;
      let pos = polar(a, r, height - j * 0.032);
      let d = abs(a - pi) / pi;
      let when = 0.15 + d * 2.68 + 0.29 * j + range(-0.023, 0.023);
      beads.push(...pos, a, j, when, rand(), rand());
    }
  }
}
// Discrete landmarks on the far bank. Blue-black hills and water are shaded per ray.
function makeValley() {
  for (let i = 0; i < 8500; i++) {
    const theta = rand() * tau,
      h = range(-0.03, 1),
      r = range(110, 240);
    flakes.push(...polar(theta, r * sqrt(1 - h * h), h * r), rand(), rand(), rand(), rand(), 0);
  }
  for (let i = 0; i < 190; i++) {
    const a = i * 2.39996,
      r = range(20, 83),
      p = polar(a, r, water);
    const heading = a + range(-0.8, 0.8);
    for (let j = 0; j < range(12, 80); j++) {
      let q = add(p, polar(heading, bell() * 5, 0.1 + 0.13 * rand() ** 2));
      q[0] += bell() * 0.95;
      q[2] += bell() * 0.85;
      if (Math.hypot(q[0], q[2]) < 19.5) continue;
      bank.push(...q, rand(), 0.02 + rand() ** 4 * 0.08, rand(), rand(), 1);
    }
  }
  for (let lane = 0; lane < 14; lane++) {
    let a = rand() * tau;
    for (let j = 0; j < 180; j++) {
      let r = 22 + 2.45 * sin(j * 0.091 + lane) + lane * 1.8,
        ang = a + j * 0.011;
      let p = polar(ang, r, water + 0.06);
      bank.push(...p, rand(), 0.026, rand(), rand(), 2);
    }
  }
}
// A fixed-step midpoint integrator. Quadratic drag is applied to the full
// velocity vector relative to a slowly drifting layer of air, not screen Y.
const wind = (p, t) => [
  0.117 + 0.074 * sin(p[1] * 0.61 + 0.58 * t + p[2] * 0.34),
  0.029 * cos(p[0] * 0.63 + t * 0.84),
  0.054 + 0.075 * sin(t * 0.43 + p[0] * 0.68),
];
function acc(p, v, t, k) {
  const d = sub(v, wind(p, t));
  let a = scale(d, -k * Math.hypot(...d));
  a[1] -= g;
  return a;
}
function fly(p, v, t, k, h) {
  let a = acc(p, v, t, k);
  const pm = add(p, scale(v, h * 0.5)),
    vm = add(v, scale(a, h * 0.5));
  return [add(p, scale(vm, h)), add(v, scale(acc(pm, vm, t + h * 0.5, k), h))];
}
const drops = [];
function teardrop(x, z, birth, ttl, hero = false) {
  let y = height + range(-0.045, 0.08),
    p = [x, y, z],
    v = [bell() * 0.115, -range(0.44, 0.93), bell() * 0.117];
  const power = hero ? 1.36 : range(0.72, 1.25),
    k = g / range(5.75, 7.52) ** 2;
  if (hero) v = [0.035, -0.88, -0.047];
  const trace = [];
  const meta = { birth, ttl, power, hero, trace, origin: p };
  drops.push(meta);
  // The little wisp above each flash detaches and continues moving with the air.
  for (let j = 0; j < 10; j++) {
    const q = add(p, scatter(0.23));
    clouds.push(
      ...q,
      birth + range(-0.08, 0.18),
      ...scatter(0.16),
      range(2.6, 5.2),
      rand(),
      range(0.21, 0.58),
      power,
      0,
    );
  }
  for (let i = 0; i <= Math.ceil(ttl / STEP) + 1; i++) {
    const age = i * STEP,
      born = birth + age,
      u = age / ttl;
    trace.push(p);
    if (i % 4 === 0)
      clouds.push(
        ...p,
        born,
        ...scatter(0.067),
        range(2.64, 4.65),
        rand(),
        range(0.031, 0.081),
        power * (1 - 0.8 * smooth(0.57, 1, u)),
        1,
      );
    // Bright spray sheds tiny grains. Each starts at the current head and
    // inherits its motion, then falls behind as its drag-to-mass ratio rises.
    const n = hero ? 6 : 3;
    for (let j = 0; j < n; j++) {
      let fraction = rand(),
        tiny = rand() > 0.64,
        chip = rand() > 0.94;
      let rad = chip ? range(0.82, 1) : tiny ? range(0.1, 0.32) : range(0.32, 0.68);
      let q = add(add(p, scale(v, fraction * STEP)), scatter(0.009));
      let vel = add(scale(v, range(0.39, 0.92)), scatter(tiny ? 0.286 : 0.106));
      let life = range(0.87, 1.68) * (0.83 + 0.61 * rad);
      let flux =
        power * (0.53 + rand() ** 3 * 2.52) * (0.25 + 0.87 * rad) * (1 - smooth(0.78, 1, u));
      let color = rand(),
        seed = rand();
      sparks.push(...q, born + STEP * fraction, ...vel, life, rad, flux, color, seed);
    }
    // Short luminous wake drawn from recent positions of the moving core.
    if (i % 2 === 0) wakes.push(...p, born, ...v, ttl - age, rand(), power, rand(), hero ? 1 : 0);
    [p, v] = fly(p, v, born, k, STEP);
  }
}
function findHead(drop, now) {
  let t = clamp((now - drop.birth) / STEP, 0, drop.trace.length - 1.001);
  let i = Math.floor(t);
  return drop.trace[i].map((v, j) => mix(v, drop.trace[i + 1][j], t - i));
}
function makeRain() {
  const ring = [];
  // A dispersed, non-repeating ordering across the disc. Never sweep in X.
  for (let i = 0; i < 167; i++)
    ring.push(polar(i * 2.399963, 7.35 * sqrt((i + 0.5) / 167), height));
  let counter = 0;
  const next = (time) => {
    let pt = ring[(counter++ * 59 + 6) % ring.length];
    teardrop(pt[0], pt[2], time, range(3.29, 3.95));
  };
  next(4.18);
  next(5.35);
  for (let t = 5.93; t < 28.35; ) {
    if (t < 16.85 || t > 17.44) next(t);
    const rate =
      t < 7.5
        ? 4.1
        : t < 11
          ? 5.45
          : t < 14.5
            ? 4.55
            : t < 17.8
              ? 2.9
              : t < 22.5
                ? 4.85
                : t < 26.6
                  ? 4.27
                  : 2.8;
    t += range(0.36, 1.64) / rate;
  }
  teardrop(0.04, -0.06, 17.0, 4.09, true);
  teardrop(-2.91, 1.85, 27.69, 3.94);
  drops.sort((a, b) => a.birth - b.birth);
}
// The horizon mist is detached from the moving lights. No texture or video asset.
function makeHaze() {
  for (let i = 0; i < 155; i++) {
    let a = 2.39996 * i,
      r = 16.4 * sqrt(rand());
    const q = polar(a, r, 2.35 + bell() * 0.51);
    clouds.push(...q, -1, 0, 0, 0, 50, rand(), range(1.64, 3.15), range(0.4, 1.1), 2);
  }
}
makeRings();
makeValley();
makeRain();
makeHaze();

// Fine, short-lived particles from the breaking outer layer of the central
// tear. These are discretely shed in 3D, so the close pass has parallax.
function closePass() {
  const star = drops.find((d) => d.hero);
  seed = 217832;
  for (let j = 0; j < 32; j++) {
    let time = 17.37 + 3.21 * rand();
    let phase = rand() * tau,
      speed = range(0.48, 1.68);
    for (let k = 0; k < 72; k++) {
      let when = time + rand() * 0.19,
        p = findHead(star, when);
      let v = scale(sub(findHead(star, when + 0.01), p), 100);
      let phi = phase + bell() * 0.27;
      const fan = speed * (0.33 + rand());
      let kick = [cos(phi) * fan, 0.84 * bell(), sin(phi) * fan];
      let vel = add(scale(v, range(0.27, 0.73)), kick);
      sparks.push(
        ...add(p, scatter(0.026)),
        when,
        ...vel,
        range(0.38, 1.21),
        range(0.1, 0.62),
        range(0.04, 0.39),
        rand(),
        rand(),
      );
    }
  }
}
closePass();
