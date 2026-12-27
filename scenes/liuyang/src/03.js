// The whale and the canopy come from two passages of the same evening.
const wideShot = [0, 0, 36, 0.66, 7.1, 0, 29, 0],
  airShot = [0, 0.38, 26, 23, 8.5, 0, 41, 0];
const path = [
  [0, -0.26, 31, 0.73, 5.6, 0, 31, 0],
  [4, -0.09, 27, 2, 6.95, 0, 32, 0],
  [7, 0.11, 25.6, 3.55, 8.25, 0, 33, 0.008],
  [9, 0.35, 21, 5, 9.59, -0.41, 39, -0.028],
  [11.5, 0.45, 10, 7.2, 11, -0.48, 63, -0.073],
  [13.4, 0.1, 3.48, 6.44, 9.6, 0.12, 85, 0.035],
  [15.2, -0.36, 9.81, 1.73, 8.7, 0.27, 61, 0.053],
  [18, -0.2, 25, 1.17, 8.61, 0, 39, 0],
  [21, 0.016, 32, 0.86, 7.58, 0, 32, 0],
  [24, 0.14, 35, 0.86, 7.21, 0, 30.7, 0],
];
const tone = (t) => 0.021,
  exposure = (t) => 0.97;
function rig(t, p, id) {
  return id === 1 ? swim(t, p) : p;
}
function show() {
  whale();
  for (let i = 0; i < 1284; i++) {
    let r = sqrt((i + 0.4) / 1284),
      a = i * 2.39996;
    let p = [
      12.7 * r * cos(a),
      13 + 0.53 * sin(a * 3 + r * 3) * r + 0.47 * bell(),
      8.4 * r * sin(a),
    ];
    let col = blend(blue, ice, rand() ** 2 * 0.85);
    fixture(
      p,
      col,
      range(1.55, 3.64) + r * 0.71,
      range(22.37, 24.02),
      range(0.033, 0.062),
      range(1.85, 4.4),
    );
    if (i % 12 === 0) puff(p, 4, 0.78, 0.33, scatter(0.14), 14);
    if (i % 94 === 0) lamp(p, 3.4, blue, 1.42, 17);
  }
  for (let i = 0; i < 455; i++) {
    let a = i * 2.39996,
      r = sqrt(rand());
    let p = [12.21 * r * cos(a), 13 + 0.4 * bell(), 7.6 * r * sin(a)];
    let t = i < 81 ? range(6.74, 11.8) : i < 149 ? range(11.8, 15.23) : range(15.23, 19.5);
    let c = blend(white, ivory, rand());
    puff(p, t, 0.25, 0.57, scatter(0.27), 3.33);
    comet(p, [bell() * 0.45, -range(0.22, 0.86), bell() * 0.35], t, range(2.53, 4.47), c, {
      r: range(0.028, 0.052),
      power: range(3, 7),
      k: 0.32,
      rate: 51,
      tail: 0.83,
      flux: 1.08,
      ash: pick([ivory, gold, ice]),
      light: 0.46,
      smoke: 2.2,
      spread: 0.095,
    });
  }
  for (let i = 0; i < 4; i++) {
    let t = 10.72 + i * 0.58;
    comet([0.63 - i * 0.53, 13, 1.65 + i * 0.57], [0.1, -0.62, 0.035], t, 4.36, white, {
      r: 0.059,
      power: 6,
      rate: 207,
      tail: 1.24,
      ash: ivory,
      smoke: 7,
      light: 1.6,
      spread: 0.17,
    });
  }
  for (let s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      let p = [s * (9 + 3 * j), 3 + j * 0.5, -7];
      let t = 17.12 + 0.39 * j;
      launch([s * 10, 0.2, -7], p, t - 1.2, 1.2, blue);
      bloom(p, t, 2.36, blue, { n: 85, core: ice, trail: 10, life: 2.23, flux: 0.69 });
    }
}
