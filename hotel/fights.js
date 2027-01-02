// The fights on the way, before and after the big one (that one is fight.js). at: [x0, z0, x1, z1, y0, y1] where the player sets it off; when: only if this holds; waves as in c.encounter
import { ST, F0, F1, F2, POOL } from './plan.js';
const d = { drop: 0 }, M = 'MISIÓN 3';
export function fights(c, S) {
  const { line, KELLY, story } = c, calm = () => S.power === 1 && !S.escape, hunt = () => S.searching && calm(), has = (id) => () => hunt() && S.got.has(id), at = (s) => S.T.reduce((b, p) => (Math.abs(p.s - s) < Math.abs(b.s - s) ? p : b)), rd = (type, s, off = 0, o) => { const p = at(s); return [type, p.x - p.dz * off, p.z + p.dx * off, p.y, o]; }, far = at(262);
  return [
    { name: 'A plaza', at: [-34, 108, 13, 152, 0, 8], say: [line(0, 'Robots en la calle. ¡A cubierto!')], waves: [[['peon', -3, 126, ST], ['peon', 2, 122, ST], ['peon', -3, 119, ST], ['gunner', 3, 114, ST]], [['duelist', 0, 112, ST], ['peon', -4, 113, ST], ['peon', 4, 118, ST], ['peon', -1, 109, ST]]], done: [line(1, 'Sabían que veníamos.'), KELLY('O cuidan algo allá arriba. Sigan subiendo.')] },
    { name: 'B curva', at: [far.x - 26, far.z - 26, far.x + 26, far.z + 26, far.y - 5, far.y + 5], when: () => c.STORY.enc.some((e) => e.name === 'B bus' && e.finished), waves: [[rd('gunner', 276, 2), rd('peon', 272, -2), rd('peon', 270, 0), rd('peon', 274, 1)], [rd('duelist', 280, 0), rd('gunner', 284, -2), rd('peon', 278, 2), rd('peon', 282, 1)]] },
    { name: 'D recepción', when: has('recepcion'), at: [-44, -146, -15.4, -106, 23, 29], wait: 5, waves: [[['peon', -28.8, -109, F0, d], ['peon', -40.2, -109, F0, d], ['peon', -24, -125, F0, d]], [['duelist', -38, -139, F0, d], ['gunner', -40.2, -109, F0, d], ['peon', -28.8, -109, F0, d]]] },
    { name: 'D vestíbulo', when: () => hunt() && S.got.size >= 2, at: [-14.6, -145, 14.6, -107.5, 23, 45], say: [line(1, '¿Oyeron eso? Arriba, en la galería.')], waves: [[['gunner', -12.8, -125, F1, d], ['gunner', 12.8, -130, F1, d], ['peon', -12.4, -125, F0, d], ['peon', 12.4, -124.2, F0, d]], [['duelist', 0, -110, F0, d], ['peon', -12.4, -125, F0, d], ['peon', 12.4, -124.2, F0, d]]], done: [line(0, 'Se acabó el silencio.'), KELLY('Entonces muévanse. Ya saben que están adentro.')] },
    { name: 'D naipes', when: hunt, at: [-44, -140, -16, -110, 29.5, 35], waves: [[['peon', -36, -124, F1, d], ['peon', -23, -122, F1, d], ['peon', -35, -125, F1, d]]] },
    { name: 'E lavandería', when: hunt, at: [31.5, -100, 44, -60, 23, 28], waves: [[['peon', 34, -79, F0, d], ['peon', 34, -83, F0, d], ['peon', 34, -75, F0, d], ['duelist', 34, -99, F0, d]]] },
    { name: 'F salón', when: hunt, at: [-44, -103, -31.5, -60, 23, 28], say: [line(0, 'Mesas puestas para cien. Y estos son los invitados.')], waves: [[['peon', -37.2, -84, F0, d], ['peon', -37.2, -80, F0, d], ['peon', -37.2, -76, F0, d], ['gunner', -37, -53, F0, d]], [['duelist', -37.2, -72, F0, d], ['peon', -37.2, -68.6, F0, d], ['peon', -40.2, -104, F0, d], ['peon', -37, -53, F0, d]]], done: [line(1, 'Se acabó la fiesta.')] },
    { name: 'F loggia', when: has('balcon'), at: [-44, -104, -26, -42.6, 29, 34], wait: 5, waves: [[['peon', -28.5, -80, F1, d], ['peon', -28.5, -56, F1, d], ['gunner', 28.5, -66, F1, d]], [['duelist', -28.5, -80, F1, d], ['peon', -28.5, -74, F1, d], ['peon', -28.5, -56, F1, d]]] },
    { name: 'E túnel', when: () => S.escape, at: [19, -95, 30, -90, 19, 23], waves: [[['peon', 34, -92.5, POOL, d], ['peon', 36, -92.5, POOL, d], ['peon', 37.5, -92.5, POOL, d]]] },
    { name: 'E huida', when: () => S.escape, at: [15.6, -145, 43.8, -107, 23, 28], say: [line(0, '¡No se detengan! ¡Al patio de entregas!')], waves: [[['peon', 30, -129.4, F0, d], ['peon', 40.4, -125.4, F0, d], ['peon', 29, -110, F0, d], ['peon', 40.4, -136, F0, d], ['duelist', 41, -121.5, F0, d]]] },
  ];
}
// what they drop on the way: health before or after each fight, and a few power-ups off the path
export const PICKUPS = [[-3, 150, ST, 'health'], [-14, 148, ST, 'ult'], [4, -44, F0, 'health'], [-22, -64, F0, 'health'], [-28.8, -108, F0, 'health'], [-12.8, -127, F1, 'ult'], [-37, -56, F0, 'health'], [-34, -50, F1, 'health'], [33.2, -79, F1, 'ult'], [28.5, -70, F0, 'health'], [36, -103, F0, 'health'], [4, -76, 22.6, 'health'], [-41.5, -55.5, F2, 'ult']];
export function runFights(c, S) {
  const { P, story } = c, L = (S.fights = fights(c, S)).map((f) => ({ ...f })); for (const [x, z, y, k] of PICKUPS) c.pickup(x, y, z, k);
  c.tasks.push((dt) => { for (let i = L.length - 1; i >= 0; i--) { const f = L[i], p = P.pos, a = f.at; if (f.when && !f.when()) continue; if (f.wait > 0) { f.wait -= dt; continue; } if (!(P.hp > 0) || p.x < a[0] || p.z < a[1] || p.x > a[2] || p.z > a[3] || p.y < a[4] || p.y > a[5]) continue;
    L.splice(i, 1); c.setCheckpoint(p.x, p.z, p.y); if (f.say) story.say(f.say); c.encounter(f.name, f.waves, () => { if (f.done) story.say(f.done); if (f.obj && !S.searching) story.objective(M, f.obj); }); } return true; });
}
