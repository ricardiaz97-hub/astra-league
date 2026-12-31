// LEVEL 2, the sewer: the plan every zone file shares. Metres; yaw 0 looks to -z; there is no ground under y 0, so canal beds sit at 0 and the rest stands above them.
// The water is the story: it falls in at the entrance (A), spreads through the drains (B), is lifted by the pumps (C), cleaned in the filters (D), kept in the reservoir (E) and thrown out (F).
export const BED = 0, WATER = 0.35, WALK = 1.5, HIGH = 6.5; // canal bed, water surface, main walkways, upper network: the same in every zone, so doors always meet
// inside rectangles [x0, z0, x1, z1] and the height of the shell
export const ZONES = {
  A: { name: 'Bajada', r: [-10, 64, 10, 118], h: 12, spawn: [0, 112, 1.5] },
  B: { name: 'Red de drenaje', r: [-42, 6, 30, 62], h: 14, spawn: [0, 59.5, 0] },
  C: { name: 'Estación de bombeo', r: [32, -36, 88, 30], h: 24, spawn: [35, 14, 1.5] },
  D: { name: 'Filtros', r: [-36, -56, 30, -4], h: 16, spawn: [27, -22, 1.5] },
  E: { name: 'Gran depósito', r: [-48, -146, 44, -58], h: 30, spawn: [-3, -61, 1.5] },
  F: { name: 'Túnel de descarga', r: [-13, -222, 13, -148], h: 18, spawn: [0, -151, 0] },
};
// walls between zones: axis = the direction the wall runs; p0..p1 its thickness; openings along it [from, to, floor y, top y, gate]
export const WALLS = [
  { id: 'AB', axis: 'x', p: [62, 64], a: [-44, 32], h: 14, open: [[-5, 5, 0, 7]] },
  { id: 'BC', axis: 'z', p: [30, 32], a: [6, 62], h: 24, open: [[10, 18, WALK, 8, 'C'], [22, 27, HIGH, 11.5, 'C']] },
  { id: 'BD', axis: 'x', p: [4, 6], a: [-44, 32], h: 16, open: [] },
  { id: 'CD', axis: 'z', p: [30, 32], a: [-56, 6], h: 24, open: [[-26, -18, WALK, 8, 'D'], [-12, -7, HIGH, 11.5, 'D']] },
  { id: 'DE', axis: 'x', p: [-58, -56], a: [-50, 46], h: 30, open: [[-8, 2, WALK, 8.5, 'E'], [18, 24, HIGH, 12, 'E']] },
  { id: 'EF', axis: 'x', p: [-148, -146], a: [-50, 46], h: 30, open: [[-7, 7, 0, 11, 'F']] },
  // the outside
  { id: 'A-', axis: 'z', p: [-12, -10], a: [64, 120], h: 12, open: [] }, { id: 'A+', axis: 'z', p: [10, 12], a: [64, 120], h: 12, open: [] }, { id: 'A0', axis: 'x', p: [118, 120], a: [-12, 12], h: 12, open: [] },
  { id: 'B-', axis: 'z', p: [-44, -42], a: [4, 64], h: 14, open: [] },
  { id: 'C+', axis: 'z', p: [88, 90], a: [-38, 32], h: 24, open: [] }, { id: 'C0', axis: 'x', p: [30, 32], a: [32, 90], h: 24, open: [] }, { id: 'C1', axis: 'x', p: [-38, -36], a: [32, 90], h: 24, open: [] },
  { id: 'D-', axis: 'z', p: [-38, -36], a: [-58, -2], h: 16, open: [] }, { id: 'D0', axis: 'x', p: [-4, -2], a: [-38, 30], h: 16, open: [] },
  { id: 'E-', axis: 'z', p: [-50, -48], a: [-148, -56], h: 30, open: [] }, { id: 'E+', axis: 'z', p: [44, 46], a: [-148, -56], h: 30, open: [] },
  { id: 'F-', axis: 'z', p: [-15, -13], a: [-224, -148], h: 18, open: [] }, { id: 'F+', axis: 'z', p: [13, 15], a: [-224, -148], h: 18, open: [] }, { id: 'F1', axis: 'x', p: [-224, -222], a: [-15, 15], h: 18, open: [] },
];
const grow = (r, k) => [r[0] - k, r[1] - k, r[2] + k, r[3] + k], Z = Object.values(ZONES);
export const roofs = Z.map((z) => grow(z.r, 0)); // under a roof: no rain, foes drop from 9 m
export const ground = Z.map((z) => [...grow(z.r, 2), 'water']); // the bed is wet
export const places = Z.map((z) => [...grow(z.r, 2.2), z.h + 3]); // what stands wholly inside a zone is not drawn from two zones away
export const join = ['1', '02', '13', '24', '35', '4']; // which zones each one can see into
