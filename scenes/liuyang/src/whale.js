// All landmarks are modelled on the same spine. The head faces local -X.
function whale() {
  const blue = [0.013, 0.135, 0.91],
    ice = [0.1, 0.68, 1],
    pearl = [0.83, 0.98, 1];
  const tint = (a, b, u) => a.map((v, i) => mix(v, b[i], clamp(u)));
  function point(p, color, r = 0.041, intensity = 2.2) {
    const f = clamp((p[0] + 6) / 12.6);
    const birth = clamp(0.02 + 1.24 * f + range(-0.13, 0.49), 0, 1.8);
    const death = clamp(9.08 + 0.64 * f + range(-0.11, 0.28), 9, 10);
    fixture([p[0], 5 + p[1], p[2]], color, birth, death, r, intensity, 1);
  }
  // Cross sections of the rostrum, lower jaw, shoulder and tail stock.
  // Values in each row are X, height of centre, vertical radius and half-width.
  const hull = [
    [-5.93, 0.23, 0.009, 0.018],
    [-5.77, 0.23, 0.59, 0.68],
    [-5.42, 0.19, 0.92, 1.05],
    [-4.7, 0.12, 1.2, 1.32],
    [-3.68, 0.07, 1.38, 1.43],
    [-2.35, 0.04, 1.48, 1.46],
    [-1.17, 0.04, 1.44, 1.34],
    [0.3, 0.055, 1.23, 1.12],
    [1.66, 0.07, 0.94, 0.83],
    [2.75, 0.035, 0.69, 0.53],
    [3.83, 0, 0.42, 0.31],
    [4.75, 0, 0.28, 0.22],
    [5.27, 0, 0.14, 0.16],
  ];
  function section(x) {
    let i = 0;
    while (i < hull.length - 2 && x > hull[i + 1][0]) i++;
    const a = hull[i],
      b = hull[i + 1],
      p = hull[Math.max(i - 1, 0)],
      q = hull[Math.min(i + 2, hull.length - 1)];
    const d = b[0] - a[0],
      u = clamp((x - a[0]) / d);
    return [1, 2, 3].map(
      (k) =>
        mix(a[k], b[k], u * u * (3 - 2 * u)) +
        d *
          u *
          (1 - u) *
          (((b[k] - p[k]) / (b[0] - p[0])) * (1 - u) - ((q[k] - a[k]) / (q[0] - a[0])) * u),
    );
  }
  function shell(x, angle) {
    const [height, ry, rz] = section(x);
    return [x, height + ry * sin(angle), rz * cos(angle)];
  }
  // Stagger the lights on neighbouring ribs to keep the silhouette round.
  for (let i = 0; i < 51; i++) {
    const u = (i + 0.32) / 51,
      x = -5.93 + 11.2 * u ** 1.19;
    const [height, ry, rz] = section(x);
    const n = Math.max(5, Math.round(21.5 * sqrt(ry * rz)));
    for (let j = 0; j < n; j++) {
      const a = (tau * (j + 0.5 * (i % 2))) / n,
        v = sin(a);
      if (x < -0.42 && v < -0.34) continue; // reserved for the longitudinal throat grooves
      if (abs(x + 3.23) < 0.31 && abs(v + 0.075) < 0.167) continue;
      let color = tint(blue, ice, 0.08 + 0.53 * (1 - v) + 0.15 * sin(7 * a + x));
      color = tint(color, pearl, 0.83 * smooth(0.42, 0.92, -v) + 0.52 * smooth(4.15, 5.93, -x));
      point([x, height + ry * v, rz * cos(a)], color, range(0.035, 0.044), range(1.52, 2.43));
    }
  }
  // Alternating pearl-white and blue-grey pleats under the mouth.
  for (let j = -6; j <= 6; j++) {
    const f = j / 6;
    for (let i = 0; i < 24; i++) {
      const t = i / 23,
        x = mix(-5.79, -0.35 - 0.18 * abs(f), t);
      const a = -pi / 2 + 1.19 * f * (0.74 + 0.26 * sin(pi * t));
      point(
        shell(x, a),
        tint(ice, pearl, 0.62 + 0.3 * cos(j * pi)),
        0.038,
        j % 2 === 0 ? 2.68 : 1.61,
      );
    }
  }
  for (const sign of [-1, 1]) {
    // A bowed jawline runs from the tip of the snout to the dark eye socket.
    for (let j = 0; j < 21; j++) {
      const t = j / 20,
        x = mix(-5.925, -3.42, t),
        a = 0.02 - 0.17 * t - 0.15 * sin(t * pi);
      const p = shell(x, a);
      p[2] *= sign * 1.009;
      point(p, pearl, 0.046, 3.23);
    }
    const eye = shell(-3.23, -0.067);
    eye[2] *= sign * 1.03;
    point(eye, [1, 0.91, 0.64], 0.055, 4);
    // Swept pectorals. Chord narrows outboard, with a recurved tip.
    for (let i = 0; i < 17; i++) {
      const u = i / 16,
        x = -2.79 + 1.92 * u + 0.41 * u * u;
      const y = -0.39 - 1.78 * sin(u * 1.42) + 0.14 * u ** 5,
        z = sign * (1.3 + 1.58 * u);
      const chord = (0.41 + 0.24 * sin(pi * u)) * (1 - u ** 1.67);
      const n = i === 16 ? 1 : 5;
      for (let j = 0; j < n; j++) {
        const v = n === 1 ? 0 : (2 * j) / (n - 1) - 1;
        point(
          [x + v * chord, y + 0.2 * v * chord + 0.09 * (1 - v * v), z],
          tint(blue, j === 0 ? pearl : ice, j === 0 ? 0.86 : 0.18 + 0.47 * u),
          j === 0 ? 0.045 : 0.037,
          j === 0 ? 2.95 : 1.88,
        );
      }
    }
    // Broad, swept flukes with a deep central notch and a visible trailing edge.
    for (let i = 0; i <= 20; i++) {
      const u = i / 20,
        z = sign * (0.046 + 2.04 * u);
      const leading = 4.36 + 0.3 * u + 1.41 * u * u;
      const trailing = 5.33 + 0.47 * sin(pi * u) + 0.74 * u;
      const n = Math.max(1, Math.round(6.2 * (trailing - leading)));
      for (let j = 0; j < n; j++) {
        const v = n > 1 ? j / (n - 1) : 0.5;
        const x = mix(leading, trailing, v);
        const y = 0.16 * sin(u * pi) - 0.29 * u * u + 0.13 * sin(v * pi) * (1 - u);
        const edge = j === 0 || j === n - 1;
        point(
          [x, y, z],
          tint(blue, ice, edge ? 0.92 : 0.13 + 0.42 * u),
          edge ? 0.045 : 0.038,
          edge ? 2.72 : 1.82,
        );
      }
    }
  }
  // Short, falcate dorsal fin on the rear third of the back.
  for (let j = 0; j <= 6; j++) {
    const u = j / 6;
    for (let k = 0; k <= 6 - j; k++) {
      const x = 1.56 + 0.95 * u + (0.91 * k) / 6;
      const [h, ry] = section(x);
      point([x, h + ry + 0.62 * u, 0], tint(blue, ice, 0.26 + 0.5 * u), 0.037, 1.96);
    }
  }
}

