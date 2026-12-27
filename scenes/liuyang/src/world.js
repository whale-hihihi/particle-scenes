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

const flakes = [],
  clouds = [],
  bank = [],
  water = -0.08;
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
makeValley();
