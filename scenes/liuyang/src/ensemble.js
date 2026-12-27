// Units are a stage coordinate system for animation, with y up and a waterline at 0.
const gold = [1, 0.41, 0.075],
  amber = [1, 0.176, 0.026],
  ivory = [1, 0.736, 0.439],
  ice = [0.4, 0.739, 1],
  white = [0.84, 0.91, 1],
  blue = [0.034, 0.255, 1],
  azure = [0.01, 0.61, 1],
  ruby = [1, 0.016, 0.019],
  rose = [1, 0.064, 0.24],
  orchid = [0.54, 0.109, 1],
  jade = [0.012, 0.99, 0.51];
const blend = (a, b, x) => a.map((n, i) => mix(n, b[i], x));
const pick = (a) => a[Math.floor(rand() * a.length)];
const wind = [0.103, 0, 0.04],
  gravity = 1.44;
const point = (a, r, y, z = 0) => [r * cos(a), y + r * sin(a), z];
const sphere = (i, n) => {
  let h = 1 - (2 * (i + 0.5)) / n;
  return polar(i * 2.399963, sqrt(1 - h * h), h);
};
let cast = [],
  dancers = [],
  groups = [],
  lamps = [],
  lightData = new Float32Array(96),
  glowData = new Float32Array(96);
