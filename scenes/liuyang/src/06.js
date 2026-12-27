// 一船星河梦. Hull coordinates are local to the ship, bow pointing along +X.
const wideShot = [0, -0.09, 26.9, 3.1, 6.42, 0, 35, 0];
const airShot = [0, 0.58, 21, 18, 5.3, 0, 44, 0];
const path = [
  [0, -0.35, 29.4, 1.65, 5.45, -0.45, 35, 0],
  [2.7, -0.25, 27.3, 2.32, 6.02, -0.4, 35, -0.013],
  [5.1, -0.14, 25.3, 2.95, 6.21, -0.27, 35.5, -0.007],
  [7.6, 0.03, 24.85, 3.47, 6.33, -0.22, 35, 0.005],
  [9.7, 0.39, 19.9, 2.62, 6.35, 0.02, 42, 0.032],
  [11.4, 0.7, 10.65, 3.28, 6.43, 0.32, 62, 0.064],
  [12.6, 0.44, 6.48, 5.68, 7.56, -0.28, 78, 0.012],
  [13.45, -0.22, 5.61, 7.41, 7.56, 0.24, 79, -0.064],
  [14.45, -0.84, 9.08, 8.96, 7.47, 0.25, 68, -0.065],
  [15.5, -0.73, 16.44, 7.35, 6.65, 0.31, 49, -0.033],
  [17.2, -0.32, 24.15, 4.22, 6.47, 0.34, 37, 0.018],
  [19.6, -0.055, 26.34, 2.61, 6.33, 0.52, 35, 0.003],
  [22.35, 0.09, 27.3, 2.31, 6.21, 0.59, 35, -0.004],
  [24, 0.125, 28.4, 2.23, 6.15, 0.73, 35, 0],
];

function tone(t) {
  return (
    0.095 + 0.18 * smooth(2.3, 5.1, t) + 0.44 * smooth(14.1, 17.6, t) * (1 - smooth(20, 23.6, t))
  );
}
function exposure(t) {
  return (
    0.89 - 0.24 * smooth(10, 12.4, t) * (1 - smooth(13.8, 15.8, t)) - 0.08 * smooth(16.5, 18, t)
  );
}

function rig(t, p, id) {
  const [x, y, z] = p;
  const wave = 1.55 * t - 0.14;
  const heave = 0.205 * sin(wave) + 0.092 * sin(0.78 * wave - 1);
  const pitch = 0.036 * sin(wave - 0.68) + 0.021 * sin(0.9 * t);
  const bank = 0.068 * cos(1.41 * t + 0.52);
  const yaw = 0.122 * sin(0.43 * t - 0.8) - 0.05;
  // Cloth bellies and the free ends of pennants respond to the same travelling gust.
  let dz = 0,
    dy = 0,
    dx = 0;
  if (id === 2) {
    const u = p.u,
      v = p.v,
      f = sin(pi * u) * sin(pi * v);
    const w = sin(2.17 * t - 1.42 * x + 0.56 * y);
    dz = f * 0.21 * w;
    dx = f * 0.105 * w;
    dy = 0.025 * w * sin(pi * v);
  }
  if (id === 3) {
    const f = p.u;
    dz = 0.36 * f * sin(6.9 * t - f * 6.4 + 0.17 * x);
    dy = 0.145 * f * sin(6.9 * t - f * 6.4 + 0.17 * x + 0.8);
  }
  const h = y - 4.4 + dy,
    side = z + dz;
  const elevated = cos(bank) * h - sin(bank) * side;
  const breadth = cos(bank) * side + sin(bank) * h;
  const length = (x + dx) * cos(pitch) - elevated * sin(pitch);
  return [
    length * cos(yaw) + breadth * sin(yaw) + 0.101 * (t - 12),
    4.4 + heave + length * sin(pitch) + elevated * cos(pitch),
    breadth * cos(yaw) - length * sin(yaw) + 0.17 * cos(t * 0.64),
  ];
}

