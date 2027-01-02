// A · BAJADA: the way down from the street. No fight: it teaches the two networks (wet floor and steps below, wall runs and pipes above) and shows the first water.
// The canal starts under the shaft and runs to -z, to the drains. x -10..10, z 64..118, vault 12 m.
import { WALK, HIGH, WATER } from './plan.js';
export function build(K) {
  const { G, C, R } = K;
  K.vault(-10, 64, 10, 118, 6.2, 12, 'z', { ribs: 9, sky: [111, 87] });
  // the landing: where the squad came down, 1.5 m over the canal, with the old spillway falling from it
  K.floor(-10, 101, -4, 118, WALK); K.floor(4, 101, 10, 118, WALK); K.floor(-4, 108, 4, 118, WALK);
  K.ramp(-3.2, 96, 3.2, 108, 'z+', 0, WALK, { water: true }); K.block(-4, 0, 96, -3.2, WALK, 108, { bevel: 0.08 }); K.block(3.2, 0, 96, 4, WALK, 108, { bevel: 0.08 });
  K.ladder(-9.2, WALK, 111, 'x+', 11); K.outfall(0, 4.4, 117.95, 'z-', 1.5, { bars: true, to: WALK + 0.05 }); K.water(-2.4, 108, 2.4, 117.9, WALK + 0.04, { flow: [0, -2.4], foam: 0.7 });
  K.rail(-4.1, 108.2, -4.1, 101, WALK, []); K.rail(4.1, 108.2, 4.1, 101, WALK, []);
  K.cabinet(8.9, WALK, 113.5, 'x-'); K.cabinet(8.9, WALK, 111.6, 'x-', { w: 1.2, h: 1.7, col: C.steel }); K.cable([8.9, WALK + 2.1, 113.5], [9.6, 7, 106], 0.5); K.cable([9.6, 7, 106], [9.6, 7, 88], 1.1);
  K.sign('COLECTOR 7', 'ANDA · OLOCUILTA', -9.95, 5.2, 104, 'x+', 3.6); K.sign('RED DE DRENAJE', '↓  60 m', 9.95, 5.2, 98, 'x-', 3.6, { bg: '#17343a', fg: '#e9e2cf' });
  // left walkway: whole, then broken (the first wall run), then whole again
  K.floor(-10, 89, -4, 101, WALK); K.floor(-10, 64.5, -4, 77.5, WALK);
  for (const [x, z, w, d, y, a] of [[-8.4, 87.4, 2.2, 1.6, 0.9, 0.25], [-5.6, 86.2, 1.8, 1.9, 0.62, -0.3], [-7.4, 79.6, 2.4, 1.5, 0.7, 0.2]]) { K.sol(x - w / 2, 0, z - d / 2, x + w / 2, y, z + d / 2); G.at(x, 0, z, a); G.box('conc', -w / 2, y - 0.45, -d / 2, w / 2, y, d / 2, C.slab, 0.1); G.box('block', -w / 2 + 0.2, 0, -d / 2 + 0.2, w / 2 - 0.2, y - 0.4, d / 2 - 0.2, C.moss, 0.1); G.at(0, 0, 0); }
  for (const z of [89, 77.5]) for (let i = 0; i < 9; i++) { const s = z > 80 ? -1 : 1, x = -9.6 + i * 0.66, l = 0.35 + R() * 0.7; G.tube('rust', [[x, WALK - 0.1, z], [x + (R() - 0.5) * 0.2, WALK - 0.12, z + s * l * 0.6], [x + (R() - 0.5) * 0.4, WALK - 0.2 - R() * 0.5, z + s * l]], 0.018, C.rust, 5); } // bent rebar
  K.runWall('z', -9.97, 1, 76, 91, WALK + 0.6, -1); K.stripes(-10, 89, -4, 89.35, WALK); K.stripes(-10, 77.15, -4, 77.5, WALK);
  // right walkway, unbroken: the simple way
  K.floor(4, 64.5, 10, 101, WALK); K.rail(4.1, 101, 4.1, 70, WALK, [[84, 87]], { lamps: 9 }); K.rail(-4.1, 101, -4.1, 89.3, WALK); K.rail(-4.1, 77.2, -4.1, 70, WALK);
  // buttresses that carry the ribs, with the waterline on them; between them the lamps
  for (const z of [100, 82, 73]) for (const s of [-1, 1]) { if (s < 0 && z === 82) continue; K.block(s < 0 ? -10 : 9.1, 0, z - 0.6, s < 0 ? -9.1 : 10, 6.2, z + 0.6, { cap: true }); }
  K.lamp(9.95, 4.4, 91, 'x-', { r: 15 }); K.lamp(-9.95, 4.4, 95.5, 'x+', { r: 14 }); K.lamp(9.95, 4.4, 77.5, 'x-', { r: 14 }); K.lamp(-9.95, 4.4, 69, 'x+', { r: 14 });
  // the high way: a main hung on the right, reached from the crates, that leads the eye and the hook to the door
  K.pipe([[7.6, HIGH - 0.75, 105], [7.6, HIGH - 0.75, 66], [7.6, 0.4, 66]], 0.62, { every: 5.5 }); for (const z of [102, 91, 80, 69]) { G.box('metal', 6.75, HIGH - 0.95, z - 0.1, 8.45, HIGH - 0.8, z + 0.1, C.steel); G.tube('metal', [[6.8, HIGH - 0.85, z], [6.8, 10.2, z]], 0.035, C.steel, 6); G.box('metal', 8.3, HIGH - 0.95, z - 0.1, 10, HIGH - 0.75, z + 0.1, C.steel); }
  K.pipe([[-9.55, 7.4, 117.5], [-9.55, 7.4, 64.5]], 0.2, { every: 4, solid: false }); K.pipe([[-9.6, 6.85, 117.5], [-9.6, 6.85, 64.5]], 0.11, { col: C.teal, mat: 'metal', solid: false });
  G.at(7.6, WALK, 106.6, 0); for (const [x, y, z, w, h] of [[-0.8, 0, -0.8, 1.7, 1.25], [-0.4, 1.25, -0.5, 1.2, 1.05]]) { G.box('wood', x, y, z, x + w, y + h, z + w, 0x8a6a42, 0.03); for (const k of [0.06, h - 0.2]) G.box('wood', x - 0.03, y + k, z - 0.03, x + w + 0.03, y + k + 0.14, z + w + 0.03, 0x6d5232); } G.at(0, 0, 0); K.sol(6.8, WALK, 105.8, 8.5, WALK + 1.25, 107.5, 'wood'); K.sol(7.2, WALK + 1.25, 106.1, 8.4, WALK + 2.3, 107.3, 'wood');
  // side drains and the canal
  K.outfall(-9.98, 5.5, 83, 'x+', 0.6, { to: 0.35 }); K.outfall(9.98, 3.4, 95, 'x-', 0.55, { to: WALK + 0.03 });
  K.water(-4, 64, 4, 96, WATER, { flow: [0, -1.6], foam: 0.45 }); K.water(-10, 77.5, -4, 89, WATER, { flow: [0.3, -0.8], foam: 0.5 });
  // out of the canal and off the walkways, before the door
  K.stairs(-4, 72, -2.6, 74, 'x-', 0, 0.3, { rails: false }); K.stairs(-3.9, 65.2, -2, 69.2, 'z+', 0, WALK, { rails: false }); K.stairs(2, 65.2, 3.9, 69.2, 'z+', 0, WALK, { rails: false });
  for (const [x, z] of [[-9.97, 98], [-9.97, 71]]) K.drip(x, 4.4, z, 'x+', 2.4, 3.4); for (const z of [106, 88, 75]) K.drip(9.97, 4.4, z, 'x-', 2.4, 3.6);
  for (const z of [86.5, 80, 93]) K.moss(-9.98, 4.2 + R(), z, 'x+', 3); for (const z of [94, 84]) K.moss(9.98, 3.2, z, 'x-', 2);
  K.S.marks['A walkway'] = [-7, 70, WALK]; K.S.marks['A pipe'] = [7.6, 90, HIGH - 0.13];
}
export function flow(K) {
  const { c, S } = K, M = 'MISIÓN 2';
  c.later(1.2, () => { c.story.toast('Alcantarillas', 'Colector 7, bajo Olocuilta', 4); c.story.objective(M, 'Sigue el agua hasta la red de drenaje'); });
const { P, stage, by, sq } = c;
  c.later(1.6, () => c.cine([
    { t: 4, mm: [30, 34], f: 5.6, cam: [[0, 0.72, 93]], look: [[0, 3, 112]], focus: [[0, 2.4, 109]], on: () => { stage(P, 0, WALK, 108.9, 0); stage(sq(1), -1.15, WALK, 109.6, -0.1); stage(sq(2), 0.62, WALK, 108.2, 0.15); } },
    { t: 4, mm: [50], f: 2.8, cam: [[-0.2, WALK + 1.5, 105.9], [-0.15, WALK + 1.5, 106.3]], look: [[-0.1, WALK + 1.42, 109]], say: [c.KELLY('Perdí la señal de la calle, pero los oigo. El colector baja hasta la planta de bombeo.')] },
    { t: 2, mm: [75], f: 1.8, cam: [by(P, 1.6, -0.35, -0.02)], look: [by(P, 0, 0, -0.03)], on: () => stage(sq(2), 2.4, WALK, 109.4, 0.15), say: [c.line(0, 'Huele peor que el mercado.')] },
    { t: 4, mm: [24], f: 4, cam: [[0, 0.7, 92], [0, 0.66, 79]], look: [[0, 2, 60]], focus: [[0, 2, 66]], say: [c.KELLY('Sigan el agua. Toda sale por el mismo túnel, y ese túnel es la salida.')] },
  ], 0));
  c.zone(-10, 64, 10, 74, () => c.setCheckpoint(0, 71, 0));
}