function fixture(p, c, start = 0.05, end = 23.4, r = 0.04, power = 3, id = 0) {
  if (id) dancers.push([cast.length, p, id, power]);
  cast.push(...p, start, ...c, power, end, r, rand(), rand());
}
function freeze() {
  cast = new Float32Array(cast);
  for (let i = 0; i < 104; i++) {
    let p = polar(i * 2.39996, 16 * sqrt(rand()), 1.2 + bell() * 0.37);
    clouds.push(...p, -1, 0, 0, 0, 50, rand(), range(1.4, 2.9), 0.6, 2, 0, 0, 0, 0);
  }
}
function pose(t, buffer) {
  if (!dancers.length) return;
  for (let [i, p, id, power] of dancers) {
    if (t < cast[i + 3] || t >= cast[i + 8]) continue;
    let q = rig(t, p, id);
    cast[i] = q[0];
    cast[i + 1] = q[1];
    cast[i + 2] = q[2];
    cast[i + 7] = power * (q[3] ?? 1);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, cast);
}
function lamp(p, t, c, power = 2, ttl = 2, track = null) {
  lamps.push({ p, t, c, power, ttl, track });
}
function updateLights(t) {
  lightData.fill(0);
  glowData.fill(0);
  let active = [];
  for (let l of lamps) {
    let a = (t - l.t) / l.ttl;
    if (a < 0 || a > 1) continue;
    let w = l.power * (1 - smooth(0.04, 1, a));
    active.push([w, l]);
  }
  active.sort((a, b) => b[0] - a[0]);
  for (let i = 0; i < Math.min(24, active.length); i++) {
    let [w, l] = active[i],
      p = l.track ? l.track(t - l.t) : l.p;
    lightData.set(p, i * 4);
    lightData[i * 4 + 3] = w;
    glowData.set(l.c, i * 4);
  }
}
function puff(
  p,
  t,
  r = 0.45,
  opacity = 0.42,
  drift = scatter(0.31),
  life = 4.2,
  c = [0, 0, 0],
  brightness = 0,
) {
  clouds.push(...p, t, ...drift, life, rand(), r, opacity, 0, ...c, brightness);
}
function grain(p, v, t, life, c, r, power, k, g, chip = false) {
  let j = Math.floor(t / 1.5) + 2;
  const layer = (groups[j] ??= { start: t, end: t + life, points: [] });
  layer.start = Math.min(t, layer.start);
  layer.end = Math.max(t + life, layer.end);
  layer.points.push(...p, t, ...v, life, ...c, power, r, k, g, (chip ? -1 : 1) * (0.0001 + rand()));
}
function velocityFor(p, q, life, k = 0.24, g = gravity) {
  const f = (1 - exp(-k * life)) / k,
    term = [wind[0], -g / k, wind[2]];
  return p.map((x, i) => (q[i] - x - term[i] * (life - f)) / f);
}
// A burning head sheds much smaller sparks with inherited velocity. Some grains
// get a second kick. Their positions never depend on the current display frame.
function comet(p, v, t, L, c = gold, opt = {}) {
  const {
    r = 0.027,
    power = 3,
    k = 0.24,
    g = gravity,
    rate = 52,
    tail = 0.77,
    spread = 0.11,
    ash = c,
    flux = 1.45,
    smoke = 0,
    light = 0,
    carry = 0.19,
  } = opt;
  const term = [wind[0], -g / k, wind[2]];
  const where = (a) => {
    let f = (1 - exp(-k * a)) / k;
    return [0, 1, 2].map((i) => p[i] + term[i] * a + (v[i] - term[i]) * f);
  };
  if (light) lamp(p, t, c, light, L, where);
  grain(p, v, t, L, c, r, power, k, g);
  // Successively dimmer afterimages cover the first fraction of the hot trail.
  const fil = opt.filament ?? (rate >= 15 ? 9 : 0);
  for (let h = 1; h <= fil; h++) {
    let f = h / fil;
    grain(
      p,
      v,
      t + h * 0.027,
      L,
      ash,
      Math.max(0.009, r * (0.81 - 0.34 * f)),
      power * 0.67 * (1 - f) ** 1.29,
      k,
      g,
    );
  }
  const count = Math.floor(L * rate);
  for (let i = 0; i < count; i++) {
    let a = ((i + rand()) / count) * L,
      d = exp(-k * a),
      q = where(a),
      size = range(0.36, 1.22);
    if (q[1] < 0) break;
    let f = carry * range(0.37, 1.75);
    let vel = [0, 1, 2].map((j) => f * (term[j] + (v[j] - term[j]) * d) + bell() * spread);
    let b = (0.26 + rand() ** 2 * 1.85) * size * flux * (1 - smooth(0.68, 0.999, a / L));
    grain(
      add(q, scatter(0.006)),
      vel,
      t + a,
      tail * range(0.68, 1.44),
      ash,
      size * 0.017,
      b,
      range(1.95, 4.7),
      g * 0.84,
      true,
    );
    if (smoke && rand() < smoke / rate)
      puff(q, t + a, 0.18, 0.27, scale(vel, 0.39), range(2.4, 4.3));
  }
  return where;
}
function launch(p, q, t, L, c = ivory, opt = {}) {
  let k = opt.k ?? 0.24,
    g = opt.g ?? gravity;
  return comet(p, velocityFor(p, q, L, k, g), t, L, c, {
    r: 0.039,
    power: 5,
    rate: 110,
    smoke: 5,
    light: 0.67,
    ...opt,
  });
}
function flash(p, t, c = ivory, power = 4) {
  lamp(p, t, c, power, 1.68);
  grain(p, [0, 0, 0], t, 0.22, blend(c, white, 0.48), 0.156, power * 3, 0.1, 0);
  for (let i = 0; i < 9; i++)
    puff(add(p, scatter(0.39)), t, 0.44, 0.61, scatter(1.5), range(2.52, 4.4));
}
function bloom(p, t, R, c = gold, opt = {}) {
  const {
    n = 114,
    life = 2.78,
    k = 0.61,
    g = 1.13,
    trail = 26,
    tail = 0.86,
    core = ivory,
    fill = 0.09,
    flux = 1.2,
    power = 2.35,
    fall = 0,
    drizzle = false,
  } = opt;
  flash(p, t, c, R * 1.25);
  const sp = (R * k) / (1 - exp(-life * k * 0.73));
  for (let i = 0; i < n; i++) {
    let dir = add(sphere(i, n), scatter(0.035));
    let v = scale(dir, sp * range(1 - fill, 1.04));
    v[1] += 0.44 + fall;
    const l = life * range(0.79, 1.18),
      col = blend(c, core, rand() ** 4 * 0.55);
    let at = comet(p, v, t + rand() * 0.052, l, col, {
      k,
      g,
      rate: trail,
      tail,
      r: range(0.015, 0.036),
      power: power * range(0.61, 1.33),
      spread: 0.092,
      flux,
      carry: 0.23,
    });
    if (i % 4 === 1) puff(at(0.4), t + 0.34, 0.21, 0.22, scale(v, 0.41), 4.2);
    if (drizzle && i % 2 === 0) {
      let age = l * 0.69,
        pt = at(age);
      for (let j = 0; j < 19; j++)
        grain(
          pt,
          add(scale(sphere(j, 19), range(0.2, 0.81)), [0.05, -1.05, 0]),
          t + age,
          range(0.5, 1.44),
          pick([core, gold, c]),
          0.019,
          range(0.79, 4.7),
          1.05,
          g,
          true,
        );
    }
  }
}
function fan(x, z, t, N, reach, angle, c, opt = {}) {
  let { sweep = 0, life = 1.66, ...config } = opt;
  for (let j = 0; j < N; j++) {
    let a = (j / (N - 1) - 0.5) * angle;
    let p = [x, 0.15, z],
      q = [x + reach * sin(a), 0.2 + reach * cos(a), z + bell() * 0.7];
    launch(p, q, t + abs(a) * sweep + rand() * 0.052, life * range(0.94, 1.06), c, {
      rate: 61,
      tail: 0.73,
      smoke: 1.51,
      light: 0.12,
      r: 0.026,
      power: 3,
      ...config,
    });
  }
}
function curtain(p, t, n, L, c = gold, opt = {}) {
  const { span = 1.38, drift = 0, density = 40, velocity = 0.41, ...rest } = opt;
  for (let j = 0; j < n; j++) {
    let a = t + rand() * span,
      v = [drift + bell() * 0.2, -velocity - rand() * 0.77, bell() * 0.19];
    comet(add(p, scatter(0.065)), v, a, L * range(0.69, 1.24), c, {
      r: 0.022,
      power: 2.4,
      rate: density,
      k: 0.32,
      g: 1.44,
      flux: 1.8,
      spread: 0.12,
      tail: 1.03,
      smoke: 0.42,
      ...rest,
    });
  }
}
