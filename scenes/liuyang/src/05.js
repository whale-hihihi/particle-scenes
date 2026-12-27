// Art Tower. Four latticed legs, inverted over a narrow shaft of blue light.
const wideShot = [0, 0.06, 43, 0.78, 8.1, 0, 27, 0],
  airShot = [0, 0.62, 24, 22.6, 9.3, 0, 43, 0];
const path = [
  [0, -0.23, 40, 0.45, 6.4, 0, 30, 0],
  [3, -0.124, 35, 1.3, 7.4, 0, 31, 0],
  [6.7, 0.029, 32.2, 3.15, 7.65, 0, 32, 0],
  [9, 0.22, 27, 5.7, 8.4, 0.1, 36, -0.033],
  [11, 0.75, 14, 9.58, 8.31, 0.23, 55, -0.078],
  [12.74, 1.5, 5.9, 12.94, 11.8, -0.46, 82, -0.12],
  [14.5, 2.37, 8.64, 18.8, 9.4, -0.41, 72, 0.011],
  [16.57, 2.86, 29, 9, 8.4, 0, 41, 0.05],
  [19.3, 3.13, 42, 2.54, 8.85, 0, 29.8, 0],
  [24, 3.29, 46, 1.91, 8, 0, 29, 0],
];
const tone = (t) => 0.11 + 0.49 * smooth(14, 19, t),
  exposure = (t) => 0.86;
function show() {
  for (let s of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      launch([s * 16, 0.61 + 0.12 * i, -2], [0, 0.61, 0.18], 0.18 + i * 0.04, 1.71, ivory, {
        tail: 1.24,
        ash: gold,
      });
  }
  const indigo = [0.038, 0.167, 0.95];
  for (let i = 0; i < 93; i++) {
    let h = i / 92,
      y = 1.12 + 12.05 * h,
      w = 0.125 + 0.35 * h + 2.31 * h ** 5;
    for (let s of [-1, 1])
      for (let v of [-1, 1]) {
        for (let f of [0.82, 1]) {
          let q = [w * s * f, y, w * v * f - 0.42];
          fixture(q, blend(indigo, azure, 0.34 * h), 1.66 + 1.45 * h, 23.31, 0.035, 1.56);
        }
        if (i % 3 === 0 && i < 76)
          for (let j = 1; j < 6; j++)
            fixture([w * s, y, w * (1 - j / 3) - 0.42], blue, 1.78 + 1.49 * h, 23.27, 0.029, 0.91);
      }
  }
  for (let y of [8.5, 8.71, 10.75, 11, 11.28, 13.17]) {
    let w = 0.33 + 2.58 * ((y - 1.12) / 12.05) ** 5;
    for (let j = 0; j < 26; j++)
      for (let s of [-1, 1]) {
        let f = w * (j / 13 - 1);
        for (let x of [
          [f, y, w * s - 0.42],
          [w * s, y, f - 0.42],
        ])
          if (y < 12 || abs(f) > 1.8) fixture(x, blue, 1.61 + 0.118 * y, 23.5, 0.037, 2);
      }
  }
  for (let s of [-1, 1])
    for (let j = 0; j < 61; j++) {
      let a = (pi * j) / 60;
      fixture([2.8 * cos(a), 13.15 - 1.39 * sin(a), s * 2.08 - 0.42], azure, 3, 23.6, 0.032, 1.65);
    }
  for (let i = 0; i < 80; i++) {
    let p = [bell() * 0.19, 1 + rand() * 11, bell() * 0.22];
    puff(p, 1.5, 0.4, 0.39, [0, 0.08, 0.24], 10, blue, 0.21);
  }
  // The same height ignites in pairs. The resulting ribs advance upwards.
  for (let wave of [2.23, 5.69, 9.17, 11.38, 15.55]) {
    let n = wave === 2.23 ? 35 : 31;
    for (let i = 0; i < n; i++) {
      let f = i / (n - 1),
        h = f * 10.73 + 1.36;
      let birth = wave + f * (wave < 4 ? 2.73 : 1.67);
      for (let j = 0; j < 6; j++) {
        let a = (tau * j) / 6 + pi / 2 + (wave > 8 && wave < 15 ? f * 2.41 : 0);
        let rad = 0.25 + 1.55 * f ** 4,
          reach = 3.27 + f * 0.53;
        let p = polar(a, rad, h),
          q = polar(a, rad + reach, h + 0.85 + 2.59 * f);
        let last = wave > 15;
        launch(p, q, birth, range(1.15, 1.51), last ? ivory : gold, {
          ash: gold,
          tail: last ? 1.65 : 1.01,
          rate: 78,
          light: j % 3 === 0 ? 0.4 : 0,
          power: 2.46,
          r: 0.024,
          flux: 1.61,
          filament: 16,
          smoke: 2,
        });
      }
    }
  }
  for (let s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      let c = [gold, ivory, amber][i],
        t = 17.66 + i * 0.57,
        x = s * (6.71 + 4.51 * i),
        p = [x, 13.92 - i * 3.92, -1.36];
      launch([x, 0.19, -1], p, t - 2.1, 2.1, ivory);
      bloom(p, t, 5.04 - i * 0.94, c, { n: 162, trail: 36, life: 3.52, tail: 1.11, drizzle: true });
    }
    fan(6 * s, 0, 6.54, 13, 4.76, 2.29, blue);
    fan(4 * s, 0, 17.74, 21, 5.48, 2.64, ivory);
  }
}