function swim(t, p) {
  const x = p[0],
    y = p[1] - 5,
    z = p[2],
    rise = smooth(7, 9.95, t);
  // Integrate the tangent rather than displacing the body as a flat wave.
  // A small cache serves every light and keeps arbitrary time seeks deterministic.
  const step = 0.0625;
  if (!swim.pose || swim.pose.t !== t) {
    const line = [[0, 0, 0]];
    let a = 0,
      b = 0;
    for (let i = 1; i <= 104; i++) {
      const s = i * step;
      const bend = smooth(0.05, 4.81, s);
      const phase = t * 2.88 - 0.77 * s;
      const angle =
        bend * (0.67 * sin(phase) - 0.32 * rise) - 0.23 * smooth(4.44, 5.44, s) * cos(phase);
      const avg = 0.5 * (line[i - 1][2] + angle);
      a += step * cos(avg);
      b += step * sin(avg);
      line.push([a, b, angle]);
    }
    const pitch = 0.19 + 0.038 * t + 0.068 * sin(0.89 * t - 0.54) + 0.44 * rise;
    const yaw = 0.2 * sin(0.71 * t - 0.92) + 0.09;
    swim.pose = { t, line, cp: cos(pitch), sp: sin(pitch), cy: cos(yaw), sy: sin(yaw) };
  }
  const { line, cp, sp, cy, sy } = swim.pose;
  const tail = smooth(2.55, 4.64, x),
    flipper = (1 - tail) * smooth(1.35, 2.91, abs(z));
  const roll = 0.21 + 0.09 * sin(t * 1.21) + tail * (0.5 + 0.13 * sin(2.88 * t - 2.9));
  const Y = y * cos(roll) + z * sin(roll) + 0.33 * flipper * sin(1.8 * t + 0.25);
  const Z = z * cos(roll) - y * sin(roll);
  let X = x,
    H = Y;
  if (x > 0) {
    const f = x / step,
      i = Math.floor(f),
      l = line[i],
      r = line[i + 1];
    const ang = mix(l[2], r[2], f - i);
    X = mix(l[0], r[0], f - i) - Y * sin(ang);
    H = mix(l[1], r[1], f - i) + Y * cos(ang);
  }
  const forward = X * cp + H * sp;
  return [
    forward * cy + Z * sy + 0.83 - 0.158 * t - 0.43 * rise,
    4.54 + 0.105 * t + 0.15 * sin(1.3 * t) + 1.34 * rise - X * sp + H * cp,
    Z * cy - forward * sy + 0.44 * sin(0.56 * t),
  ];
}
