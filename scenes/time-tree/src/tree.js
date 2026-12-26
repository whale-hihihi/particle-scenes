// All coordinates live in one right-handed space. Seeded geometry stays identical when scrubbing.
const pi = Math.PI,
  tau = 2 * pi,
  { sin, cos, pow, sqrt, exp } = Math;
const mix = (a, b, p) => a + (b - a) * p,
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => {
  let t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
let seed = 139159;
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const range = (a, b) => mix(a, b, rand()),
  gauss = () => rand() + rand() + rand() - 1.5;
const add = (a, b) => a.map((v, i) => v + b[i]),
  scale = (a, s) => a.map((v) => v * s),
  sub = (a, b) => a.map((v, i) => v - b[i]),
  lerp3 = (a, b, p) => a.map((v, i) => mix(v, b[i], p));
const norm = (v) => scale(v, 1 / (Math.hypot(...v) || 1));
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
const polar = (a, r, y) => [sin(a) * r, y, cos(a) * r];
function bez(a, b, c, d, t) {
  const s = 1 - t;
  return a.map(
    (v, i) => s * s * s * v + 3 * s * s * t * b[i] + 3 * s * t * t * c[i] + t * t * t * d[i],
  );
}
const points = [],
  jets = [],
  vapor = [],
  flares = [],
  coils = [];
function star(p, kind, c, size, power, phase = rand(), u = 0) {
  points.push(...p, kind, ...c, size, power, phase, u, rand());
}
const blue = [0.04, 0.4, 1],
  aqua = [0.004, 0.98, 0.88],
  mist = [0.49, 0.79, 1],
  lilac = [0.62, 0.48, 1],
  ivory = [1, 0.91, 0.76];
function blend(a, b, t) {
  return lerp3(a, b, clamp(t));
}
function bend([x, y, z]) {
  let m = smooth(0, 3.7, y);
  return [
    x - 0.87 * m + 0.47 * sin(1.05 * y),
    y + (0.108 * x - 0.032 * z) * m,
    z + 0.17 * cos(1.2 * y),
  ];
}
const spray = (r) => [gauss() * r, gauss() * r, gauss() * r];

// A few luminous ridges, close-set hairlines and a regular procession of brighter beads.
function filament(curve, length, thickness, tone, k, energy) {
  const n = Math.ceil(length * 32);
  let phase = rand(),
    f = range(2, 6);
  for (let j = 0; j <= n; j++) {
    let u = j / n,
      a = phase * tau + f * u,
      p = curve(u);
    let d = thickness * (0.26 + 0.74 * (1 - u));
    let pt = add(p, [d * sin(a), d * 0.28 * cos(a * 0.64), d * cos(a)]);
    const power = energy * (0.92 + 0.13 * sin(u * 20 + phase * tau));
    star(bend(pt), k, tone, 0.01, power * 0.18, phase, u);
    if (j % 4 === 0)
      star(bend(pt), k, blend(tone, ivory, 0.24), range(0.024, 0.037), power * 1.7, rand(), u);
    if (rand() < 0.48)
      star(
        bend(add(pt, spray(d * 0.65 + 0.07))),
        k,
        tone,
        range(0.008, 0.022),
        power * 0.46,
        rand(),
        u,
      );
  }
}
function tree() {
  for (let i = 0; i < 54; i++) {
    let a = i * 2.39996,
      r = range(0.49, 1.1),
      l = range(1.9, 3.95),
      twist = range(1.2, 2.45);
    let col = blend(mist, lilac, rand() * 0.62);
    const fn = (t) => {
      let h = pow(1 - t, 1.9);
      return polar(
        a - h * twist,
        r + h * (l - r),
        0.36 - 0.9 * pow(1 - t, 0.68) + 0.09 * sin(a + 7 * t),
      );
    };
    filament(fn, 6, 0.033, col, 2, range(0.28, 0.64));
    let b = fn(1),
      end = polar(a + 0.76, range(0.66, 1.36), 3.08 + range(-0.38, 0.65));
    const trunk = (t) =>
      bez(b, polar(a + 0.58, r * 0.75, 1.14), polar(a + 0.95, 0.69, 2.35), end, t);
    filament(trunk, 3.45, 0.1, col, 1, range(0.27, 0.66));
  }
  // Extended streams tracing the swirl below the floating trunk.
  for (let i = 0; i < 17; i++) {
    let a = i * 2.4;
    for (let j = 0; j < 530; j++) {
      let t = j / 530,
        r = 0.71 + 3.4 * t + 0.22 * sin(a);
      let p = polar(a - 3.5 * t, r, 0.37 - 1.0 * sqrt(t) + 0.12 * sin(a + t * 5));
      star(
        bend(add(p, spray(0.09 + 0.3 * t))),
        2,
        blend(blue, mist, rand()),
        range(0.01, 0.032),
        (0.04 + 0.48 * rand()) * (1 - t),
        rand(),
        1 - t,
      );
    }
  }
  for (let i = 0; i < 32; i++) {
    let a = i * 2.39996,
      tier = i < 14 ? 0 : i < 25 ? 1 : 2;
    let h = [4.2, 6.14, 8.6][tier] + gauss() * 0.76,
      rad = [7.9, 6.86, 3.68][tier] + gauss() * 1.04;
    let off = range(0.22, 0.64) * (i % 3 === 1 ? -1 : 1);
    let p0 = polar(a - 0.85, 0.675, 1.18 + rand() * 0.8),
      p1 = polar(a - 0.34, 0.8, 3.2 + tier * 0.58),
      p2 = polar(a + off, rad * 0.57, h - 0.12 - range(0.25, 1.32)),
      p3 = polar(a, rad, h);
    const branch = (t) =>
      add(
        bez(p0, p1, p2, p3, t),
        scale([0.08 * sin(17 * t + a), 0.1 * cos(12 * t + a), 0.12 * cos(t * 14 + a)], sin(t * pi)),
      );
    let col = blend(mist, i % 3 === 0 ? lilac : aqua, range(0.06, 0.36));
    for (let j = 0; j < (i < 17 ? 5 : 3); j++)
      filament(branch, rad + 2, 0.26, col, 1, j === 0 ? 0.8 : 0.23);
    for (let j = 0; j < 10; j++) {
      let s = range(0.27, 0.88),
        side = j % 2 === 0 ? 1 : -1,
        start = branch(s);
      let theta = a + side * range(0.12, 0.55),
        rr = rad * mix(0.64, 1.055, s);
      let end = polar(
        theta,
        rr,
        Math.min(h + range(-0.22, 1.78), 4.1 + 5.85 * sqrt(clamp(1 - (rr / 8.85) ** 2))),
      );
      let mid = lerp3(start, end, 0.62);
      mid = add(mid, polar(a + side * 1.3, 0.54, range(-0.5, 0.35)));
      const twig = (t) => bez(start, branch(s + 0.145), mid, end, t);
      filament(
        twig,
        Math.hypot(...sub(start, end)),
        0.08,
        blend(col, blue, 0.53),
        1,
        range(0.21, 0.5),
      );
      for (let m = 0; m < 3; m++) {
        let u0 = range(0.4, 0.9),
          lng = range(0.42, 1.46),
          v = polar(theta + range(-1.8, 1.8), lng, range(0.18, 1.3));
        for (let n = 0; n < 40; n++) {
          let u = n / 40;
          let pos = add(lerp3(twig(u0), twig(u0 + 0.095), u), scale(v, u * u));
          if (Math.hypot(pos[0], pos[2]) > 8.71) continue;
          star(
            bend(add(pos, spray(0.035 + u * 0.086))),
            0,
            blend(blue, aqua, rand()),
            range(0.01, 0.032),
            range(0.11, 0.45),
            rand(),
            u,
          );
        }
      }
    }
  }
  // A flattened, scalloped dome with islands of different sizes and clear sky between them.
  for (let i = 0; i < 940; i++) {
    let theta = i * 2.399963,
      r = sqrt(rand()),
      a = r * 1.54,
      h = cos(a);
    let w =
      8.35 *
      (1 + 0.047 * sin(theta * 7 + 0.8) + 0.026 * cos(theta * 13 - 2.1) + 0.04 * sin(theta * 3));
    let v = rand() < 0.6 ? range(0.86, 1.01) : pow(range(0.04, 1), 0.35);
    let p = polar(
      theta,
      w * sin(a) * v,
      3.78 + 5.96 * h * v + 0.38 * sin(theta * 5 + r * 2) * r + 0.21 * cos(theta * 13) * r,
    );
    let tone = blend(blue, aqua, 0.88 - 0.82 * h * v + gauss() * 0.43);
    let sz = range(0.17, 0.7),
      density = range(0.44, 1.13);
    for (let j = 0; j < 110; j++) {
      let pt = add(p, spray(sz * (j < 65 ? 1 : 1.95)));
      if (pt[1] < 3.51 - 0.2 * sin(theta * 4)) continue;
      let hero = j % 6 === 0,
        c =
          rand() < 0.072
            ? blend(lilac, mist, rand())
            : blend(tone, j % 2 ? aqua : blue, rand() * 0.24);
      star(
        bend(pt),
        0,
        c,
        hero ? range(0.024, 0.048) : range(0.009, 0.022),
        density * (hero ? range(0.65, 1.95) : range(0.07, 0.41)),
        rand(),
        v,
      );
    }
  }
}
// Stable points of ignition, real three-dimensional parabolic spark trails.
function showers() {
  for (let i = 0; i < 158; i++) {
    let a = i * 2.39996,
      r = i < 88 ? range(6.56, 8.38) : range(2.5, 6.86);
    r *= 1 + 0.057 * sin(7 * a + 0.8) + 0.033 * cos(3 * a);
    const p = bend(
      polar(a, r, 3.51 + 0.22 * sin(a * 5) + range(-0.45, 0.45) + 0.33 * (1 - r / 8.4)),
    );
    let phase = rand(),
      scatter = phase * phase,
      drift = range(-0.3, 0.3);
    let intensity = range(0.61, 1.23),
      run = range(0.66, 1.28),
      breeze = polar(a, range(0.04, 0.54), 0);
    flares.push(...p, phase, scatter, intensity, r, a);
    vapor.push(...p, phase, scatter, intensity, r, a);
    for (let j = 0; j < 620; j++) {
      let big = j % 7 === 0,
        glitter = j % 11 === 0;
      let spread = glitter ? 0.75 : big ? 0.24 : 0.4;
      let vx = gauss() * spread + drift + breeze[0],
        vz = gauss() * spread + breeze[2];
      let vy = range(0.18, 2.47) * (big ? 1.26 : 1);
      let life = (glitter ? range(0.83, 1.46) : range(0.32, 1.18)) * run;
      jets.push(
        ...p,
        phase,
        vx,
        vy,
        vz,
        life,
        scatter,
        rand(),
        intensity * range(0.28, 1.38),
        glitter ? 2 : big ? 1 : 0,
      );
    }
  }
}
function heavens() {
  for (let i = 0; i < 9500; i++) {
    let a = tau * rand(),
      v = range(-0.6, 1),
      r = range(80, 140);
    star(
      polar(a, r * sqrt(1 - v * v), v * r),
      4,
      blend(mist, i % 4 ? blue : ivory, rand()),
      range(0.04, 0.2),
      0.06 + 1.22 * rand() ** 8,
    );
  }
  for (let i = 0; i < 12600; i++) {
    const p = polar(rand() * tau, range(2, 22), range(-4, 14));
    star(
      p,
      3,
      blend(mist, i % 4 ? blue : [1, 0.42, 0.09], rand()),
      range(0.008, 0.035),
      range(0.03, 0.77),
      rand(),
      rand(),
    );
  }
  for (let i = 0; i < 95; i++) {
    let a = tau * rand(),
      d = range(35, 55),
      y = -7.14 + rand() * 0.44;
    for (let j = 0; j < 92; j++) {
      let p = polar(a + gauss() * 0.084, d + gauss() * 5, y + rand() ** 5 * 0.29);
      star(
        p,
        5,
        rand() < 0.24 ? mist : blend([1, 0.22, 0.04], ivory, rand() * 0.54),
        range(0.012, 0.084),
        range(0.12, 1.17),
      );
    }
  }
}
// A guiding light traverses the root vortex and then runs up through the branches.
for (let k = 0; k < 4; k++)
  for (let j = 0; j < 3900; j++)
    coils.push(j / 3900, k, gauss(), gauss(), rand(), rand(), rand(), rand());
tree();
showers();
heavens();
