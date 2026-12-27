// A folding canopy with a curved handle. Each panel shares endpoints
// with its two neighbours. The lights hold position once the rim opens.
const wideShot = [0, -0.14, 37, 1.02, 7.3, 0, 28.4, 0],
  airShot = [0, 0.078, 22, 27, 8.5, 0, 41, 0];
const path = [
  [0, -0.16, 27.3, 0.41, 4.92, 0, 32, 0],
  [4, -0.042, 31.8, 0.6, 7.6, 0, 32, 0],
  [7.6, 0.08, 33, 0.82, 7.6, 0, 30.7, 0],
  [9.75, 0.45, 24, 2.71, 7.51, -0.64, 39, -0.042],
  [11.46, 0.61, 13.63, 5.86, 8.16, -0.93, 56, -0.061],
  [12.8, 0.88, 7.66, 6.33, 9.84, -1.15, 74, 0.01],
  [14.31, 1.45, 4.46, 6.61, 10.38, 0.9, 86, 0.096],
  [15.73, 2.43, 12.6, 5.37, 8.94, 1.57, 67, 0.066],
  [18, 2.97, 29, 1.23, 7.1, 0.04, 35, 0],
  [21, 3.31, 35, 1.31, 7.1, 0, 29, 0],
  [24, 3.42, 37, 1.41, 7.1, 0, 28, 0],
];
const tone = (t) => 0.096,
  exposure = (t) => 0.91 - 0.19 * smooth(10, 12, t) * (1 - smooth(14, 16, t));
function rig(t, p) {
  const f = smooth(1.3, 4.91, t),
    a = 0.74 * (1 - f),
    r = 0.18 + 0.82 * f;
  return [
    r * (p[0] * cos(a) + p[2] * sin(a)),
    p[1] - (1 - f) * 0.76 * Math.hypot(p[0], p[2]),
    r * (p[2] * cos(a) - p[0] * sin(a)),
  ];
}
function show() {
  const indigo = [0.046, 0.095, 1],
    teal = [0.018, 0.638, 0.84];
  // A thread of lights draws the handle, from the crook to the finial.
  for (let j = 0; j < 4; j++) {
    let a = (j * pi) / 2;
    for (let i = 0; i <= 97; i++) {
      let u = i / 97;
      fixture(
        polar(a, 0.109, 4.54 + 9.44 * u),
        blend(orchid, ice, 0.65 * u),
        0.58 + 1.23 * u,
        23.74,
        0.039,
        1.67,
      );
    }
    for (let i = 0; i <= 30; i++) {
      let v = (pi * i) / 30;
      fixture(
        [cos(v) - 1 + 0.109 * cos(a), 4.54 - sin(v), 0.109 * sin(a)],
        orchid,
        i * 0.016,
        23.86,
        0.038,
        2.28,
      );
    }
  }
  const n = 16;
  for (let i = 0; i < n; i++) {
    let a = (i * tau) / n;
    for (let j = 1; j <= 44; j++) {
      let u = j / 44,
        r = 9.17 * sin(u * 1.39),
        y = 8.17 + 5.38 * cos(u * 1.39);
      fixture(polar(a, r, y), blend(azure, ice, u ** 3), 1.41 + 1.57 * u, 23.71, 0.038, 1.68, 1);
      let c = blend(indigo, blue, 0.41 + 0.39 * sin(a * 3));
      for (let l = 0; l < 5 * u; l++) {
        let f = rand(),
          b = a + (f * tau) / n;
        fixture(
          polar(
            b,
            r * (0.996 - 0.021 * sin(f * pi) * u) + bell() * 0.15,
            y + u ** 4 * 0.57 * sin(pi * f) + bell() * 0.16,
          ),
          rand() < 0.18 ? teal : c,
          1.31 + u * 2.46 + 0.46 * rand(),
          range(22.93, 23.9),
          range(0.031, 0.05),
          range(1.24, 2.97),
          1,
        );
      }
    }
    for (let j = 0; j < 21; j++) {
      let f = j / 21,
        r = 9.02 - 0.25 * sin(pi * f),
        b = a + (f * tau) / n,
        y = 9.12 + 0.57 * sin(pi * f);
      let p = polar(b, r, y);
      fixture(p, ice, 3.21 + f * 0.36, 23.34, 0.033, 2.57, 1);
      if (j % 5 === 0)
        for (let w of [5.11, 8.76, 11.87, 15.83, 18.73]) {
          let t = w + range(-0.29, 0.29) + (w === 8.76 ? 0.55 * cos(2 * b) : 0);
          if (w === 5.11 && rand() < 0.38) continue;
          if (j === 0) lamp(p, t, ivory, 1.07, 3);
          curtain(p, t, j === 0 ? 6 : 3, range(1.86, 2.82), ivory, {
            density: 39,
            span: 1.66,
            filament: 10,
            spread: 0.19,
            ash: gold,
            tail: 1.37,
            velocity: 0.5,
          });
        }
    }
  }
  // Low arches stay under the rim. The camera can pass between the tiers.
  for (let i = 0; i < 8; i++) {
    let x = (i - 3.5) * 3.4;
    for (let j = 0; j <= 32; j++) {
      let a = (j * pi) / 32;
      fixture(
        [x + 1.68 * cos(a), 0.33 + 1.12 * sin(a), 0],
        teal,
        0.07 + 0.48 * abs(x),
        22.64,
        0.023,
        1.12,
      );
    }
    for (let s of [-1, 1])
      for (let k = 0; k < 8; k++) {
        let p = [x - 1.67 * s, 0.23, -0.3 + bell() * 0.15],
          q = [x + 1.73 * s, 0.34, 0.15];
        launch(p, q, 16.33 + k * 0.29, 3.24, ice, {
          g: 1.91,
          rate: 34,
          r: 0.022,
          light: 0.1,
          smoke: 0.52,
          ash: ice,
        });
      }
  }
  for (let s of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      let p = [s * (11.14 + 2.04 * i), 6.62 + i * 2.92, 2];
      launch([s * 10, 0, 2], p, 16.1 + i * 0.61, 1.98, azure);
      bloom(p, 18.08 + i * 0.61, 2.72, blue, { core: ice, trail: 16, life: 2.54, n: 88 });
    }
  }
}
