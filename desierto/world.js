// The desert: terrain height, ruins and outposts. Pure data, no three.js, so test.mjs can run it.
export const HALF = 500, CELL = 4, N = (HALF * 2) / CELL;
const hash = (x, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
export function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), u = smooth(0, 1, x - xi), v = smooth(0, 1, z - zi);
  return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v);
}
export function rng(seed) { let s = seed; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const dunes = (x, z) => {
  const s = Math.sin(x * 0.05 + z * 0.014 + 3 * noise(x * 0.008, z * 0.008));
  return Math.pow((s + 1) / 2, 1.5) * 18 * (0.45 + 0.55 * noise(x * 0.005 + 40, z * 0.005)) + noise(x * 0.025, z * 0.025) * 3;
};
const NAMES = ['LA ANTENA', 'EL MOLINO', 'LA CANTERA', 'LOS SILOS', 'EL CORAZÓN', 'LA ADUANA', 'EL PUEBLO', 'LA PRESA', 'EL HANGAR'];
export const outposts = [];
for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
  const x = (i - 1) * 300, z = (j - 1) * 300, k = j * 3 + i;
  outposts.push({ id: k, name: NAMES[k], x, z, y: dunes(x, z), kind: k === 4 ? 0 : (i + j) % 3, turn: k % 2 === 1 });
}
function rawHeight(x, z) {
  let h = dunes(x, z);
  for (const o of outposts) h = lerp(o.y, h, smooth(48, 95, Math.hypot(x - o.x, z - o.z)));
  return h + smooth(425, 495, Math.max(Math.abs(x), Math.abs(z)) + noise(x * 0.03, z * 0.03) * 25) * 55;
}
export const H = new Float32Array((N + 1) * (N + 1));
for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = rawHeight(i * CELL - HALF, j * CELL - HALF);
// same triangles as the drawn mesh, so feet never float or sink
export function height(x, z) {
  const gx = Math.min(N - 1e-4, Math.max(0, (x + HALF) / CELL)), gz = Math.min(N - 1e-4, Math.max(0, (z + HALF) / CELL));
  const i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, W = N + 1, a = H[j * W + i], b = H[j * W + i + 1], c = H[(j + 1) * W + i], d = H[(j + 1) * W + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
export function normal(x, z) {
  const e = 2, nx = height(x - e, z) - height(x + e, z), nz = height(x, z - e) - height(x, z + e), l = Math.hypot(nx, 2 * e, nz);
  return { x: nx / l, y: (2 * e) / l, z: nz / l };
}

// ---------- ruins: every solid is an axis-aligned box ----------
export const boxes = [];
const add = (x, z, w, d, y0, y1, mat) => boxes.push({ x0: x - w / 2, x1: x + w / 2, y0, y1, z0: z - d / 2, z1: z + d / 2, mat });
// [x, z, width, depth, bottom, top, material] around the outpost centre
const KINDS = [
  [ // fort: a tower, long panels to run on, blocks to climb
    [0, 0, 9, 9, 0, 10, 'concrete'], [-7, 0, 5, 4, 0, 5, 'concrete'], [0, 0, 11, 11, 10, 10.5, 'slate'],
    [-6, 15, 28, 1, 0, 8, 'teal'], [8, -15, 28, 1, 0, 8, 'teal'], [24, 6, 1, 24, 0, 9, 'rust'], [-24, -6, 1, 24, 0, 9, 'rust'],
    [27, -26, 11, 9, 0, 4.6, 'brick'], [20, -27, 3, 3, 0, 2.3, 'slate'], [-27, 26, 11, 9, 0, 4.6, 'brick'], [-20, 27, 3, 3, 0, 2.3, 'slate'],
    [15, 1, 21, 2.4, 9.2, 9.6, 'plate'], [12, 22, 3, 2, 0, 1.3, 'crate'], [-13, -22, 2, 3, 0, 1.3, 'crate'], [14, -7, 2.4, 2.4, 0, 1.3, 'crate'], [-14, 7, 2.4, 2.4, 0, 1.3, 'crate']],
  [ // village: narrow streets, wall to wall
    [-14, -13, 14, 10, 0, 6, 'coral'], [-14, 3, 14, 10, 0, 7.5, 'mustard'], [5, -13, 12, 10, 0, 8, 'brick'], [5, 4, 12, 12, 0, 5.5, 'coral'],
    [22, -8, 9, 20, 0, 6.5, 'mustard'], [-13, 19, 16, 9, 0, 6.5, 'brick'], [11, 22, 20, 9, 0, 7, 'mustard'], [-26, 10, 1, 26, 0, 8, 'concrete'],
    [-4.5, 11, 3, 3, 0, 2.2, 'crate'], [14.5, 11, 3, 3, 0, 2.2, 'crate'], [0, -23, 3, 2, 0, 1.3, 'crate'], [28, 14, 2, 3, 0, 1.3, 'crate'], [-22, -24, 3, 2, 0, 1.3, 'crate']],
  [ // canyon: staggered parallel walls, bridges on top
    [-11, -4, 1.4, 34, 0, 10, 'slate'], [-3.5, 6, 1.4, 34, 0, 10, 'concrete'], [4, -6, 1.4, 34, 0, 10, 'slate'], [11.5, 4, 1.4, 34, 0, 10, 'concrete'],
    [0, 0, 26, 3, 10, 10.5, 'plate'], [24, -14, 10, 10, 0, 5, 'brick'], [24, -6, 3, 3, 0, 2.4, 'slate'], [-24, 14, 10, 10, 0, 5, 'brick'], [-24, 6, 3, 3, 0, 2.4, 'slate'],
    [23, 16, 1, 22, 0, 8, 'rust'], [-23, -16, 1, 22, 0, 8, 'rust'], [0, 30, 4, 2, 0, 1.3, 'crate'], [0, -30, 4, 2, 0, 1.3, 'crate'], [17, 27, 2, 3, 0, 1.3, 'crate']],
];
for (const o of outposts) for (const [x, z, w, d, b, t, mat] of KINDS[o.kind]) {
  const y0 = b ? o.y + b : o.y - 1.5;
  o.turn ? add(o.x + z, o.z + x, d, w, y0, o.y + t, mat) : add(o.x + x, o.z + z, w, d, y0, o.y + t, mat);
}
// routes: broken walls in two staggered rows between neighbouring outposts, to cross the desert without touching the sand
const R = rng(7);
for (const o of outposts) for (const [dx, dz] of [[1, 0], [0, 1]]) {
  if (!outposts.some((q) => q.x === o.x + dx * 300 && q.z === o.z + dz * 300)) continue;
  for (let s = 62, k = 0; s <= 238; s += 19, k++) {
    const side = k % 2 ? 4.2 : -4.2, x = o.x + dx * s + dz * side, z = o.z + dz * s + dx * side, L = 17 + R() * 4;
    const ends = [-1, 0, 1].map((e) => height(x + dx * e * L / 2, z + dz * e * L / 2)), lo = Math.min(...ends), hi = Math.max(...ends);
    add(x, z, dx ? L : 1.2, dz ? L : 1.2, lo - 2, hi + 6 + R() * 2.5, ['concrete', 'slate', 'rust', 'teal'][(R() * 4) | 0]);
  }
}

const near = (b, x, z, r) => b.x1 > x - r && b.x0 < x + r && b.z1 > z - r && b.z0 < z + r;
export const boxesNear = (x, z, r) => boxes.filter((b) => near(b, x, z, r));
// highest thing to stand on at (x, z) that is not above y
export function floorAt(x, z, y, list = boxes) {
  let f = height(x, z);
  for (const b of list) if (b.y1 <= y && b.y1 > f && near(b, x, z, 0)) f = b.y1;
  return f;
}
// first hit of a ray against ruins and sand: { t, n } or null
export function ray(o, d, max, list = boxes) {
  let best = max, n = null;
  for (const b of list) {
    let t0 = 0, t1 = best, ax = null;
    for (const a of ['x', 'y', 'z']) {
      if (Math.abs(d[a]) < 1e-9) { if (o[a] < b[a + '0'] || o[a] > b[a + '1']) { t1 = -1; break; } continue; }
      let u = (b[a + '0'] - o[a]) / d[a], v = (b[a + '1'] - o[a]) / d[a]; if (u > v) [u, v] = [v, u];
      if (u > t0) { t0 = u; ax = a; } if (v < t1) t1 = v;
      if (t0 > t1) break;
    }
    if (ax && t0 <= t1 && t0 < best) { best = t0; n = { x: 0, y: 0, z: 0 }; n[ax] = -Math.sign(d[ax]); }
  }
  for (let t = 0, st = 1.5; t < best; t += st) {
    const e = Math.min(best, t + st);
    if (o.y + d.y * e < height(o.x + d.x * e, o.z + d.z * e)) {
      let a = t, b = e; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; o.y + d.y * m < height(o.x + d.x * m, o.z + d.z * m) ? (b = m) : (a = m); }
      return { t: a, n: normal(o.x + d.x * a, o.z + d.z * a) };
    }
  }
  return n ? { t: best, n } : null;
}
