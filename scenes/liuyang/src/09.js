// A crescent made of nested arcs. The inside of the moon is empty from
// either bank; viewed from the side it has a softly rounded edge.
const wideShot = [0, 0, 35, 1.5, 8.15, 0, 30, 0],
  airShot = [0, 0.62, 24, 19, 8, 0, 42, 0];
const path = [
  [0, -0.26, 25, 0.75, 9.1, 0, 33, 0],
  [4, -0.07, 26, 1.24, 9.8, 0, 33, 0],
  [7, 0.046, 29, 2.27, 8.46, 0, 32, 0],
  [9.7, 0.17, 28, 2.62, 8.24, 0, 33, 0],
  [11.55, 0.38, 15.62, 5.41, 8.8, 0.87, 46, -0.049],
  [13, 0.55, 5.7, 6.33, 7.7, 0.23, 71, -0.044],
  [14.12, 0.71, 2.66, 6.66, 7.56, -0.68, 83, 0.02],
  [15.82, 0.21, 11.12, 3.18, 8.5, 0.16, 66, 0.064],
  [18, -0.072, 29.7, 1.31, 8, 0, 33.47, 0.021],
  [21, -0.19, 35, 1.31, 7.84, 0, 30, 0],
  [24, -0.26, 36, 1.31, 8.49, 0, 30, 0],
];
const tone = (t) => 0.11,
  exposure = (t) => 0.86 - 0.32 * smooth(11, 13, t) * (1 - smooth(14.6, 16.7, t));
function moon(u, f, b) {
  let a = 1.85 * u,
    outer = -cos(a),
    inner = -0.4 * cos(1.15 * u) + 0.44 * u * u;
  let x = 4.77 * mix(outer, inner, f),
    y = 4.77 * sin(a),
    q = 0.54;
  return [
    x * cos(q) - y * sin(q) + 0.93,
    11.89 + x * sin(q) + y * cos(q) - 2.26,
    (outer - inner) * b,
  ];
}
function show() {
  for (let j = 0; j < 16; j++) {
    for (let i = 0; i < 134; i++) {
      let u = (i + 0.27 * rand()) / 67 - 1;
      if (abs(u) > 0.84 && j % 3 > 0) continue;
      let p = moon(u, j / 15, bell() * 0.62);
      let c = blend(ice, ivory, 0.26 + 0.66 * (j / 15) ** 2);
      fixture(
        p,
        c,
        0.17 + (u + 1) * 1.47 + 0.25 * rand(),
        range(23.17, 24.11),
        0.034 + rand() * 0.017,
        1.71 + rand() * 1.31,
      );
    }
  }
  // Small four-point stars hang at varying depths in the dark side of the moon.
  for (let j = 0; j < 20; j++) {
    let x = range(-11, 11),
      h = range(8.98, 15.2);
    if (abs(x) < 4.72) continue;
    let size = range(0.22, 0.66);
    for (let k = 0; k < 24; k++) {
      let a = (k * tau) / 24,
        r = size / (1 + 2.76 * abs(sin(a * 2)));
      fixture(
        [x + r * cos(a), h + 1.2 * r * sin(a), -1.7],
        ice,
        2.46 + rand() * 1.3,
        23.32,
        0.022,
        1.45,
      );
    }
  }
  for (let j = 0; j < 140; j++) {
    let u = j / 139,
      x = (u - 0.5) * 19.84;
    let h = 8.12 - 1.36 * cos(x * 0.46) + 0.27 * sin(x * 1.14);
    let p = [x, h, 1.69 * sin(0.42 * x) - 0.12];
    fixture(p, white, 3.15 + (0.74 * abs(x)) / 10, 21.6, 0.037, 2.04);
    if (j % 11 === 0) lamp(p, 4, ice, 1.21, 16.83);
    for (let i = 0; i < 15; i++) {
      let a = rand(),
        start = 4.14 + 14.92 * a + 0.64 * sin(0.48 * x + 1.8 * a);
      let c = blend(ice, ivory, 0.21 + rand() * 0.51);
      let strong = i % 4 === 0;
      comet(p, [0.18 * bell(), -range(0.26, 1.02), bell() * 0.15], start, range(2.68, 4.16), c, {
        rate: strong ? 53 : 22,
        tail: 1.42,
        g: 1.63,
        k: 0.31,
        power: strong ? 3.24 : 1.58,
        r: strong ? 0.026 : 0.016,
        filament: strong ? 16 : 7,
        smoke: 0.51,
        spread: 0.16,
        ash: pick([ivory, ice, white]),
        flux: 1.22,
        light: strong ? 0.53 : 0,
      });
    }
  }
  // Two sparkling arches spill off the ends, while a dark gap frames the centre.
  for (let s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      let p = [s * (10.04 + j * 1.58), 6.63 - 1.14 * j, -3];
      let t = 16.65 + 0.46 * j;
      launch([s * 9, 0.33, -2], p, t - 1.83, 1.83, white);
      bloom(p, t, 2.91 - 0.24 * j, ivory, {
        n: 81,
        core: white,
        life: 3.62,
        trail: 31,
        tail: 1.33,
        drizzle: true,
        fall: 0.21,
      });
    }
    fan(s * 5, -2, 1.29, 11, 4.35, 2.26, ice, { ash: ice, sweep: 0.34 });
  }
}