function show() {
  const scarlet = [1, 0.005, 0.009],
    cherry = [1, 0.012, 0.023],
    vermilion = [1, 0.054, 0.015];
  const glint = [1, 0.42, 0.09],
    pearl = [0.88, 0.94, 1],
    snow = [0.61, 0.81, 1];
  function bulb(p, c, r = 0.036, pow = 2.35, id = 1, offset = 0) {
    const first = 0.14 + (p[1] - 3.4) * 0.31 + 0.034 * (p[0] + 7) + offset + range(-0.075, 0.075);
    const last = 23.96 - 0.063 * (p[1] - 3) + rand() * 0.12;
    const q = p.slice(0, 3);
    if (id > 1) {
      q.u = p[3];
      q.v = p[4];
    }
    fixture(q, c, Math.max(0.015, first), Math.min(24, last), r, pow, id);
  }
  function thread(n, fn, c, r = 0.038, w = 2.6, id = 1, offset = 0) {
    for (let i = 0; i <= n; i++) bulb(fn(i / n), c, r, w, id, offset);
  }
  const deck = (x) =>
    4.44 + 0.55 * (x / 7) ** 2 + 0.55 * smooth(4.6, 7.3, x) + 0.14 * smooth(4.7, 6.65, -x);
  const beam = (x) => 1.41 * Math.pow(Math.max(0, sin((pi * (x + 6.65)) / 13.96)), 0.52);
  const body = (u, v, s) => {
    const x = mix(-5.5 - v * 1.15, 4.92 + 2.39 * v, u),
      b = sin(pi * u);
    return [
      x,
      mix(3.19 + 0.37 * (1 - b), deck(x), v),
      s * beam(x) * (0.08 + 0.92 * sqrt(v)) * Math.pow(b, 0.17),
    ];
  };
  // Keel, two curved gunwales and three-dimensional planking.
  for (let side of [-1, 1]) {
    for (let j = 0; j <= 6; j++) {
      const v = j / 6;
      thread(
        j === 6 ? 101 : 62,
        (u) => body(u, v, side),
        j === 6 ? vermilion : scarlet,
        j === 6 ? 0.045 : 0.033,
        j === 6 ? 3.1 : j === 0 ? 2.7 : 0.91,
      );
    }
    thread(92, (u) => add(body(u, 1, side), [0, 0.27, 0]), cherry, 0.036, 2.78);
    for (let i = 0; i < 35; i++) {
      let u = (i + 0.5) / 35;
      bulb(add(body(u, 1, side), [0, 0.13, 0]), scarlet, 0.029, 1.84);
      if (i % 2 === 1) bulb(body(u, 0.72, side), glint, 0.044, 2.62);
    }
    // Raised stern gallery with warm square cabin windows.
    thread(19, (u) => [-6.09 + 2.27 * u, 5.81 - 0.17 * u, side * 0.73], vermilion, 0.036, 2.57);
    thread(
      21,
      (u) => [-6.24 + 2.53 * u, 6.02 - 0.22 * u + 0.14 * cos(tau * u), side * 0.84],
      scarlet,
      0.042,
      2.92,
    );
    for (let i = 0; i < 6; i++) {
      const x = -5.99 + i * 0.39;
      thread(5, (u) => [x, mix(deck(x), 5.85, u), side * 0.7], cherry, 0.031, 1.62);
      if (i < 5) bulb([x + 0.193, 5.43, side * 0.7], glint, 0.047, 2.74);
    }
    thread(
      38,
      (u) => [mix(6.97, 3.65, u), mix(5.71, 10.45, u) - 0.26 * sin(pi * u), side * 0.15],
      cherry,
      0.03,
      1.64,
    );
    thread(
      38,
      (u) => [mix(-6.42, -3.47, u), mix(6.15, 11.02, u) - 0.23 * sin(pi * u), side * 0.13],
      cherry,
      0.03,
      1.53,
    );
  }
  thread(18, (u) => [6.1 + 1.76 * u, 5.19 + 0.97 * u, 0.0], vermilion, 0.041, 3.3);
  thread(11, (u) => [7.22 + 0.64 * u, 5.51 + 0.65 * u, 0.0], glint, 0.033, 1.8);
  // A separate spar and three curved courses on each mast, with a narrow
  // gap between tiers. Rigging and the sheet interiors are deliberately dim.
  const masts = [
    [-3.57, 11.43, 5.98, 2.91],
    [-0.07, 13.47, 4.94, 3.92],
    [3.64, 10.87, 5.25, 2.91],
  ];
  for (const [x, top, bottom, width] of masts) {
    const heel = deck(x),
      high = top - 0.79;
    thread(Math.round((top - heel) * 9), (u) => [x, mix(heel, top, u), 0], vermilion, 0.032, 2.15);
    for (let side of [-1, 1]) {
      thread(
        45,
        (u) => [x - 0.09 * sin(pi * u), mix(heel, high, u), side * mix(1.32, 0.02, u)],
        scarlet,
        0.025,
        1.08,
      );
    }
    for (let j = 0; j < 3; j++) {
      const low = mix(bottom, high, j / 3) + 0.071;
      const h = (high - bottom) / 3 - 0.15;
      const w = width * (1 - 0.13 * j),
        slope = 0.15;
      const patch = (u, v) => {
        const across = u - 0.5,
          arch = sin(pi * u),
          bulge = sin(pi * v);
        return [
          x + w * across * (1.0 - v * 0.133) + 0.4 * bulge + 0.13 * (1 - v),
          low + h * v - 0.17 * arch * (1 - 0.44 * v) + slope * across,
          0.11 + w * 0.32 * across + 0.73 * arch * bulge + 0.12 * arch + 0.12 * bulge,
          u,
          v,
        ];
      };
      const nx = Math.round(8.45 * w),
        ny = Math.round(h * 7.7);
      for (let r = 0; r <= ny; r++)
        for (let k = 0; k <= nx; k++) {
          const u = k / nx,
            v = r / ny;
          const edge = k === 0 || k === nx || r === 0 || r === ny;
          const pleat = k % 5 === 1;
          const shade = 0.73 + 0.26 * sin(u * 5.1 + v * 0.99 + 0.2 * j);
          if (!edge && !pleat && (r + k) % 2 === 1) continue;
          const col = edge ? cherry : scarlet;
          bulb(
            patch(u, v),
            col,
            edge ? 0.042 : pleat ? 0.035 : 0.032,
            edge ? 3.34 : (pleat ? 2.11 : 1.19) * shade,
            2,
            0.08,
          );
        }
      for (let side of [-1, 1]) {
        const tip = patch((side + 1) / 2, 1);
        thread(3, (u) => [tip[0] + side * u * 0.29, tip[1], tip[2]], vermilion, 0.031, 1.8);
      }
    }
    const reach = x < -0.5 ? 1.7 : x > 0.5 ? 1.48 : 2.24;
    for (let i = 0; i <= 18; i++) {
      const u = i / 18;
      for (let j = 0; j <= 4; j++) {
        let p = [
          x - u * reach,
          top - 0.235 + (0.25 - 0.5 * u * 0.32) * (j / 2 - 1) - 0.12 * u,
          0,
          u,
        ];
        bulb(p, j === 0 || j === 4 ? vermilion : scarlet, 0.036, 2.92, 3, 0.05);
      }
    }
    bulb([x, top + 0.062, 0], ivory, 0.054, 3.91);
    for (let t = 0.8; t < 23; t += 1.4) {
      const anchor = [x, 4.44, 0.62];
      lamp(anchor, t, vermilion, 0.86, 2.24, (a) => rig(t + a, anchor, 1));
    }
  }

  // A falling envelope of long-lived embers. Each leading grain travels on a
  // ballistic arc and sheds its own short, drag-limited spray of finer lights.
  function breaker(x, z, crest, radius, when, span, n, warm) {
    const p = [x, crest, z];
    const c = warm ? ivory : pearl;
    const horizon = when - 0.93;
    for (let s of [-1, 1])
      launch([x + s * 0.44, 0.11, z], p, horizon, 0.95, c, {
        rate: 49,
        power: 2.41,
        r: 0.022,
        smoke: 0.71,
        spread: 0.047,
        light: 0.37,
      });
    lamp(p, when, c, 2.47, span + 1.36);
    for (let j = 0; j < n; j++) {
      const a = j * 2.399963,
        t = when + rand() * span;
      const w = range(0.61, 1.09),
        dir = polar(a, 1, 0);
      const fall = range(1.93, 2.68),
        k = range(0.38, 0.75);
      const drift = scale(dir, (radius * w * k) / (1 - exp(-fall * k)));
      const vy = range(0.02, 0.87);
      const f = (1 - exp(-fall * k)) / k;
      const g = (k * (crest + vy * f)) / (fall - f);
      const hue = blend(warm ? gold : snow, c, range(0.16, 1));
      const origin = add(p, scatter(0.093));
      const head = comet(origin, [drift[0], vy, drift[2]], t, fall, hue, {
        r: range(0.013, 0.029),
        power: range(1.32, 3.11),
        k,
        g,
        tail: range(0.64, 1.11),
        rate: 31,
        ash: blend(hue, ivory, 0.21),
        flux: 1.29,
        spread: 0.076,
        carry: 0.1,
        smoke: 0.14,
      });
      if (j % 8 === 0) {
        const q = head(fall * 0.89);
        for (let i = 0; i < 9; i++)
          grain(
            q,
            [bell() * 0.6, -0.64 - rand() * 0.79, bell() * 0.47],
            t + fall * 0.89,
            range(0.4, 0.93),
            hue,
            0.014,
            range(1.4, 3.2),
            1.22,
            1.11,
            true,
          );
      }
    }
  }
  for (let j = 0; j < 7; j++) {
    const t = 0.08 + j * 0.28;
    for (let s of [-1, 1]) {
      const x = s * (0.85 + j * 1.56);
      comet([x, 0.13, 2.3], [s * 0.93, 2.2 + rand() * 1.37, -0.26], t, 1.86, snow, {
        rate: 77,
        tail: 1.1,
        k: 0.39,
        g: 2.5,
        spread: 0.063,
        power: 3.51,
        light: 0.32,
      });
    }
  }
  breaker(-1.1, 0.26, 3.69, 5.8, 2.13, 2.54, 252, false);
  for (let s of [-1, 1]) {
    breaker(s * 6.62, -0.8, 3.1, 4.25, 3.63, 2.87, 187, false);
    breaker(s * 11.7, -1.41, 3.58, 3.67, 5.69, 2.44, 169, true);
  }
  breaker(-0.23, 0.18, 3.53, 6.0, 5.72, 3.4, 369, true);
  for (let s of [-1, 1]) {
    breaker(s * 5.66, 1.4, 3.48, 4.3, 8.16, 3.34, 229, false);
    breaker(s * 11.91, -2.8, 3.57, 5.4, 10.82, 3.4, 199, false);
  }
  breaker(0.06, 0.45, 3.47, 5.1, 10.09, 4.24, 272, true);
  for (let s of [-1, 1]) {
    breaker(s * 6.78, -0.51, 3.39, 5.24, 13.21, 3.68, 228, true);
    breaker(s * 10.54, -3.28, 4.41, 5.08, 15.21, 3.92, 309, false);
    breaker(s * 6.68, 1.89, 3.25, 4.72, 16.62, 3.3, 271, true);
    breaker(s * 13.25, 2.41, 2.27, 3.74, 17.41, 2.68, 207, true);
  }
  breaker(0.57, 0, 3.74, 6.2, 14.4, 3.64, 394, false);
  breaker(0.74, 1.16, 3.46, 5.6, 17.86, 2.72, 362, true);
  // The last, quieter bow wave follows the moving keel until the hull fades.
  breaker(0.98, -0.44, 3.23, 5.5, 19.79, 1.91, 173, false);
  for (let s of [-1, 1]) {
    breaker(s * 6.64 + 1, -0.67, 2.86, 3.98, 19.5, 1.93, 124, true);
    breaker(s * 12.76, -2.82, 3.86, 4.67, 16.14, 2.06, 154, true);
  }
  // Lower lines of spray moving forward from bow and stern.
  for (let row = 0; row < 4; row++) {
    const t = [4.76, 8.61, 12.24, 16.71][row];
    for (let i = 0; i < 94; i++) {
      const x = range(-12.5, 13),
        a = t + rand() * (row === 3 ? 3.74 : 2.62);
      const z = range(2.1, 4.76),
        v = 1.36 + rand() ** 1.6 * 1.46;
      comet([x, 0.21, z], [0.7 * sin(x * 1.6) - 0.59, v, 0.12], a, 1.57, row % 2 ? ivory : snow, {
        r: 0.017,
        power: 1.64,
        k: 0.37,
        g: 2.8,
        rate: 24,
        tail: 0.64,
        flux: 0.92,
        spread: 0.15,
        carry: 0.16,
      });
    }
  }
}
