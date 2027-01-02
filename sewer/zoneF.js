// F · TÚNEL DE DESCARGA: the flood escape. Everything the reservoir held comes down this tunnel behind the squad; the round mouth at the far end is the way out.
// Three lines: the canal bed (slow, never blocked), the broken walkways at 1.5 (slide, wall runs, spillway) and the pipes at 6.5 (fastest). x -13..13, z -222..-148, vault 18 m.
import { W } from '../toonwater.js';
import { WALK, HIGH, WATER } from './plan.js';
const MOUTH = { y: 4.6, r: 6, z: -218 }, RING = { y: 5.9, r: 10, z: -185 }, GAL = 4.5; // the outlet, the bulkhead, the gallery before the spillway
const H = Math.PI / 2, roofY = (x) => 8 + 10 * Math.sqrt(Math.max(0, 1 - (x / 13) ** 2)); // height of the vault over x
export function build(K) {
  const { G, C, R, c, THREE, V } = K, S = K.S, O = () => G.at(0, 0, 0);
  // a flat wall with a round hole, from the hole's edge to a rectangle; cut off at the floor
  const holed = (mat, z, s, cy, r, col, x1 = 13, y1 = 17.9) => {
    const a = Array.from({ length: 64 }, (_, i) => i / 64 * 2 * Math.PI); for (const [x, y] of [[x1, y1], [-x1, y1], [-x1, 0], [x1, 0]]) a.push((Math.atan2(y - cy, x) + 2 * Math.PI) % (2 * Math.PI)); a.sort((p, q) => p - q);
    const q = (t, out) => { const u = Math.cos(t), v = Math.sin(t), k = out ? Math.min(x1 / Math.max(1e-6, Math.abs(u)), (v > 0 ? y1 - cy : cy) / Math.max(1e-6, Math.abs(v))) : r; return [u * k, Math.max(0, cy + v * k), z]; };
    a.forEach((t, i) => { const n = i === a.length - 1 ? a[0] + 2 * Math.PI : a[i + 1], m = (t + n) / 2; if (n - t > 1e-4) G.face(mat, [q(t), q(n), q(n, 1), q(t, 1)], col(m), { out: [0, cy, z - s] }); });
  };
  // a round band: its face (r0..r1 at z) or, with z1, the tube between z and z1 seen from inside (s 1) or outside (s -1)
  const band = (mat, cy, r0, r1, z, s, col, z1) => { for (let i = 0; i < 48; i++) { const t = i / 48 * 2 * Math.PI, n = (i + 1) / 48 * 2 * Math.PI, m = (t + n) / 2, q = (a, r, Z) => [Math.cos(a) * r, Math.max(0, cy + Math.sin(a) * r), Z]; if (cy + Math.sin(m) * r1 < 0) continue; if (z1 === undefined) G.face(mat, [q(t, r0, z), q(n, r0, z), q(n, r1, z), q(t, r1, z)], col, { out: [0, cy, z - s] }); else G.face(mat, [q(t, r0, z), q(n, r0, z), q(n, r0, z1), q(t, r0, z1)], col, { out: s > 0 ? [Math.cos(m) * r0 * 3, cy + Math.sin(m) * r0 * 3, z] : [0, cy, (z + z1) / 2] }); } };
  const rubble = (list) => { for (const [x, z, w, d, y, a, y0 = 0] of list) { K.sol(x - w / 2, y0, z - d / 2, x + w / 2, y0 + y, z + d / 2); G.at(x, y0, z, a); G.box('conc', -w / 2, y - 0.4, -d / 2, w / 2, y, d / 2, C.slab, 0.1); if (y > 0.45) G.box('block', -w / 2 + 0.2, 0, -d / 2 + 0.2, w / 2 - 0.15, y - 0.36, d / 2 - 0.2, C.moss, 0.1); O(); } };
  const chips = (x, z, y, n, w = 2) => { for (let i = 0; i < n; i++) { const k = 0.08 + R() * 0.22; G.at(x + (R() - 0.5) * w, y, z + (R() - 0.5) * w, R() * 3); G.box('conc', -k, 0, -k * 0.7, k, k * 0.9, k * 0.7, K.pick([C.conc, C.slab, C.dark]), 0.03); } O(); };
  const rebar = (x0, x1, z, s, y = WALK) => { for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.6) { const l = 0.4 + R() * 0.9; G.tube('rust', [[x, y - 0.12, z], [x + (R() - 0.5) * 0.2, y - 0.14, z + s * l * 0.6], [x + (R() - 0.5) * 0.4, y - 0.25 - R() * 0.6, z + s * l]], 0.02, C.rust, 5); } K.stripes(x0, s < 0 ? z : z - 0.35, x1, s < 0 ? z + 0.35 : z, y); };
  const open = (x, y, z, n, r) => { K.disc(V(x, y, z).addScaledVector(n, 0.02), n, 0, r * 0.93, 'conc', 0x07090b, 18); const u = V(0, 1, 0), w = n.clone().cross(u); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = a + 0.5, q = (t, d) => V(x, y, z).addScaledVector(u, Math.cos(t) * r).addScaledVector(w, Math.sin(t) * r).addScaledVector(n, d).toArray(), l = 0.15 + R() * 0.5; for (const o of [0, 1]) G.face('rust', [q(a, 0), q(b, 0), q((a + b) / 2, l)], C.rust, { out: V(x, y, z).addScaledVector(V(...q((a + b) / 2, 0)).sub(V(x, y, z)), o ? 3 : 0).toArray() }); } }; // torn end of a pipe
  const hanger = (x, z, y = HIGH - 1.24) => { G.box('metal', x - 0.85, y - 0.16, z - 0.1, x + 0.85, y, z + 0.1, C.steel); for (const k of [-0.8, 0.8]) G.tube('metal', [[x + k, y, z], [x + k, roofY(x + k) - 0.05, z]], 0.035, C.steel, 6); };

  K.vault(-13, -222, 13, -148, 8, 18, 'z', { ribs: 9.25, ribD: 0.7, ribW: 1.3, seg: 18 });
  // the ribs come down on buttresses, or on corbels where the wall is for running
  for (const [s, z, full] of [[-1, -152.6, 1], [1, -152.6, 1], [-1, -161.9, 1], [1, -161.9, 1], [-1, -171.1, 1], [1, -171.1, 0], [-1, -180.4, 1], [1, -180.4, 0], [-1, -189.6, 0], [1, -208.1, 1], [-1, -198.9, 0], [-1, -208.1, 1]]) {
    const a = s < 0 ? -13 : 12.1, b = s < 0 ? -12.1 : 13; if (full) K.block(a, 0, z - 0.7, b, 8, z + 0.7, { cap: true }); else { G.box('conc', a, 7.1, z - 0.7, b, 8.05, z + 0.7, C.conc, 0.06); G.box('conc', s < 0 ? -13 : 12.5, 6.4, z - 0.5, s < 0 ? -12.5 : 13, 7.1, z + 0.5, C.dark, 0.06); }
  }
  // the canal, end to end, and the water that has already taken the broken stretches
  K.water(-6, -221.6, 6, -148, WATER, { flow: [0, -3.4], foam: 0.75 }); for (const [x0, z0, x1, z1] of [[-13, -168, -6, -161], [6, -181, 13, -165], [6, -206.5, 13, -190], [-13, -203.6, -6, -201.4], [-13, -214, -6, -210], [6, -218, 13, -212]]) K.water(x0, z0, x1, z1, WATER, { flow: [x0 < 0 ? 0.6 : -0.6, -2.2], foam: 0.6 });

  // LEFT 1: rails of the maintenance line, and the cart that jammed on them
  K.floor(-13, -161, -6, -149.5, WALK); K.stairs(-6, -153.8, -4, -150.4, 'x-', 0, WALK, { rails: false }); K.rail(-6.1, -154, -6.1, -160.6, WALK, [[-158, -156.6]]);
  for (const x of [-10.7, -9.5]) { G.box('metal', x - 0.04, WALK, -161, x + 0.04, WALK + 0.12, -149.5, C.rust); G.tube('rust', [[x, WALK + 0.06, -161], [x + 0.1, WALK - 0.1, -162.2], [x + 0.4, WALK - 0.9, -163.4]], 0.045, C.rust, 5); } for (let z = -160.6; z < -149.6; z += 0.9) G.box('wood', -11, WALK, z - 0.12, -9.2, WALK + 0.05, z + 0.12, 0x5a4430);
  G.at(-10.2, WALK, -157.4, 0.16); G.box('metal', -1.05, 0.34, -1.6, 1.05, 0.5, 1.6, C.steel, 0.03); for (const x of [-1, 0.92]) G.box('sheet', x, 0.5, -1.55, x + 0.08, 1.35, 1.55, C.ochre, 0.02); for (const z of [-1.55, 1.47]) G.box('sheet', -1, 0.5, z, 1, 1.35, z + 0.08, C.ochre, 0.02); G.box('conc', -0.9, 0.5, -1.45, 0.9, 1.22, 1.45, C.dark); // the cart's body and its load of silt
  for (const x of [-0.78, 0.78]) for (const z of [-1, 1]) { G.tube('metal', [[x - 0.07, 0.26, z], [x + 0.07, 0.26, z]], 0.26, C.black, 14); K.disc(V(x + Math.sign(x) * 0.075, 0.26, z), V(Math.sign(x), 0, 0), 0, 0.26, 'metal', C.steel, 14); } for (const [x, a] of [[-0.45, 0.2], [0.1, -0.25], [0.5, 0.1]]) G.tube('rust', [[x, 1.3, -1.2], [x + a, 1.75, 1.7]], 0.11, C.pipe, 9);
  G.tube('metal', [[-0.8, 1.2, 1.6], [-0.8, 1.9, 1.8], [0.8, 1.9, 1.8], [0.8, 1.2, 1.6]], 0.035, C.ochre, 6); O(); K.sol(-11.3, WALK, -159, -9.1, WALK + 1.4, -155.8, 'metal2'); chips(-8.2, -157.6, WALK, 9, 2.6);
  K.block(-12.05, WALK, -155.6, -11.4, 4.2, -154.2, { mat: 'sheet', col: C.teal, bevel: 0.04 }); // valve cabinet: with the cart, the step up to the pipes
  rebar(-13, -6, -161, -1); rubble([[-8, -163.2, 2.6, 1.8, 1, 0.2], [-10.6, -164.8, 2, 2.2, 0.75, -0.3], [-7.8, -166.4, 1.7, 1.6, 1.15, 0.4]]); chips(-9, -164, WATER - 0.1, 10, 5);
  // LEFT 2: up the stairs to the gallery, through the bulkhead, and down the spillway
  K.floor(-13, -180.5, -6, -168, WALK); rebar(-13, -6, -168, 1); K.rail(-6.1, -176, -6.1, -169, WALK, [[-173.4, -171.6]], { lamps: 4 }); K.stairs(-11.6, -180.5, -7.4, -176.2, 'z-', WALK, GAL);
  K.floor(-13, -190, -6.2, -180.5, GAL); K.rail(-6.35, -189.8, -6.35, -180.7, GAL, [[-187.8, -183.2]]); K.cabinet(-12.55, WALK, -174, 'x+'); K.cabinet(-12.55, WALK, -175.9, 'x+', { w: 1.2, h: 1.7, col: C.steel });
  K.outfall(-6.18, 2.6, -188, 'x+', 0.8, { sound: false }); K.outfall(-6.18, 2.6, -182.6, 'x+', 0.8); K.outfall(-12.97, 6.7, -187.8, 'x+', 1, { bars: true, to: GAL + 0.05 });
  K.water(-12.9, -190, -6.3, -186, GAL + 0.04, { flow: [0.4, -2.8], foam: 0.8 }); K.ramp(-12.9, -201.5, -6.3, -190, 'z+', 0, GAL, { water: true }); K.block(-6.3, 0, -201.2, -5.9, 1, -190, { bevel: 0.05 }); for (const z of [-193, -196, -199]) { const y = GAL * (z + 201.5) / 11.5; G.box('conc', -6.3, 0.9, z - 0.35, -5.75, y + 0.35, z + 0.35, C.conc, 0.05); }
  // LEFT 3: steps out of the pool, the gap under the crane, the last platform
  K.stairs(-13, -206.5, -6.2, -203.4, 'z-', 0, WALK, { rails: false }); K.floor(-13, -210, -6, -206.5, WALK); rebar(-13, -6, -210, -1); K.floor(-13, -218, -6.4, -214, WALK); rebar(-13, -6.4, -214, 1); K.stairs(-6.4, -217.4, -4.6, -214.6, 'x-', 0, WALK, { rails: false }); rubble([[-9.6, -212, 2.4, 1.6, 0.8, 0.3]]);

  // RIGHT 1: the main that fell across the walkway. Slide under it; its torn end sprays the canal
  K.floor(6, -165, 13, -149.5, WALK); K.stairs(4, -153.8, 6, -150.4, 'x+', 0, WALK, { rails: false }); K.rail(6.1, -164.6, 6.1, -154, WALK, [[-161, -157.4]], { lamps: 3 });
  K.pipe([[11, 5.3, -148.1], [11, 5.3, -155.4]], 0.75); open(11, 5.3, -155.4, V(0, 0, -1), 0.75); G.box('conc', 10.2, 4.3, -153.3, 13, 4.56, -151.9, C.slab, 0.04); G.tube('metal', [[11, 6.05, -150], [11, roofY(11), -150]], 0.05, C.steel, 6);
  K.pipe([[12.98, 3.55, -159.2], [2.7, 3.55, -159.2]], 0.75, { every: 3.6 }); open(2.7, 3.55, -159.2, V(-1, 0, 0), 0.75); K.block(4.7, 0, -160.1, 5.9, 2.82, -158.3); K.stripes(6.1, -160, 12.9, -158.4, WALK); chips(9, -158, WALK, 14, 5);
  for (let k = 0; k < 5; k++) G.box('metal', 6.6 + k * 1.3, 2.86, -159.5, 7 + k * 1.3, 3, -158.9, k % 2 ? C.black : C.ochre); K.fall(2.5, -159.2, 3.7, WATER, 1.3, 'x-', { push: 1.5 }); // paint under the main marks the slide
  for (const x of [8.4, 11.6]) { G.tube('metal', [[x, 4.3, -159.2], [x, roofY(x) - 0.05, -159.2]], 0.025, C.steel, 5); G.tube('metal', [[x, 4.32, -160], [x, 4.4, -159.2], [x, 4.32, -158.4]], 0.05, C.steel, 6); }
  // RIGHT 2: the walkway fell; the wall is the road. Then through the bulkhead
  rebar(6, 13, -165, -1); K.runWall('z', 12.97, -1, -181, -165.4, WALK + 0.6, -1); rubble([[8.2, -167.2, 2.6, 2, 0.95, -0.25], [10.4, -170.2, 2.2, 1.7, 0.6, 0.35], [8.8, -174.6, 3, 2, 0.8, 0.15], [11, -178.2, 1.9, 2.1, 0.65, -0.4]]); chips(9, -172, WATER - 0.1, 14, 6);
  K.floor(6, -190, 13, -181, WALK); rebar(6, 13, -181, 1); rebar(6, 13, -190, -1); K.stairs(4, -189.4, 6, -186.4, 'x+', 0, WALK, { rails: false }); K.barrier(11.2, -188.2, 2.4, 'x', WALK, 1);
  // RIGHT 3: two piers of the old weir, one run each, then the platform
  K.block(12.1, 0, -198.4, 13, 7.4, -190.4); K.runWall('z', 12.07, -1, -198.2, -190.6, WALK + 0.6, -1); K.block(6, 0, -206.3, 7, 7.4, -198.2); K.runWall('z', 7.03, 1, -206.1, -198.4, WALK + 0.6, -1);
  rubble([[9.4, -194, 2.4, 1.8, 0.7, 0.3], [10.6, -201.6, 2.2, 2.2, 0.9, -0.2]]); K.floor(6, -212, 13, -206.5, WALK); rebar(7, 13, -206.5, 1); K.stairs(6.4, -215.2, 12.8, -212, 'z+', 0, WALK, { rails: false }); K.barrier(10.6, -211.2, 2.2, 'x', WALK, 1); K.rail(6.1, -211.8, 6.1, -207, WALK);

  // PIPES: up from the cart, along the left, over the canal, through the bulkhead on the right, to a torn end; then the crane's hook and the catwalk
  const py = HIGH - 0.62; K.pipe([[-12.98, py, -154.6], [-9.4, py, -154.6], [-9.4, py, -174.6], [8, py, -174.6], [8, py, -197]], 0.62, { every: 5.2 }); open(8, py, -197, V(0, 0, -1), 0.62); K.fall(8, -197.2, py - 0.1, WATER, 1, 'z-', { push: 0.8 });
  for (const z of [-158.5, -165, -171]) hanger(-9.4, z); for (const z of [-179, -188.5, -194.5]) hanger(8, z); for (const x of [-4.5, 3.6]) { G.box('metal', x - 0.1, HIGH - 1.4, -175.45, x + 0.1, HIGH - 1.24, -173.75, C.steel); for (const k of [-0.8, 0.8]) G.tube('metal', [[x, HIGH - 1.3, -174.6 + k], [x, roofY(x) - 0.05, -174.6 + k]], 0.035, C.steel, 6); }
  for (const [y, r, m, k] of [[7.5, 0.16, 'rust', C.pipe], [7.05, 0.09, 'metal', C.teal]]) for (const s of [-1, 1]) K.pipe([[s * 12.75, y, -148.1], [s * 12.75, y, -184.3]], r, { mat: m, col: k, every: 4.5, solid: false });
  K.catwalk(-12.9, -214.5, -8.6, -205.4, HIGH, { rail: 'x+' }); for (const z of [-206, -210, -214]) { G.tube('metal', [[-12.95, HIGH - 2.2, z], [-8.8, HIGH - 0.3, z]], 0.06, C.steel, 6); G.tube('metal', [[-8.7, HIGH, z], [-8.7, roofY(8.7) - 0.05, z]], 0.03, C.steel, 5); }

  // THE CRANE, off its rail at the right end: its hook block is the hook point
  for (const s of [-1, 1]) { const a = s < 0 ? -12.45 : 11.85; G.box('metal', a, 10.1, -216, a + 0.6, 10.5, -193, C.rust); for (let z = -215; z < -193; z += 4.4) G.box('metal', s < 0 ? -13 : 11.9, 9.5, z - 0.12, s < 0 ? -11.9 : 13, 10.1, z + 0.12, C.steel); }
  { const A = [-12.1, 10.7], B = [11.6, 9.7], n = 12, p = (i, dy, z) => [A[0] + (B[0] - A[0]) * i / n, A[1] + (B[1] - A[1]) * i / n + dy, z]; for (const z of [-204.6, -203.4]) { for (const y of [0, 1.1]) G.tube('metal', [p(0, y, z), p(n, y, z)], 0.1, C.ochre, 6); for (let i = 0; i < n; i++) G.tube('metal', [p(i, i % 2 ? 0 : 1.1, z), p(i + 1, i % 2 ? 1.1 : 0, z)], 0.055, C.ochre, 5); } for (let i = 0; i <= n; i += 2) for (const y of [0, 1.1]) G.tube('metal', [p(i, y, -204.6), p(i, y, -203.4)], 0.05, C.ochre, 5);
    for (let i = 0; i < 4; i++) { const q = p(i * 3, 0, 0), r = p(i * 3 + 3, 0, 0); K.sol(q[0], Math.min(q[1], r[1]), -204.7, r[0], Math.max(q[1], r[1]) + 1.1, -203.3, 'metal2'); }
    G.tube('metal', [[11.4, 10.8, -204], [11.2, roofY(11.2) + 0.1, -204]], 0.05, C.black, 5); K.cable([12, 10.3, -201], [10.4, 7.6, -204], 1.2, 0.04); K.cable([-6, 10.6, -203.4], [-1.5, 10.2, -203.4], 0.7); }
  G.box('metal', -5.7, 10.1, -204.8, -4.3, 10.5, -203.2, C.steel, 0.04); for (const k of [-0.18, 0.18]) G.tube('metal', [[-5 + k, 10.1, -204], [-5 + k, 8.9, -204]], 0.025, C.black, 4); G.box('metal', -5.5, 8, -204.35, -4.5, 8.9, -203.65, C.red, 0.08); K.sol(-5.6, 7.9, -204.5, -4.4, 9, -203.5, 'metal2'); G.tube('metal', [[-5, 8, -204], [-5, 7.5, -204], [-4.7, 7.2, -204], [-4.4, 7.45, -204]], 0.07, C.steel, 7);

  // THE BULKHEAD: a steel ring from wall to wall, its gate stuck half way up
  const { y: ry, r: rr, z: rz } = RING; for (const [z, s] of [[rz + 0.6, 1], [rz - 0.6, -1]]) band('metal', ry, rr, rr + 1.4, z, s, C.steel); band('metal', ry, rr, 0, rz - 0.6, 1, C.dark, rz + 0.6); band('metal', ry, rr + 1.4, 0, rz - 0.6, -1, C.steel, rz + 0.6); band('metal', ry, rr + 0.02, rr + 0.22, rz + 0.63, 1, C.red); for (const s of [1, -1]) holed('sheet', rz + s * 0.12, s, ry, rr + 1.3, () => 0x2c343a);
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, x = Math.cos(a) * (rr + 0.8), y = ry + Math.sin(a) * (rr + 0.8); if (y > 1.7) { G.box('metal', x - 0.08, y - 0.08, rz + 0.6, x + 0.08, y + 0.08, rz + 0.7, C.black); if (i % 4 === 2) { G.box('metal', x - 0.28, y - 0.17, rz + 0.6, x + 0.28, y + 0.17, rz + 0.72, C.black); G.box('glow', x - 0.2, y - 0.09, rz + 0.72, x + 0.2, y + 0.09, rz + 0.78, 0xff3a1c); } } }
  for (const s of [-1, 1]) { K.sol(s * 9.2, 0, rz - 0.6, s * 13, 3.4, rz + 0.6, 'metal2'); K.sol(s * 9.9, 3.4, rz - 0.6, s * 13, 18, rz + 0.6, 'metal2'); G.box('metal', s * 10.7 - 0.25, 8.6, rz + 0.6, s * 10.7 + 0.25, 8.7, rz + 1.1, C.steel); K.beacon(s * 10.7, 8.7, rz + 0.9, { r: 18, k: 4.2 }); }
  G.box('metal', -2.4, 12.05, rz + 0.3, 2.4, 12.3, rz + 0.62, C.black); G.box('glow', -2.2, 11.98, rz + 0.36, 2.2, 12.06, rz + 0.56, 0xff4a2a); K.light(0, 11.6, rz + 1.3, 22, 0xff4a26, 2.2, { vol: 0 }); // the alarm bar under the gate
  for (let x = -7.5; x < 7.4; x += 1) { const y = ry + Math.sqrt(rr * rr - Math.max(Math.abs(x), Math.abs(x + 1)) ** 2); G.box('sheet', x, 12.6, rz - 0.18, x + 0.98, Math.max(12.8, y + 0.3), rz + 0.18, C.pipe, 0.02); G.box('metal', x + 0.42, 12.6, rz + 0.18, x + 0.58, y, rz + 0.3, C.steel); } G.box('metal', -7.6, 12.3, rz - 0.25, 7.6, 12.75, rz + 0.25, C.steel, 0.03); for (let k = 0; k < 19; k++) G.box('metal', -7.6 + k * 0.8, 12.32, rz + 0.25, -7.2 + k * 0.8, 12.72, rz + 0.27, k % 2 ? C.black : C.ochre); K.sol(-7.6, 12.3, rz - 0.25, 7.6, 16, rz + 0.25, 'metal2');
  for (const s of [-1, 1]) G.tube('metal', [[s * 5, 12.7, rz + 0.35], [s * 5, roofY(5) - 0.05, rz + 0.35]], 0.06, C.black, 5); K.sign('COMPUERTA 9', 'BLOQUEADA', 0, 13.8, rz + 0.3, 'z+', 4.2, { bg: '#8e2417', fg: '#f0e6d2' });

  // THE MOUTH: head wall, collar, sleeve, what is left of the grille, and the railing where the city starts
  const m = MOUTH; holed('conc', m.z, 1, m.y, m.r, (a) => (Math.sin(a) < -0.45 ? C.moss : C.conc)); band('conc', m.y, m.r, 0, -221.9, 1, C.slab, m.z + 0.8); band('conc', m.y, m.r, m.r + 1.1, m.z + 0.8, 1, C.conc); band('conc', m.y, m.r + 1.1, 0, m.z, -1, C.slab, m.z + 0.8); band('rust', m.y, m.r + 0.02, m.r + 0.3, m.z + 0.84, 1, C.rust);
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, x = Math.cos(a) * (m.r + 0.75), y = m.y + Math.sin(a) * (m.r + 0.75); if (y > 0.3) G.box('metal', x - 0.09, y - 0.09, m.z + 0.8, x + 0.09, y + 0.09, m.z + 0.92, C.steel); }
  for (const s of [-1, 1]) { K.sol(s * 6, 0, -222, s * 13, 18, m.z - 0.02); K.sol(s * 4.6, 0, -222, s * 6, 1.4, m.z + 0.8); K.sol(s * 4.4, 8.7, -222, s * 6, 10.6, m.z + 0.8); K.sol(s * 6, 0.7, m.z, s * 7, 9, m.z + 0.8); } K.sol(-6, 10.6, -222, 6, 18, m.z + 0.8); K.sol(-6, 0, -222, 6, 11, -220.9);
  for (const [x, l] of [[-4.6, 2.2], [-3.4, 1.1], [3.1, 0.9], [4.3, 2.9], [5.2, 4.2]]) { const y = m.y + Math.sqrt(m.r ** 2 - x * x); G.tube('rust', [[x, y, m.z - 0.4], [x, y - l * 0.7, m.z - 0.4], [x + (R() - 0.5) * 0.5, y - l, m.z - 0.9]], 0.07, C.rust, 6); } K.rail(-4.1, -220.7, 4.1, -220.7, 0, [], {}); G.box('conc', -4.4, 0, -221, 4.4, 0.4, -220.5, C.slab, 0.04);
  K.sign('DESCARGA', 'RÍO · CUIDADO CON LA CORRIENTE', 0, 13.6, m.z + 0.02, 'z+', 5, { bg: '#17343a', fg: '#e9e2cf' });
  // the city outside: the painted night, laid out by viewing angle, so it stays far away however close you come
  { const tex = (f) => { const t = c.texLoader.load('textures/astra/backdrop/' + f + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; };
    const p = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 11), new THREE.ShaderMaterial({ uniforms: { uSky: { value: tex('Sky_Night') }, uCity: { value: tex('Skyline_Night') }, uCloud: { value: tex('Clouds_Night') }, uTime: c.PAINT.uTime }, vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D uSky, uCity, uCloud; uniform float uTime; varying vec3 vW;
void main() { vec3 d = vW - cameraPosition; vec2 a = d.xy / max(0.05, -d.z); a.y += 0.012;
  vec3 col = texture2D(uSky, vec2(0.277 + (a.x - 0.05) / 1.65, clamp(0.55 + (a.y - 0.19) / 0.55, 0.01, 0.99))).rgb * 1.5; float moon = exp(-dot(a - vec2(0.05, 0.19), a - vec2(0.05, 0.19)) * 22.0);
  vec4 k = texture2D(uCloud, vec2(0.43 + a.x / 1.5 + uTime * 0.0002, clamp(0.12 + (a.y - 0.02) / 0.5, 0.0, 0.99))); col = mix(col, k.rgb * 1.5, k.a * 0.85); col += vec3(0.20, 0.34, 0.55) * moon * 0.55;
  vec4 s = texture2D(uCity, vec2(0.543 + a.x / 1.2, clamp(0.16 + a.y / 0.4, 0.02, 0.99))); col = mix(col, s.rgb * 1.75, s.a);
  col = mix(col, vec3(0.13, 0.22, 0.38), 0.7 * (1.0 - smoothstep(-0.12, 0.02, a.y))); gl_FragColor = vec4(col * vec3(0.86, 1.02, 1.16) * (1.35 + 1.5 * smoothstep(12.0, 60.0, length(d))) + vec3(0.05, 0.09, 0.15) * smoothstep(12.0, 60.0, length(d)), 1.0); }` })); p.position.set(0, 5.2, -221.75); K.keep(p); }
  // moonlight coming in: a hollow beam that fades up the tunnel
  { const g = new THREE.BufferGeometry(), P = [], N = [], T = [], I = [], n = 48; for (let j = 0; j <= 6; j++) for (let i = 0; i <= n; i++) { const t = j / 6, a = i / n * 2 * Math.PI, r = 5.9 + t * 1.1; P.push(Math.cos(a) * r, m.y - t * 2 + Math.sin(a) * r, m.z + t * 34); N.push(Math.cos(a), Math.sin(a), 0); T.push(t); if (j < 6 && i < n) { const k = j * (n + 1) + i; I.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('t', new THREE.Float32BufferAttribute(T, 1)); g.setIndex(I);
    const b = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: c.PAINT.uTime }, vertexShader: 'attribute float t; varying float vT; varying vec3 vW, vN; void main() { vT = t; vN = normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform float uTime; varying float vT; varying vec3 vW, vN; void main() { vec3 v = cameraPosition - vW; float D = length(v), f = pow(abs(dot(normalize(vN), v / D)), 1.3), s = 0.75 + 0.25 * sin(atan(vN.y, vN.x) * 11.0 + sin(uTime * 0.1) * 2.0); float a = f * s * pow(1.0 - vT, 1.6) * smoothstep(0.0, 0.03, vT) * smoothstep(1.0, 8.0, D) * 0.30; gl_FragColor = vec4(vec3(0.36, 0.58, 0.95) * a, 1.0); }' })); b.renderOrder = 4; c.scene.add(b); }
  K.light(0, 5.4, -216.4, 34, 0xa9ccff, 3.4, { vol: 0 }); K.light(0, 8.5, -199, 26, 0x8fb8ff, 1.5, { vol: 0 });

  // lamps, one for each thing you have to read; red beacons for the alarm
  K.lamp(-12.1, 4.7, -152.6, 'x+', { r: 15 }); K.lamp(12.1, 4.2, -161.9, 'x-', { r: 15 }); K.lamp(-12.1, 4.7, -171.1, 'x+', { r: 15 }); K.lamp(12.97, 5.3, -173, 'x-', { r: 15 }); K.lamp(-12.97, 7.4, -193.4, 'x+', { r: 15 }); K.lamp(12.8, 9.5, -200.4, 'x-', { r: 17, k: 2.1 }); // high, so the piers do not throw their shadow on the vault
  K.skylight(0, -166.5, roofY(0) - 0.35, 1.8, 0, { r: 22, k: 1.5 });
  for (const [x, y, z] of [[-12.3, 5.4, -161.9], [12.3, 5.6, -152.6]]) { G.box('metal', x - 0.3 * Math.sign(x) - 0.25, y - 0.1, z - 0.2, x + 0.25, y, z + 0.2, C.steel); K.beacon(x - 0.3 * Math.sign(x), y, z, { r: 13, k: 2 }); }
  // wear: signs, drips, moss, cables, side drains
  K.sign('SALIDA AL RÍO', '↓  70 m', 12.95, 6.2, -156.6, 'x-', 3.6); K.sign('TÚNEL DE DESCARGA', 'NO ENTRAR CON ALARMA ACTIVA', -12.95, 5.9, -157.2, 'x+', 4, { bg: '#8e2417', fg: '#f0e6d2' });
  for (const [x, z, y] of [[-12.97, -166, 4.6], [-12.97, -178, 5.4], [-12.97, -196, 6], [-12.97, -211.6, 4.8]]) K.drip(x, y, z, 'x+', 2.6, 3.8); for (const z of [-156, -168, -177, -203.6, -210]) K.drip(12.97, 4.8, z, 'x-', 2.6, 3.8); for (const x of [-11.6, 11.4]) K.drip(x, 6.4, m.z + 0.03, 'z+', 2.6, 5);
  // the last platforms: overflow drains in the head wall, the way up to the catwalk, what the crew left behind
  K.outfall(-9.6, 4.3, m.z + 0.03, 'z+', 0.75, { to: WALK + 0.03, sound: false }); K.outfall(9.6, 3.6, m.z + 0.03, 'z+', 0.75); K.ladder(-12.95, WALK, -215.6, 'x+', 9); K.cabinet(-12.55, WALK, -208.1 - 1.7, 'x+', { w: 1.3, h: 1.8, col: C.ochre }); K.pipe([[12.7, 0.3, -211], [12.7, 8, -211]], 0.2, { every: 2.4, solid: false }); K.pipe([[12.72, 0.3, -211.6], [12.72, 8, -211.6]], 0.11, { mat: 'metal', col: C.teal, solid: false });
  for (const [x, y, z, w, h] of [[11.2, 0, -208.4, 1.3, 1.15], [11.4, 1.15, -208.2, 0.9, 0.8], [10, 0, -207.9, 1, 0.85]]) { G.box('wood', x, WALK + y, z, x + w, WALK + y + h, z + w, 0x8a6a42, 0.03); for (const k of [0.06, h - 0.2]) G.box('wood', x - 0.03, WALK + y + k, z - 0.03, x + w + 0.03, WALK + y + k + 0.14, z + w + 0.03, 0x6d5232); } K.sol(11.2, WALK, -208.4, 12.5, WALK + 1.95, -207.1, 'wood'); K.sol(10, WALK, -207.9, 11, WALK + 0.85, -206.9, 'wood');
  for (const z of [-164, -176.6, -195.5]) K.moss(-12.98, 5 + R(), z, 'x+', 3); for (const z of [-167.5, -178.6, -205]) K.moss(12.98, 6, z, 'x-', 2.6); for (const [x, y] of [[-3.6, 9.4], [2.2, 10.2], [5.4, 7.2], [-5.6, 6.8]]) K.moss(x, y, m.z + 0.86, 'z+', 2, 60);
  for (const [z0, z1] of [[-148.3, -161.9], [-161.9, -171.1], [-171.1, -184.2]]) for (const s of [-1, 1]) K.cable([s * 12.3, 8.6, z0], [s * 12.3, 8.6, z1], 0.7 + R() * 0.5, 0.035);
  K.outfall(12.97, 4.4, -183.2, 'x-', 0.5, { to: WALK + 0.03 }); K.outfall(-12.97, 4, -165, 'x+', 0.65); K.outfall(12.97, 4.2, -203.6, 'x-', 0.7);
  for (const [x, z] of [[-6.02, -159], [6.02, -163], [6.02, -183.5]]) { const s = Math.sign(-x); G.box('metal', x, 0, z - 0.14, x + s * 0.03, WALK - 0.16, z + 0.14, 0xd8d2c0); for (let y = 0.1; y < 1.3; y += 0.2) G.box('metal', x + s * 0.03, y, z - 0.14, x + s * 0.04, y + 0.05, z + (y % 0.4 < 0.2 ? 0.1 : 0), C.black); } // water gauges
  rubble([[4.4, -168.5, 1.6, 1.3, 0.55, 0.4], [-4.6, -178.4, 1.5, 1.8, 0.7, 0.3], [4.6, -195, 1.5, 1.6, 0.6, -0.3]]); K.barrier(3.8, -180, 2.2); K.barrier(-3.6, -197.5, 2.2);
  Object.assign(S.marks, { 'F left': [-8, -171, WALK], 'F gallery': [-9, -183, GAL], 'F right': [8, -186, WALK], 'F pipes': [8, -192, HIGH], 'F platform': [9, -209, WALK], 'F mouth': [0, -219, 0] });

  // THE FLOOD: a level sheet with a breaking front, moved by flow()
  const sheet = K.water(-12.98, -1, 12.98, 0, 0, { box: [-99, -999, 99, 999], flow: [0, -6], foam: 1.3, deep: 0x12292c, shallow: 0x37686a }); c.STORY.cover.splice(c.STORY.cover.indexOf(sheet), 1); sheet.geometry.translate(0, 0, 0.5); sheet.frustumCulled = false;
  const prof = [[-3, 2.7, 0.3], [-1.4, 2.8, 0.5], [-0.3, 3.15, 0.8], [0.5, 3.2, 1], [1, 2.8, 1], [0.95, 2.2, 0.55], [0.7, 1.5, 0.3], [0.9, 0.95, 0.6], [1.7, 0.6, 1], [3.6, 0.37, 0.75]], g = new THREE.BufferGeometry(), P = [], F = [], I = [], n = 60;
  prof.forEach(([a, y, f], j) => { for (let i = 0; i <= n; i++) { P.push(-12.98 + 25.96 * i / n, y, -a); F.push(f); if (j < prof.length - 1 && i < n) { const k = j * (n + 1) + i; I.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); } } }); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('f', new THREE.Float32BufferAttribute(F, 1)); g.setIndex(I);
  const { uTime, uNoise, uLampW, uLampC, uLampN } = c.PAINT, { w_on } = W, front = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { w_on, uTime, uNoise, uLampW, uLampC, uLampN },
    vertexShader: 'attribute float f; uniform float uTime; varying vec3 vW; varying float vF; varying vec2 vQ; void main() { vF = f; vQ = position.xy; vec3 p = position; float a = sin(p.x * 0.9 + uTime * 3.1) + sin(p.x * 2.3 - uTime * 4.7) * 0.6 + sin(p.x * 4.9 + uTime * 7.0) * 0.3, k = smoothstep(0.5, 2.8, p.y); p.y += a * 0.2 * k; p.z += (sin(p.x * 0.55 - uTime * 1.3) * 0.7 + a * 0.22) * smoothstep(3.0, 1.0, p.z); vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime, w_on; uniform sampler2D uNoise; uniform vec4 uLampW[12]; uniform vec3 uLampC[12]; uniform int uLampN; varying vec3 vW; varying float vF; varying vec2 vQ;
void main() { float a = texture2D(uNoise, vec2(vQ.x * 0.09, vQ.y * 0.16 - uTime * 0.5)).r, b = texture2D(uNoise, vec2(vQ.x * 0.31 + 0.4, vQ.y * 0.38 - uTime * 0.85)).r, e = smoothstep(0.62, 0.95, a * 0.55 + b * 0.5 + vF * 0.36); if (w_on > 0.5) { float w = max(fwidth(e), 0.01); e = 0.3 * smoothstep(0.15 - w, 0.15 + w, e) + 0.7 * smoothstep(0.45 - w, 0.45 + w, e); }
  vec3 N = normalize(cross(dFdx(vW), dFdy(vW))), V = normalize(cameraPosition - vW); if (dot(N, V) < 0.0) N = -N; vec3 lit = vec3(0.17, 0.23, 0.26);
  for (int i = 0; i < 12; i++) { if (i >= uLampN) break; vec3 l = uLampW[i].xyz - vW; float L = length(l); if (L < 40.0) lit += uLampC[i] * (0.35 + 0.65 * max(dot(N, l / L), 0.0)) * 0.6 / (1.0 + L * L * 0.02); }
  gl_FragColor = vec4(mix(mix(vec3(0.03, 0.10, 0.11), vec3(0.10, 0.27, 0.27), a), vec3(0.80, 0.92, 0.92) * (0.7 + 0.4 * b), e) * lit * 1.5, 1.0); }` })); front.frustumCulled = false; c.scene.add(front);
  front.visible = sheet.visible = false; S.flood = { front, sheet };
}
export function flow(K) {
  const { c, S, V } = K, { P, SPAWN, STORY } = c, M = 'MISIÓN 2', TOP = 3.1, f = S.flood, inF = (e) => e.pos.z < -146.5 && Math.abs(e.pos.x) < 13;
  let on = false, over = false, z = 0, wait = 0, hit = 0, beat = 0, down = false, last = 0, spray = 0, sink = 0; const bang = V();
  const drown = (e) => { e.dead = true; e.group.visible = false; e.bar.visible = e.tele.visible = false; e.arrow?.remove(); };
  const place = () => { f.front.position.set(0, -sink, z); f.sheet.position.set(0, 2.7 - sink, z + 2.9); f.sheet.scale.z = Math.max(1, -122 - z); };
  const crack = c.decal('Spiderweb_Plaster_Crack', -8.5, 3.5, -148.06, 3, 3, Math.PI); crack.visible = false; // made with the level, so its picture is ready when the wall breaks
  const start = () => {
    on = true; z = -136; wait = 1.6; last = P.pos.z; f.front.visible = f.sheet.visible = true; c.hold(f.front, f.sheet); c.setCheckpoint(0, -153, 0); c.story.objective(M, '¡Corre! Llega a la salida'); c.sw('explosion', { p: V(0, 4, -142), v: 0.8, ref: 14 }); c.shake(0.35);
    // the storyboard's four shots, each shorter than the last. The water only plays its part here: the real chase starts behind you when they end
    crack.visible = true;
    const jet = () => { let t = 0; c.tasks.push((dt) => { if ((t += dt) > 0.7) for (let i = 0; i < 5; i++) c.px(V(-8.7, 3.4, -148.1), { v: V(1.1 + Math.random() * 0.5, 0.5 + Math.random() * 0.4, -3.6 - Math.random() * 1.6), g: 7, s: 0.05, s1: 0.18, c: 0xa9c4c8, a: 0.5, l: 0.6, cell: 2, add: 0, sp: 1 }); return c.CINE.on && c.CINE.i < 1; }); };
    c.tasks.push((dt) => { if (!c.CINE.on) { z = -136; place(); return false; } if (c.CINE.i === 1) z = Math.max(-146, z - dt * 5); else if (c.CINE.i > 1) z = P.pos.z + 5.5; if (c.CINE.i === 2) for (const a of STORY.allies.slice(0, 2)) if (a.hold) a.pos.z = a.hold.z = P.pos.z + 0.6; place(); return true; });
    c.cine([
      { t: 2, mm: [60], f: 2, cam: [[-7, 2.7, -152]], look: [[-8.5, 3.4, -148]], on: () => { c.stage(P, 0, 0, -153, 0); jet(); } },
      { t: 2.4, mm: [18], f: 8, shake: 0.03, cam: [[0.4, 1.1, -157]], look: [[0, 3, -140]], on: () => { c.stage(P, 5.4, 0, -159, 0); c.shake(0.5); }, say: [c.KELLY('¡Se rompió el depósito! ¡No miren atrás, corran!')] },
      { t: 1.5, mm: [85], f: 2.8, shake: 0.012, cam: [c.by(P, 7.5, 0.5, -0.35)], look: [c.by(P, 0, 0.1, -0.35)], walk: [0, -156.6], on: () => { c.stage(P, 0, 0, -149.4, 0, { clip: null }); [0, 1].forEach((i) => { const a = STORY.allies[i]; c.stage(a, i ? 1.3 : -1.3, 0, -148.8, 0, { clip: 'Sprint_Loop' }); }); } },
      { t: 1.6, mm: [55], f: 2.8, roll: 0.13, shake: 0.02, cam: [c.by(P, -1.9, 0.5, 0.12)], look: [c.by(P, 30, 0.6, 1.2)], focus: [c.by(P, -0.1), c.by(P, 40)], on: () => c.stage(P, 0, 0, -153, 0) },
    ], 0);
    c.noxEmit('Ambiance_Waterfall_Strong', 0, 2, z, 0.9, 50); const roar = c.NOX.emit[c.NOX.emit.length - 1];
    c.tasks.push((dt) => {
      if (over) { sink += dt * 0.75; place(); if (sink < TOP + 0.4) return true; f.front.visible = f.sheet.visible = false; c.NOX.emit.splice(c.NOX.emit.indexOf(roar), 1); roar.src?.gain.gain.setTargetAtTime(0, roar.src.gain.context.currentTime, 1.5); return false; }
      if (c.CINE.on) return true;
      // back at the checkpoint (a death, or any other jump back): the water starts again behind it
      if (P.downT > 0) { down = true; last = P.pos.z; return true; }
      if (down || P.pos.z - last > 5) { down = false; z = SPAWN.z + 14; wait = 2; hit = 0; } last = P.pos.z;
      const gap = z - P.pos.z; hit -= dt; if ((wait -= dt) < 0 && gap > -2.5) z -= dt * Math.min(11, Math.max(1.4, 5 + (gap - 9) * 0.4)); z = Math.max(z, -212); // about 5 m/s at 9 m behind; slower when it has you, faster when you run away
      if (gap < 1.1 && P.pos.y < TOP - 0.3 && hit <= 0) { hit = 1; wait = 0.7; c.hurtPlayer(12, V(0, 0, -1.3)); c.sw('hit_wet', { v: 0.8 }); }
      for (const e of c.enemies) if (!e.dead && inF(e) && e.pos.z > z + 0.6 && e.pos.y < TOP - 0.6) drown(e);
      for (const a of STORY.allies) if (a.pos.z > z - 1.5 && a.pos.y < TOP) { a.pos.copy(P.pos); a.pos.z += Math.min(1, Math.max(0, gap - 2.5)); a.vel.set(0, 0, 0); }
      const near = Math.max(0, 1 - Math.abs(gap) / 26); if ((beat -= dt) < 0) { beat = 0.45 + Math.random() * 0.4; c.shake(0.05 + near * 0.09); if (Math.random() < 0.3) c.sw('debris', { p: bang.set((Math.random() - 0.5) * 18, 2, z), v: 0.6, ref: 8 }); }
      for (spray += dt * (c.Q.low ? 14 : 34); spray > 1; spray--) c.px(V((Math.random() - 0.5) * 25, 1.4 + Math.random() * 1.9, z - 0.8), { v: V((Math.random() - 0.5) * 3, 1.5 + Math.random() * 4, -4 - Math.random() * 4), g: 11, s: 0.35, s1: 1.5, c: 0xa9c4c8, a: 0.55, l: 0.75, cell: 2, add: 0, sp: 1 });
      roar.p.z = z; if (roar.src?.panner) roar.src.panner.positionZ.value = z; place(); return true;
    });
  };
  c.zone(-13, -165, 13, -149.8, start);
  c.zone(-13, -190, 13, -157, () => c.encounter('F1', [[['peon', -1.5, -176, 0, { drop: 0 }], ['peon', 1.2, -177.5, 0, { drop: 0 }], ['peon', -0.4, -180, 0, { drop: 0 }], ['gunner', 7.6, -187.6, WALK, { drop: 0 }]]]));
  c.zone(-13, -222, 13, -186, () => { c.setCheckpoint(0, -188, 0); c.story.say([c.line(0, '¡Veo la luna! ¡Ya casi!')]); c.encounter('F2', [[['peon', 1.5, -205, 0, { drop: 0 }], ['peon', -1.5, -206, 0, { drop: 0 }], ['gunner', 9, -209.6, WALK, { drop: 0 }]]]); });
  c.pickup(-8.4, GAL, -182.4, 'health'); c.pickup(8, HIGH, -191.5, 'ult');
  c.zone(-13, -222, 13, -215.4, () => {
    over = true; sink = TOP + 0.4; for (const e of c.enemies) if (!e.dead && inF(e)) drown(e); c.hookOff(); P.hang = P.mantle = null; /* a climb in progress would carry on through the scene */
    const al = (i) => STORY.allies[i], at = (e, x, z0) => { if (e) { e.pos.set(x, 0, z0); e.vel.set(0, 0, 0); } };
    c.cine([
      { t: 5, mm: [35], f: 5.6, cam: [[0, 2, -203], [0, 1.9, -207]], look: [[0, 3.3, -222]], focus: [[0, 1.4, -218.6]], on: () => { c.stage(P, 0, 0, -218.6, 0); c.stage(al(0), -1.05, 0, -218.3, 0); c.stage(al(1), 1.05, 0, -218.2, 0); }, say: [c.KELLY('Los tengo otra vez en pantalla. Respiren.')] },
      { t: 4, mm: [50], f: 4, cam: [[3.7, 1.62, -220.3]], look: [[0, 1.48, -218.35]], focus: [[0.2, 1.5, -218.5]], say: [c.line(0, 'Huele a río. Nunca me había gustado tanto.')] },
      { t: 4, mm: [50], f: 1.4, cam: [c.by(al(0) || P, -1.25, 0.42, 0.03)], look: [c.by(al(0) || P, 6, -0.35, -0.1)], focus: [c.by(al(0) || P, 0.55), [-12, 6, -330]], on: () => { const a = al(0); if (a) c.stage(a, -1.05, 0, -218.3, 0, { reach: { r: c.by(a, 0.62, 0.3, -0.24) } }); }, say: [c.line(1, 'Mira. Olocuilta sigue en pie.')] },
      { t: 7, mm: [30, 24], f: 8, cam: [[0, 2.4, -208], [0, 6.2, -190]], look: [[0, 3.2, -222], [0, 5, -222]], on: () => { const a = al(0); if (a) c.stage(a, -1.05, 0, -218.3, 0); }, say: [c.KELLY('Mandaré a alguien por ustedes. Buen trabajo, equipo.')] },
    ], 0).then(() => { c.story.toast('Misión 2 completada', 'Alcantarillas de Olocuilta', 6); c.story.objective(''); c.later(6, () => c.nextLevel(3)); });
  });
}
