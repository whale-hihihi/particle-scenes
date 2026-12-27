// A continuous, changing horizon. A fast tracking pass goes between two
// ranks of crossing comets, then reveals a second level of gold crowns.
const wideShot = [0, 0, 46, 0.73, 8.3, 0, 26.6, 0],
  airShot = [0, 0.47, 30, 23, 8, 0, 43, 0];
const path = [
  [0, 0.17, 37, 0.65, 4.2, 0, 26, 0],
  [3, 0.09, 36, 1.23, 5.3, 0, 29, 0],
  [6.4, -0.02, 38.2, 1.16, 7.31, 0, 28, 0],
  [9.4, -0.27, 32.6, 3.8, 7.52, 0.16, 31.9, -0.021],
  [11.2, -0.91, 21.53, 5.69, 5.41, -0.45, 47, -0.074],
  [12.36, -1.32, 14.07, 4.16, 4.38, 0.27, 64, -0.044],
  [13.75, -1.61, 5.41, 3.61, 4.51, 0.6, 78, 0.061],
  [15.08, -2.01, 10.46, 7.29, 5.6, 0.23, 71, 0.074],
  [16.54, -2.73, 30, 8.93, 7.11, 0, 40, 0.033],
  [18.57, -3.068, 45.25, 4.27, 8.92, 0, 27.84, 0.006],
  [21, -3.17, 48, 1.4, 8.8, 0, 26.61, 0],
  [24, -3.23, 49, 1.16, 7.72, 0, 26.9, 0],
];
const tone = (t) => 0.81,
  exposure = (t) =>
    0.77 - 0.21 * smooth(10.58, 12, t) * (1 - smooth(14.5, 16, t)) - 0.15 * smooth(16, 18, t);
function show() {
  const red = [1, 0.009, 0.006];
  // Four beats, then two answering groups at the opposite edge.
  for (let j = 0; j < 11; j++) {
    let x = (j - 5) * 2.85,
      b = 0.19 + abs(j - 5) * 0.21;
    fan(x, 0, b, 9, 3.75 + 0.86 * cos(x), 2.41, j % 2 ? red : gold, {
      life: 1.52,
      sweep: 0.21,
      tail: 0.93,
      rate: 46,
      ash: gold,
    });
    fan(x, 1, 4.21 + abs(j - 5) * 0.072, 9, 3.14, 2.51, ivory, {
      life: 1.42,
      sweep: 0.13,
      tail: 1.09,
      rate: 38,
    });
  }
  function shell(p, t, size, c, n = 108, L = 2.72, extra = {}) {
    launch([p[0], 0.19, p[2]], p, t - 2.16, 2.16, red, { ash: gold, tail: 1.13, rate: 72 });
    bloom(p, t, size, c, { n, life: L, trail: 24, tail: 1.29, flux: 2.04, ...extra });
  }
  for (let j = -2; j <= 2; j++) {
    let x = j * 6;
    shell(
      [x, 11.49 - abs(j) * 1.4, -2],
      4.09 + abs(j) * 0.32,
      4.41 - abs(j) * 0.64,
      j % 2 === 0 ? red : gold,
      112,
      3.71,
      { drizzle: true },
    );
    shell([x + 1, 6.02 + 0.92 * cos(j), 2], 7.11 + (2 - abs(j)) * 0.39, 2.5, amber, 71, 2.79);
  }
  // Simultaneous ranks have offset arches. Viewed along X they form a tunnel.
  for (let k = 0; k < 8; k++) {
    let b = 7.2 + k * 1.11;
    for (let j = 0; j <= 16; j++)
      for (let s of [-1, 1]) {
        let x = j * 1.94 - 15.52;
        let p = [x, 0.24, s * (2.61 + rand())];
        let time = b + 0.13 * sin(j * 1.41 - k * 0.97) + rand() * 0.078;
        for (let m = 0; m < 4; m++) {
          let h = 3.6 + 1.26 * cos(j + k * 0.62) + m * 0.63;
          let v = [(k % 2 ? 1 : -1) * range(2.1, 3.96), h, -s * (1.05 + m * 0.38)];
          let c = m % 2 ? red : gold;
          comet(p, v, time + 0.029 * m, 2.26, c, {
            rate: 28,
            k: 0.32,
            g: 2.78,
            r: 0.028,
            power: 2.36,
            tail: 0.89,
            ash: c,
            flux: 2.01,
            filament: 14,
            smoke: 0.59,
          });
        }
        if (j % 3 === 0) lamp([x, 2.74, p[2]], time + 0.35, k % 2 ? amber : red, 1.66, 1.69);
      }
  }
  for (let s of [-1, 1])
    for (let i = 0; i < 3; i++)
      shell([s * (5.84 + i * 4.34), 9 - i, 3], 10.26 - i * 0.22, 3.05, gold, 73, 2.74);
  // An oblique second canopy is visible when looking down the line of fire.
  for (let s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      shell(
        [s * (6.78 + i * 4.44), 8.3 + 0.72 * i, 3.55 * s],
        12.87 + 0.83 * i,
        3.32,
        i === 1 ? gold : red,
        79,
        3.53,
        { trail: 16, tail: 1.33 },
      );
      fan(s * (3 + i * 5), 1.31, 19.74 + i * 0.13, 17, 4.2, 2.58, amber, {
        life: 1.57,
        rate: 39,
        ash: gold,
        tail: 1.53,
      });
    }
  }
  // Broad D-shaped lower fan, red inner chrysanthemums, and a gold willow crown.
  for (let i = -4; i <= 4; i++) {
    let x = i * 3.76;
    fan(x, 1, 15.54 + 0.028 * abs(i), 15, 4.58, 2.8, red, { life: 1.62, rate: 47, ash: amber });
    fan(x, -1, 17.98, 17, 5.04 - abs(i) * 0.33, 2.75, gold, {
      life: 1.84,
      rate: 48,
      ash: gold,
      tail: 1.44,
    });
    shell([x, 4.43 + (i % 2 === 0 ? 0 : 1.24), 2], 17.18 + 0.076 * abs(i), 2.17, red, 64, 2.67, {
      trail: 11,
    });
  }
  for (let i = -2; i <= 2; i++) {
    let p = [i * 7.05, 13.62 - abs(i) * 2.18, 0.2],
      t = 17.98 + abs(i) * 0.27;
    let r = 6.94 - abs(i) * 0.79;
    shell(p, t, r, gold, 174, 4.46, {
      g: 1.52,
      k: 0.54,
      fall: 1.29,
      trail: 37,
      tail: 1.64,
      drizzle: true,
      core: ivory,
    });
    bloom(p, t + 0.26, r * 0.55, red, { n: 153, life: 3.22, trail: 12, flux: 1.6 });
    // Clusters of pearls light up in a ring around each crown.
    for (let h = 0; h < 29; h++) {
      let a = (h * tau) / 29,
        q = point(a, r * 0.85, p[1] - 0.8, p[2] + sin(2 * a));
      q[0] += p[0];
      let b = t + 1.24 + rand() * 0.52,
        c = h % 2 ? ivory : red;
      for (let j = 0; j < 27; j++)
        grain(q, scale(sphere(j, 27), 1.17), b, range(1.32, 2.24), c, 0.025, 3.5, 0.73, 1.31);
    }
  }
}
