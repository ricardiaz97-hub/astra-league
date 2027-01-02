// LEVEL 3, Hotel Aurora: the plan every zone file shares. Metres; north is -z, yaw 0 looks to -z. The engine has a floor at y 0, so the street stands at 1.5 and everything climbs from there;
// the burning city is only drawn, far below. Route: street (A) -> winding road (B) -> gate and courtyard (C) -> lobby and reception (D), kitchen and east wing (E), west wing and the lit room (F)
// -> balconies, courtyard, pool -> tunnel under the east wing (E) -> side yard over the city (G).
export const ST = 1.5, F0 = 24, F1 = 30, F2 = 35.5, TOP = 40.5, POOL = 20.5; // street, ground floor, first floor, second floor, eaves, bottom of the deep end
export const ZONES = {
  A: { name: 'Calle', r: [-40, 104, 34, 222], h: 30, spawn: [0, 208, ST] },
  B: { name: 'Cuesta', r: [-60, -42, 78, 104], h: 46, spawn: [0, 103, ST] },
  C: { name: 'Patio', r: [-26, -106, 26, -42], h: 56, spawn: [4, -34, F0] },
  D: { name: 'Vestíbulo y recepción', r: [-44, -146, 15, -106], h: 46, spawn: [0, -109, F0] },
  E: { name: 'Cocina y ala este', r: [15, -146, 44, -42], h: 46, spawn: [18, -124.5, F0] },
  F: { name: 'Ala oeste', r: [-44, -106, -26, -42], h: 46, spawn: [-28.6, -104, F1] },
  G: { name: 'Patio lateral', r: [44, -150, 92, -60], h: 50, spawn: [47, -118, F0] },
};
// the middle line of the road: straight legs and round curves, so its long walls are straight enough to run on. [x, z] start, then 'l' length or 'a' radius, turn (degrees, + = left)
export const ROAD = { from: [0, 104], dir: [0, -1], w: 5.5, y0: ST, y1: F0, parts: [['l', 10], ['a', 16, -90], ['l', 34], ['a', 18, 180], ['l', 84], ['a', 17, -180], ['l', 22], ['a', 16, 90], ['l', 16]] };
export function road(step = 1) { // points along it: { x, z, y, dx, dz, s }
  const P = [], R = ROAD; let [x, z] = R.from, [dx, dz] = R.dir, s = 0; const push = () => P.push({ x, z, dx, dz, s });
  push();
  for (const [k, a, turn] of R.parts) {
    const L = k === 'l' ? a : Math.abs(turn) * Math.PI / 180 * a, n = Math.round(L / step);
    for (let i = 0; i < n; i++) { const d = L / n; if (k === 'a') { const t = -Math.sign(turn) * d / a, c = Math.cos(t / 2), q = Math.sin(t / 2), ux = dx * c - dz * q, uz = dx * q + dz * c; x += ux * d; z += uz * d; dx = ux * c - uz * q; dz = ux * q + uz * c; } else { x += dx * d; z += dz * d; } s += d; push(); }
  }
  const e = (t) => t < 0.03 ? 0 : t > 0.97 ? 1 : (t - 0.03) / 0.94; for (const p of P) p.y = R.y0 + (R.y1 - R.y0) * e(p.s / s); return P;
}
// the hotel's main walls: [id, axis it runs along, plane, plane, from, to, floor, top, openings [from, to, y0, y1, 'arch'?]]. Whoever builds a room inside relies on these numbers.
export const WALLS = [
  // west wing
  ['Wout', 'z', -44.6, -44, -146, -42, F0, TOP, []], ['Wgable', 'x', -42.6, -42, -44.6, -26, F0, TOP, []],
  ['Wback0', 'z', -31.4, -31, -106, -42.6, F0, F1, [[-55.5, -52.5, F0, 28.2], [-71.5, -68.5, F0, 28.2], [-87.5, -84.5, F0, 28.2], [-99.5, -96.5, F0, 28.2]]],
  ['Wback1', 'z', -31.4, -31, -106, -42.6, F1, F2, [[-51, -48.5, F1, 33.3], [-66, -63.5, F1, 33.3], [-81, -78.5, F1, 33.3], [-96, -93.5, F1, 33.3]]],
  ['Wcourt2', 'z', -26.4, -26, -106, -42, F2, TOP, [[-47.5, -44.5, F2, 38.7]]], // the broken balcony door of room 304: the way down after the ambush
  ['Wnorth', 'x', -106.4, -106, -44, -26, F0, TOP, [[-42, -38.5, F0, 28.2], [-30.6, -27, F0, 28.2], [-30.6, -27, F1, 33.8]]],
  // east wing, its mirror
  ['Eout', 'z', 44, 44.6, -146, -42, F0, TOP, [[-120, -116, F0, 28.2]]], ['Egable', 'x', -42.6, -42, 26, 44.6, F0, TOP, []],
  ['Eback0', 'z', 31, 31.4, -106, -42.6, F0, F1, [[-62, -59, F0, 28.2], [-98, -95, F0, 28.2]]],
  ['Eback1', 'z', 31, 31.4, -106, -42.6, F1, F2, [[-58, -55.5, F1, 33.3], [-96, -93.5, F1, 33.3]]],
  ['Ecourt2', 'z', 26, 26.4, -106, -42, F2, TOP, []],
  ['Enorth', 'x', -106.4, -106, 26, 44, F0, TOP, [[27, 30.6, F0, 28.2], [34, 38, F0, 28.2], [27, 30.6, F1, 33.8]]],
  // north block
  ['Nfront', 'x', -106.6, -106, -26, 26, F0, 45, [[-4.5, 4.5, F0, 34, 'arch']]], ['Nback', 'x', -146.6, -146, -44.6, 44.6, F0, TOP, []],
  ['Nwest', 'z', -15.4, -15, -146, -106.6, F0, 45, [[-128, -122, F0, 29], [-116, -113, F1, 33.5]]],
  ['Neast', 'z', 15, 15.4, -146, -106.6, F0, 45, [[-126, -122.5, F0, 28.2], [-116, -113, F1, 33.5]]],
];
export const PIT = [-2, -98, 18, -72]; // the empty pool: shallow end (z -72) 22.6, deep end (z < -87) POOL. Its service door: east wall, z -94.5..-90.5, POOL..23.4
export const TUNNEL = [18, -95, 36, -90]; // under the courtyard and the east wing, floor POOL; its ceiling is the courtyard's slab (23.5)
const Z = Object.values(ZONES), grow = (r, k) => [r[0] - k, r[1] - k, r[2] + k, r[3] + k];
export const roofs = [[-44, -146, 44, -106], [-44, -106, -26, -42], [26, -106, 44, -42]];
export const ground = [[-44, -146, 44, -42, 'tile'], [-80, -42, 80, 222, 'street']];
export const places = Z.map((z) => [...grow(z.r, 0.9), z.h]); // what stands wholly inside a zone is not drawn from the zones that cannot see it
export const join = ['12', '0236', '01345', '1245', '236', '0123', '0124']; // A B C D E F G
