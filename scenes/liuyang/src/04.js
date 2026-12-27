// Colour resides in slowly moving smoke. White pearls and falling silver
// willows keep the edges lit for a few seconds after the launch.
const wideShot = [0, 0, 39, 1.4, 6.5, 0, 26, 0],
  airShot = [0, 0.55, 24, 23, 8, 0, 42, 0];
const path = [
  [0, 0.12, 36, 0.73, 4.7, 0, 27, 0],
  [4, 0.021, 33, 0.71, 6.7, 0, 28, 0],
  [7.1, -0.112, 32, 1.66, 7.5, 0, 30.4, 0],
  [9.6, -0.32, 27.6, 4.4, 8.8, 0.38, 36, 0.023],
  [11.6, -0.71, 15.8, 7.8, 10, 1.1, 52, 0.06],
  [13, -1.1, 9.6, 8.2, 7.46, 1.3, 75, 0.052],
  [14.4, -1.56, 8.1, 12, 8.4, 0.61, 75, -0.023],
  [16.86, -2.71, 28, 8.4, 8.8, 0, 36, -0.04],
  [19.55, -3.18, 33, 1.62, 6.77, 0, 29.5, 0],
  [24, -3.41, 39, 0.96, 6.33, 0, 27, 0],
];
const tone = (t) => 0.18 + 0.29 * smooth(3, 7, t),
  exposure = (t) => 0.79 - 0.18 * smooth(10.5, 12, t) * (1 - smooth(14, 16, t));
function show() {
  const colors = [
    [0.94, 0.014, 0.043],
    [1, 0.34, 0.008],
    [1, 0.79, 0.009],
    [0.043, 0.93, 0.28],
    [0.012, 0.61, 1],
    [0.18, 0.043, 1],
    [0.97, 0.028, 0.39],
  ];
  // Samples on an oblate dome, making a low, irregular canopy above the valley.
  for (let w = 0; w < 3; w++) {
    let when = [3.94, 9.62, 16.13][w],
      N = [26, 20, 33][w];
    for (let i = 0; i < N; i++) {
      let a = 2.39996 * i + w * 0.7,
        r = sqrt((i + 0.3) / N);
      let p = [10.86 * r * sin(a), 10.73 - 2.46 * r * r + bell() * 0.99, 5.69 * r * cos(a)];
      let t = when + 0.44 * rand() + 0.36 * r;
      let c = colors[(Math.floor((p[0] + 12) / 3.39) + w + Math.floor(rand() * 1.6)) % 7];
      let origin = [p[0] * 0.77, 0.12, p[2] * 0.6];
      launch(origin, p, t - 2.6, 2.61, ivory, {
        power: 3.5,
        ash: gold,
        rate: 62,
        tail: 1.14,
        filament: 11,
      });
      flash(p, t, white, 1.41);
      for (let j = 0; j < 13; j++) {
        let vel = add(scale(sphere(j, 13), range(0.49, 2.2)), [p[0] * 0.056, 0.03, 0]);
        puff(
          add(p, scatter(0.54)),
          t + 0.09 * rand(),
          range(0.42, 0.96),
          range(0.55, 1.05),
          vel,
          range(4.9, 7.4),
          c,
          range(0.29, 0.61),
        );
      }
      for (let j = 0; j < 7; j++) {
        let q = add(p, scatter(1.71)),
          start = t + j * 0.48 + rand() * 0.41;
        lamp(q, start, white, 1.54, 0.64);
        grain(q, [0.13, -0.28, 0.1], start, 0.195, white, 0.073, 6, 0.84, 0.47);
      }
      // The long arcs open outwards first, then bend down with gravity.
      let s = sin(a),
        v = cos(a);
      for (let j = 0; j < 9; j++) {
        let vel = [
          s * (0.68 + 1.48 * r) + bell() * 0.39,
          1.01 + bell() * 0.54,
          v * (1.62 + 0.69 * r) + bell() * 0.38,
        ];
        comet(p, vel, t + 0.14 * rand(), range(3.82, 4.73), blend(ivory, white, rand()), {
          k: 0.32,
          g: 2.04,
          r: 0.025,
          power: 2.45,
          rate: 72,
          spread: 0.111,
          flux: 2.45,
          tail: 1.95,
          carry: 0.22,
          filament: 31,
          ash: pick([ivory, gold, ivory, white]),
        });
      }
    }
  }
  for (let s of [-1, 1]) {
    fan(s * 5, 0, 0.31, 17, 4, 2.69, jade, { sweep: 0.44, ash: ivory });
    fan(s * 7, 0, 15.2, 15, 4.8, 2.39, rose, { sweep: 0.16, ash: gold });
    fan(s * 5, 0, 18.8, 19, 3.9, 2.79, ivory, { sweep: 0.21, ash: gold });
  }
}
