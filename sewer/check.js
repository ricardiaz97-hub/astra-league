// Can the level be walked? Floods outwards from a point over the real colliders with the player's own limits (steps, climbs, jumps over 4 m gaps, drops) and says which targets it reaches.
// rooms: [x0, z0, x1, z1, top]: whatever is reached outside all of them is a hole in the shell; it goes to leaks with the place it was reached from, and the flood stops there.
// foe: only 0.34 m steps and drops, the way the robots move. Gates count as open. shortcut: a 0.5 m grid without wall runs or the hook, so what it says is reachable really is
export function flood(boxes, from, targets, { foe = false, skip = new Set(), rooms = null, leaks = [] } = {}) {
  const G = 0.5, cells = new Map(), R = 0.4, near = (x, z) => { const k = Math.floor(x / 4) + ',' + Math.floor(z / 4); return cells.get(k) || []; };
  for (const b of boxes) { if (skip.has(b)) continue; for (let i = Math.floor((b.min.x - 1) / 4); i <= Math.floor((b.max.x + 1) / 4); i++) for (let j = Math.floor((b.min.z - 1) / 4); j <= Math.floor((b.max.z + 1) / 4); j++) { const k = i + ',' + j; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(b); } }
  const top = (b, x, z) => { const r = b.ramp; if (!r) return b.max.y; const u = r.x ? (x - b.min.x) / (b.max.x - b.min.x) : (z - b.min.z) / (b.max.z - b.min.z), t = Math.min(1, Math.max(0, (r.x || r.z) > 0 ? u : 1 - u)); return r.y0 + (r.y1 - r.y0) * t; };
  const floors = (x, z) => { const L = near(x, z).filter((b) => x > b.min.x - 0.05 && x < b.max.x + 0.05 && z > b.min.z - 0.05 && z < b.max.z + 0.05); return [0, ...L.map((b) => top(b, x, z))]; };
  const clear = (x, y, z) => !near(x, z).some((b) => x > b.min.x - R && x < b.max.x + R && z > b.min.z - R && z < b.max.z + R && b.min.y < y + 1.75 && top(b, x, z) > y + 0.36);
  const land = (F, lim) => Math.max(...F.filter((f) => f <= lim)); // you fall onto the first floor under you, never through it
  const shaft = (x, y, f, z) => !near(x, z).some((b) => x > b.min.x - R && x < b.max.x + R && z > b.min.z - R && z < b.max.z + R && b.min.y > y + 0.5 && b.min.y < f + 1.75); // nothing overhead on the way up
  const out = (x, z, f, i, j, y) => { if (!rooms || rooms.some((r) => x >= r[0] && z >= r[1] && x <= r[2] && z <= r[3] && f < r[4])) return false; if (leaks.length < 40) leaks.push([i * G, j * G, y, '->', x, z, f]); return true; };
  const UP = foe ? 0.34 : 4, seen = new Map(), q = [[Math.round(from[0] / G), Math.round(from[1] / G), from[2] || 0]], key = (i, j, y) => i + ',' + j + ',' + Math.round(y * 4); seen.set(key(...q[0]), 1);
  const hit = targets.map(() => false); let n = 0;
  while (q.length && n++ < 9e6) { const [i, j, y] = q.pop(); targets.forEach((t, k) => { if (!hit[k] && Math.hypot(i * G - t[0], j * G - t[1]) < 1.2 && Math.abs(y - (t[2] || 0)) < 0.6) hit[k] = true; }); if (!rooms && hit.every(Boolean)) break;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i + a) * G, z = (j + b) * G; const F = floors(x, z), low = land(F, y + 0.36); for (const f of F) { if (f > y + UP || f < low || (f > y + 0.36 && (!clear(i * G, f, j * G) || !shaft(i * G, y, f, j * G))) || !clear(x, Math.max(f, Math.min(y, f + 1)), z)) continue; const k = key(i + a, j + b, f); if (!seen.has(k)) { seen.set(k, 1); if (!out(x, z, f, i, j, y)) q.push([i + a, j + b, f]); } }
      if (!foe) for (let d = 2; d <= 9; d++) { const X = (i + a * d) * G, Z = (j + b * d) * G, h = y + 2.6; if (!clear((i + a * (d - 1)) * G, h, (j + b * (d - 1)) * G)) break; if (d % 2) continue; const F = floors(X, Z), low = land(F, y + 2.9); for (const f of F) { if (f !== low || f < y - 0.5 || !clear(X, f, Z)) continue; const k = key(i + a * d, j + b * d, f); if (!seen.has(k)) { seen.set(k, 1); if (!out(X, Z, f, i, j, y)) q.push([i + a * d, j + b * d, f]); } } } } }
  return { hit, cells: seen.size, seen };
}
