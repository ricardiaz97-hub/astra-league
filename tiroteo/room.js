// The grey room: boxes only. Pure data, so test.mjs can run it. Cover first, art never (until it is fun).
export const X = 20, Z = 28;
export const boxes = [];
const add = (x, z, w, d, y0, y1, k = 'wall') => boxes.push({ x0: x - w / 2, x1: x + w / 2, y0, y1, z0: z - d / 2, z1: z + d / 2, k });
add(0, 0, 2 * X + 2, 2 * Z + 2, -1, 0, 'floor');
add(-X - 0.5, 0, 1, 2 * Z + 2, 0, 7); add(X + 0.5, 0, 1, 2 * Z + 2, 0, 7); add(0, -Z - 0.5, 2 * X + 2, 1, 0, 7); add(0, Z + 0.5, 2 * X + 2, 1, 0, 7);
// tall blocks cut the long views; each side has a way around
add(0, 0, 7, 2, 0, 3.4); add(-11, -9, 2, 8, 0, 3.4); add(11, 9, 2, 8, 0, 3.4); add(9, -12, 6, 1.4, 0, 3.4); add(-9, 12, 6, 1.4, 0, 3.4);
// low cover: crouch behind it, shoot over it, vault it
for (const [x, z, w, d] of [[-5, 7, 3.4, 0.9], [5, 6, 0.9, 3.4], [5, -7, 3.4, 0.9], [-5, -6, 0.9, 3.4], [0, 13, 4, 0.9], [0, -13, 4, 0.9], [-15, 3, 3, 0.9], [15, -3, 3, 0.9], [-14, 17, 0.9, 3], [14, -17, 0.9, 3], [6, 18, 3, 0.9], [-6, -19, 3, 0.9], [4, -20, 0.9, 2.6], [-3, 20, 0.9, 2.6], [15, 17, 2.6, 0.9], [-15, -18, 2.6, 0.9]]) add(x, z, w, d, 0, 1.15, 'low');
// a balcony on the right with stairs, for a high angle
add(17.5, 0, 5, 9, 2.6, 3, 'deck'); add(15.2, 0, 0.3, 9, 3, 3.9, 'low');
for (let i = 0; i < 7; i++) add(18, 4.5 + (6 - i) * 0.6 + 0.3, 3, 0.6, 0, 0.42 * (i + 1), 'deck');
export const doors = [[-16, -26], [0, -26.5], [16, -26], [-17.5, 24], [17.5, 25]];
export const START = { x: 0, z: 24, yaw: 0 };

const inside = (b, x, z, r) => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r;
export function floorAt(x, z, y) { let f = 0; for (const b of boxes) if (b.y1 <= y && b.y1 > f && inside(b, x, z, 0)) f = b.y1; return f; }
export function ray(o, d, max) { // first box hit: { t, n } or null
  let best = max, n = null;
  for (const b of boxes) {
    let t0 = 0, t1 = best, ax = null;
    for (const a of ['x', 'y', 'z']) {
      if (Math.abs(d[a]) < 1e-9) { if (o[a] < b[a + '0'] || o[a] > b[a + '1']) { t1 = -1; break; } continue; }
      let u = (b[a + '0'] - o[a]) / d[a], v = (b[a + '1'] - o[a]) / d[a]; if (u > v) [u, v] = [v, u];
      if (u > t0) { t0 = u; ax = a; } if (v < t1) t1 = v; if (t0 > t1) break;
    }
    if (ax && t0 <= t1 && t0 < best) { best = t0; n = { x: 0, y: 0, z: 0 }; n[ax] = -Math.sign(d[ax]); }
  }
  return n ? { t: best, n } : null;
}
export function clear(a, b) { const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, l = Math.hypot(d.x, d.y, d.z) || 1; d.x /= l; d.y /= l; d.z /= l; return !ray(a, d, l - 0.05); }

// ---------- robots' map: half-metre squares on the ground floor ----------
const S = 0.5, W = (2 * X) / S, D = (2 * Z) / S, wall = new Uint8Array(W * D), px = (i) => (i % W + 0.5) * S - X, pz = (i) => ((i / W | 0) + 0.5) * S - Z;
for (let i = 0; i < W * D; i++) wall[i] = boxes.some((b) => b.k !== 'floor' && b.y0 < 1.8 && b.y1 > 0.05 && inside(b, px(i), pz(i), 0.42)) ? 1 : 0;
const cell = (x, z) => Math.min(D - 1, Math.max(0, (z + Z) / S | 0)) * W + Math.min(W - 1, Math.max(0, (x + X) / S | 0));
const open = (i) => { if (!wall[i]) return i; let best = i, bd = 1e9; for (let k = 0; k < W * D; k++) if (!wall[k]) { const d = Math.hypot(px(k) - px(i), pz(k) - pz(i)); if (d < bd) { bd = d; best = k; } } return best; };
export const blocked = (x, z) => !!wall[cell(x, z)];
const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
// route from a to b as points, straightened where the way is free
export function path(ax, az, bx, bz) {
  const s = open(cell(ax, az)), g = open(cell(bx, bz)), from = new Int32Array(W * D).fill(-1), q = [g]; from[g] = g;
  for (let h = 0; h < q.length && from[s] < 0; h++) { const c = q[h], x = c % W, z = c / W | 0; for (const [dx, dz] of DIR) { const u = x + dx, v = z + dz, k = v * W + u; if (u < 0 || v < 0 || u >= W || v >= D || wall[k] || from[k] >= 0 || (dx && dz && (wall[z * W + u] || wall[v * W + x]))) continue; from[k] = c; q.push(k); } }
  if (from[s] < 0) return null; const pts = [s]; while (pts.at(-1) !== g) pts.push(from[pts.at(-1)]);
  const free = (a, b) => { const n = Math.ceil(Math.hypot(px(a) - px(b), pz(a) - pz(b)) / 0.2); for (let i = 0; i <= n; i++) if (blocked(px(a) + (px(b) - px(a)) * i / n, pz(a) + (pz(b) - pz(a)) * i / n)) return false; return true; };
  const out = []; let a = 0; while (a < pts.length - 1) { let b = pts.length - 1; while (b > a + 1 && !free(pts[a], pts[b])) b--; out.push({ x: px(pts[b]), z: pz(pts[b]) }); a = b; } return out;
}
// places to hide: right behind every low cover, on each long side
export const covers = [];
for (const b of boxes) if (b.k === 'low' && b.y0 === 0) for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if ((nx ? b.z1 - b.z0 : b.x1 - b.x0) < 2) continue; const x = nx ? (nx > 0 ? b.x1 : b.x0) + nx * 0.6 : (b.x0 + b.x1) / 2, z = nz ? (nz > 0 ? b.z1 : b.z0) + nz * 0.6 : (b.z0 + b.z1) / 2; if (!blocked(x, z)) covers.push({ x, z, user: null }); }
