// A separately switchable Chinese dragon made of light points. Each sample
// is in the local frame of a vertebra, so fins, limbs and whiskers move together.
const dragonVS =
  globals +
  `
layout(location=0) in vec4 point;
layout(location=1) in vec4 tint;
out vec3 color;
out vec3 optics;
void main(){
 vec3 v=view(point.xyz);
 if(v.z<.2){hide();return;}
 float w=clamp(focal/v.z*point.w,.72,13.);
 gl_PointSize=clamp(w*5.78,3.,74.);
 gl_Position=project(v);
 float scint=.91+.09*sin(3.*t+point.x*3.);
 color=tint.rgb*tint.w*.82*scint*dragonOpacity*clamp(.81*w*w,.23,1.);
 optics=vec3(.034,.044,0.);
}
`;
const dragonPoints = [],
  rig = [];
const ruddy = [1, 0.012, 0.001],
  fireRed = [1, 0.04, 0.001],
  honey = [1, 0.235, 0.008],
  amber = [1, 0.48, 0.085],
  pearl = [1, 0.92, 0.62];
function lamp(u, x, y, z, hue, px = 0.044, gain = 2.6, osc = 0) {
  const bone = Math.round(u * 144);
  rig.push({ bone, x, y, z, osc });
  dragonPoints.push(0, 0, 0, px, ...hue, gain);
}
function line(u, coords, hue, step = 0.13, w = 0.044, gain = 2.35, osc = 0) {
  for (let i = 1; i < coords.length; i++) {
    let a = coords[i - 1],
      b = coords[i],
      n = Math.ceil(Math.hypot(...sub(a, b)) / step);
    for (let j = 0; j < n; j++) {
      let p = a.map((v, k) => mix(v, b[k], j / n));
      lamp(u, ...p, hue, w, gain, osc);
    }
  }
  lamp(u, ...coords.at(-1), hue, w, gain, osc);
}
function sculpture() {
  // Gold spine, vermilion flank and a tapering lantern-like tuft.
  for (let j = 1; j <= 97; j++) {
    let u = j / 97,
      r = (0.48 + 0.066 * sin(9 * u)) * (1 - 0.76 * u * u);
    for (let k = 0; k < 8; k++) {
      let a = (k * tau) / 8 + 0.12 * sin(j * 0.71);
      let col = k === 0 ? amber : k === 4 ? honey : k === 1 || k === 7 ? ruddy : fireRed;
      if ((k === 2 || k === 6) && j % 2 === 0) continue;
      lamp(
        u,
        0,
        r * cos(a),
        r * sin(a),
        col,
        k === 0 ? 0.042 : 0.049,
        k === 2 || k === 6 ? 1.82 : 2.35,
      );
    }
    if (j % 2 === 0 && u < 0.87) lamp(u, -0.08, r + 0.19 * (1 - u), 0, fireRed, 0.059, 2.42);
  }
  for (let i = -3; i <= 3; i++) {
    const a = i / 3;
    line(
      1,
      [
        [0, 0, 0],
        [-0.43, a * 0.46, 0.1 * a],
        [-0.97, a * 0.55 + 0.22, 0.09],
        [-1.97 + 0.69 * abs(a), a * 0.57 + 0.52 + 0.19 * cos(5 * a), 0],
      ],
      abs(a) > 0.45 ? ruddy : fireRed,
      0.128,
      0.043,
      1.72,
      0.065,
    );
  }
  // Two pairs of bent legs with three articulated toes on each paw.
  for (const z of [-1, 1])
    for (const hind of [false, true]) {
      let u = hind ? 0.677 : 0.205,
        dx = hind ? -0.53 : 0.58;
      line(
        u,
        [
          [0, -0.11, z * 0.22],
          [dx * 0.31, -0.49, z * 0.51],
          [dx * 0.24, -0.83, z * 0.48],
          [dx, -1, z * 0.67],
        ],
        honey,
        0.133,
        0.052,
      );
      line(
        u,
        [
          [0.15, -0.16, z * 0.27],
          [0.12 + dx * 0.3, -0.63, z * 0.49],
          [dx + 0.1, -0.97, z * 0.64],
        ],
        fireRed,
        0.128,
        0.041,
      );
      for (let j = -1; j <= 1; j++)
        line(
          u,
          [
            [dx, -1, z * 0.67],
            [dx + 0.21, -1.07 + j * 0.142, z * 0.81],
            [dx + 0.36 - abs(j) * 0.08, -1.18 + j * 0.19, z * 0.77],
          ],
          amber,
          0.097,
          0.033,
          2.3,
        );
    }
  // The head faces along +X. Antlers fork backwards, chin and nose separate
  // across a dark, open mouth. The far side of the face is dimmer.
  for (let z of [-1, 1]) {
    const m = z === 1 ? 0.83 : 0.3;
    const draw = (path, c, step = 0.094, w = 0.04, gain = 2.6, osc = 0) =>
      line(
        0,
        path.map(([x, y, d]) => [x, y, z * d]),
        c,
        step,
        w,
        gain * m,
        osc,
      );
    draw(
      [
        [-0.7, 0.34, 0.29],
        [-0.31, 0.64, 0.33],
        [0.05, 0.62, 0.31],
        [0.31, 0.42, 0.29],
        [0.86, 0.49, 0.235],
        [1.14, 0.39, 0.18],
        [1.09, 0.18, 0.16],
        [0.6, 0.16, 0.23],
        [0.2, 0.045, 0.39],
        [-0.12, -0.11, 0.38],
      ],
      amber,
      0.074,
      0.045,
      3.85,
    );
    draw(
      [
        [-0.44, 0.31, 0.47],
        [0.04, 0.38, 0.48],
        [0.3, 0.25, 0.4],
        [0.66, 0.35, 0.27],
        [1.02, 0.27, 0.21],
      ],
      honey,
      0.1,
      0.044,
      3.42,
    );
    draw(
      [
        [-0.61, 0.1, 0.31],
        [-0.15, 0.0, 0.4],
        [0.43, -0.35, 0.35],
        [0.95, -0.31, 0.17],
        [0.74, -0.52, 0.25],
        [0.15, -0.55, 0.28],
        [-0.65, -0.39, 0.2],
      ],
      honey,
      0.084,
      0.042,
      2.6,
    );
    draw(
      [
        [-0.14, 0.04, 0.39],
        [0.41, -0.28, 0.35],
        [0.78, -0.24, 0.26],
      ],
      ruddy,
      0.074,
      0.039,
      2.85,
    );
    for (let j = 0; j < 3; j++)
      draw(
        [
          [0.49 + j * 0.19, 0.1 + j * 0.019, 0.255],
          [0.53 + j * 0.19, -0.028 + j * 0.02, 0.25],
        ],
        pearl,
        0.081,
        0.028,
        2.67,
      );
    draw(
      [
        [-0.25, 0.46, 0.48],
        [-0.03, 0.36, 0.49],
        [0.118, 0.4, 0.459],
      ],
      pearl,
      0.064,
      0.038,
      6.6,
    );
    draw(
      [
        [-0.46, 0.6, 0.43],
        [0.05, 0.525, 0.47],
        [0.22, 0.44, 0.4],
      ],
      fireRed,
      0.069,
      0.052,
      3.68,
    );
    draw(
      [
        [-0.44, 0.47, 0.25],
        [-0.98, 1.14, 0.56],
        [-1.55, 1.29, 0.76],
        [-2.02, 1.73, 0.87],
      ],
      fireRed,
      0.095,
      0.048,
      3.2,
    );
    draw(
      [
        [-0.98, 1.14, 0.56],
        [-1.04, 1.69, 0.65],
      ],
      amber,
      0.107,
      0.035,
      2.81,
    );
    draw(
      [
        [-0.71, 0.83, 0.33],
        [-0.59, 1.19, 0.34],
      ],
      honey,
      0.11,
      0.037,
      2.72,
    );
    for (let j = 0; j < 6; j++) {
      const y = 0.48 - 0.16 * j;
      draw(
        [
          [-0.31, y, 0.38],
          [-0.84, y - 0.05, 0.58],
          [-1.34 - 0.065 * j, y - 0.11, 0.47],
          [-2.59 + 0.148 * j, y + 0.38 - j * 0.068, 0.49],
        ],
        j % 3 ? ruddy : fireRed,
        0.11,
        0.044,
        2.34,
        0.081,
      );
    }
    draw(
      [
        [0.95, 0.3, 0.21],
        [1.2, 0.31, 0.4],
        [1.45, 0.16, 0.47],
        [1.6, -0.09, 0.48],
        [1.79, -0.21, 0.5],
        [1.94, -0.13, 0.5],
      ],
      amber,
      0.101,
      0.035,
      2.25,
      0.062,
    );
    for (let j = 0; j < 3; j++)
      draw(
        [
          [0.69 - 0.18 * j, -0.49, 0.19],
          [0.73 - 0.21 * j, -0.71, 0.27],
          [0.61 - 0.2 * j, -0.92, 0.22],
        ],
        fireRed,
        0.126,
        0.036,
        2.34,
        0.064,
      );
  }
}
sculpture();
function poseDragon(t, buffer, heading) {
  const q = t - 21.1,
    enter = smooth(20.85, 24.84, t);
  const a = heading,
    ca = cos(a),
    sa = sin(a);
  const bend = (x, y, z) => [ca * x + sa * z, y, -sa * x + ca * z];
  const neck = 2.89 + 1.54 * enter + 0.41 * sin(q * 1.03);
  const headX = mix(-2.35, 3.14, enter) + 0.88 * sin(q * 0.53 - 2.17) + 0.51 * (q - 5);
  const joints = [];
  for (let i = 0; i < 145; i++) {
    let u = i / 144;
    const wave = Math.sin(10.74 * u - q * 1.21);
    const x = headX - 12.2 * u + 0.29 * Math.sin(9 * u - q);
    const y =
      neck -
      3.78 * u -
      2.5 * smooth(0, 0.29, u) +
      (0.17 + 0.84 * smooth(0, 0.23, u)) * wave +
      0.34 * sin(u * 15.6 - q) +
      0.61 * smooth(0.78, 0.97, u);
    const z = 1.8 + 1.15 * sin(u * 10.2 - q * 0.83) + 0.43 * cos(0.91 * q);
    joints.push([x, y, z]);
  }
  const frames = joints.map((p, i) => {
    let f = norm(sub(joints[Math.max(0, i - 1)], joints[Math.min(144, i + 1)]));
    if (i < 20) {
      let u = smooth(0, 20, i);
      let dir = norm([1, 0.29 + 0.25 * sin(q * 1.2), 0.08]);
      f = norm(f.map((x, k) => mix(dir[k], x, u)));
    }
    let out = norm(cross(f, [0, 1, 0])),
      top = cross(out, f);
    return [p, f, top, out];
  });
  for (let i = 0; i < rig.length; i++) {
    const { bone, x, y, z, osc } = rig[i],
      [p, f, top, out] = frames[bone];
    const yy = y + osc * sin(3.26 * t + 3.4 * x + z);
    let local = p.map((v, j) => v + x * f[j] + yy * top[j] + z * out[j]);
    const at = bend(...local);
    for (let j = 0; j < 3; j++) dragonPoints[8 * i + j] = at[j];
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(dragonPoints));
}
