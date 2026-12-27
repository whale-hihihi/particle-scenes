// Pulsing centre, rotating crust and a descending curtain set on an equatorial disc.
const wideShot = [0, 0, 37, 0.6, 7.72, 0, 28, 0],
  airShot = [0, 0.76, 24, 22, 8, 0, 36, 0];
const path = [
  [0, -0.31, 33, 0.52, 5.79, 0, 28, 0],
  [4.5, 0.03, 30, 2.3, 8, 0, 30, 0],
  [8.6, 0.19, 29, 3.36, 8.45, 0, 31, 0],
  [10.6, 0.46, 19, 6.68, 9.18, 0.2, 43, 0.05],
  [12.21, 0.87, 8.37, 9.91, 10.17, 0.62, 69, 0.094],
  [13.41, 1.36, 2.73, 10.3, 9.6, 0.82, 90, 0.024],
  [14.64, 2.19, 6.81, 12, 10, -0.11, 76, -0.11],
  [16.61, 2.84, 22.42, 16.76, 9, 0, 42, -0.08],
  [19.11, 3.13, 31.3, 6.35, 8.3, 0, 31, 0],
  [21.28, 3.3, 34, 0.71, 7.44, 0, 30, 0],
  [24, 3.49, 38, 0.72, 7.12, 0, 29, 0],
];
const pulse = (t) =>
  exp(-1 * ((((t * 1.03) % 1) - 0.17) / 0.089) ** 2) +
  0.42 * exp(-1 * ((((t * 1.03) % 1) - 0.43) / 0.072) ** 2);
const tone = (t) => 0.18 + 0.61 * smooth(10, 17, t),
  exposure = (t) => 0.81 - 0.27 * smooth(11, 13, t) * (1 - smooth(14, 16, t));
function rig(t, p, id) {
  let beat = pulse(t),
    a = t * (id === 2 ? -0.224 : 0.168);
  let f =
    id === 1
      ? 0.28 + 0.72 * smooth(1.39, 4.87, t) + 0.021 * beat
      : id === 3
        ? 0.76 + 0.24 * beat
        : 1;
  return [
    f * (cos(a) * p[0] + sin(a) * p[2]),
    9.44 + p[1] * f,
    f * (cos(a) * p[2] - sin(a) * p[0]),
    id === 3 ? 0.64 + 2.36 * beat : 0.86 + 0.32 * beat,
  ];
}
function show() {
  for (let i = 0; i < 519; i++) {
    let u = i / 518,
      a = u * 5.8 * tau;
    let p = polar(a, 4.6 * u ** 1.46, 0.45 + 8.98 * u);
    fixture(p, blend(blue, ivory, u), 0.02 + 3 * u, 23.5, 0.039, 2.1);
    if (i % 43 === 0) lamp(p, 3 * u, blue, 1, 2);
  }
  // Approximate continental masses with overlapping longitude / latitude patches.
  let land = [
    [0.05, 0.17, 0.53, 0.65],
    [0.17, -0.29, 0.21, 0.32],
    [-0.16, 0.68, 0.32, 0.25],
    [0.78, 0.85, 0.86, 0.4],
    [1.47, 0.71, 0.79, 0.44],
    [1.01, 0.41, 0.54, 0.32],
    [1.12, 0.22, 0.21, 0.31],
    [1.94, -0.44, 0.34, 0.23],
    [-1.94, 0.89, 0.79, 0.39],
    [-1.7, 0.54, 0.43, 0.28],
    [-1.19, 0.04, 0.42, 0.35],
    [-1.13, -0.39, 0.19, 0.45],
    [-0.76, 1.19, 0.27, 0.24],
  ];
  for (let i = 0; i < 2048; i++) {
    let d = sphere(i, 2048),
      lon = Math.atan2(d[0], d[2]),
      lat = Math.asin(d[1]);
    let coast = land.some(
      ([x, y, r, h]) => ((x - lon) / r) ** 2 + ((y - lat) / h) ** 2 < 1 + 0.17 * bell(),
    );
    let c = coast ? blend(ice, ivory, 0.64) : blend(blue, azure, 0.29 * rand());
    fixture(
      scale(d, 3.91),
      c,
      2.04 + 1.79 * rand(),
      range(22.64, 23.98),
      coast ? 0.052 : 0.04,
      coast ? 3.12 : 2.29,
      1,
    );
  }
  for (let i = 0; i < 399; i++) {
    let p = scale(sphere(i, 399), 1.34 * sqrt(rand()));
    fixture(p, pick([ruby, ruby, amber, rose]), range(2, 3.9), 23.73, 0.051, 2, 3);
  }
  for (let t = 3; t < 23; t += 0.971) lamp([0, 9.44, 0], t, ruby, 3, 0.7);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 270; i++) {
      let a = (i * tau) / 270,
        r = 10 + j * 0.46;
      fixture(
        polar(a, r, 0.13 * sin(3 * a + j * 0.17)),
        blend(ivory, amber, j * 0.32),
        4.16 + abs(a - pi) * 0.49 + j * 0.19,
        range(21.73, 23.32),
        0.04,
        2.32,
        2,
      );
    }
  for (let i = 0; i < 123; i++) {
    let a = (tau * i) / 123,
      p = polar(a, 10.44, 9.48);
    for (let t of [6.64, 11.03, 16.31, 17.9]) {
      let start = t + 0.2 * rand() + 0.31 * sin(a * 3);
      curtain(p, start, t === 16.31 ? 4 : 2, 2.66, pick([amber, amber, gold]), {
        density: 29,
        span: 1.14,
        velocity: 0.86,
        tail: 1.24,
        filament: 16,
        ash: amber,
        flux: 2.41,
      });
      if (i % 12 === 0) lamp(p, start, amber, 2.76, 3.35);
    }
  }
  for (let i = 0; i < 8; i++)
    bloom(polar((i * pi) / 4, 7.1, 1.75), 18.4 + (i % 2) * 0.49, 1.94, amber, {
      n: 74,
      life: 2.39,
      trail: 16,
    });
}
