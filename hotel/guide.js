// Guiding the player: a marker on the screen that leads door by door to what the mission wants next, and the chalk marks Batacas left on the walls for his squad.
import { ST, F0, F1, F2, POOL } from './plan.js';
const BY = F0 - 1.08, MIR = 'mirador';
// places a player passes through [x, z, floor] and which ones join. tools/hotel-check.mjs proves each can be reached and that nothing solid stands between two joined ones
export const NODES = {
  calle: [0, 196, ST], calle2: [0, 166, ST], calle3: [0, 136, ST], cuesta: [0, 110, ST], puerta: [4, -36, F0], patio: [4, -50, F0], patioO: [-17, -60, F0], patioN: [-8, -96, F0], portico: [0, -103, F0], vest: [0, -110, F0],
  vestO: [-12.4, -125, F0], recep: [-24, -125, F0], vestE: [12.4, -124.2, F0], cocina: [18.4, -124.2, F0], cocinaN: [20, -140, F0],
  recepS: [-28.8, -109, F0], comedorN: [-40.2, -108.6, F0], recepM: [-33.5, -116, F0], comedor: [-40.2, -104, F0], esc1: [-42.3, -104.3, F0], esc1b: [-42.3, -90.6, F1], rell: [-34.6, -90.3, F1], boda: [-34.6, -79.7, F1], loggia: [-28.6, -79.7, F1], antena: [-28.4, -66.6, F1],
  esc2: [-38.6, -91.4, F1], esc2b: [-38.6, -104, F2], pasN: [-34.2, -103, F2], pasS: [-34.2, -61, F2], cuarto: [-34, -52, F2], balcon: [-24.8, -46, F2], caida: [-22.5, -48.5, F0],
  alberca: [6, -76, 22.6], fondo: [9, -92.5, POOL], tunelO: [19.5, -92.5, POOL], tunelE: [38, -92.5, POOL], serv: [38, -104, F0], cocinaM: [30.4, -123, F0], bus: [10, 37.9, 13], cocinaS: [36, -109, F0], lateral: [42, -119, F0], patioG: [48, -118, F0], patioG2: [66, -111, F0], [MIR]: [84, -105, BY],
};
export const LINKS = 'calle-calle2-calle3-cuesta puerta-patio-patioN-portico-vest-vestO-recep patio-patioO-patioN vest-vestE-cocina-cocinaN vestO-vestE recep-recepM-comedorN-comedor-esc1 esc1-esc1b recep-recepS esc1b-rell-boda-loggia-antena esc1b-esc2 esc2-esc2b esc2b-pasN-pasS-cuarto-balcon balcon-caida-patioO patio-alberca-fondo-tunelO-tunelE tunelE-serv serv-cocinaS-lateral-patioG-patioG2-mirador cocina-cocinaM-lateral'.split(' ').flatMap((r) => r.split('-').slice(1).map((b, i) => [r.split('-')[i], b]));
// does the straight line a-b meet a solid box? Ramps are left out: their box is bigger than they are
export function blocked(boxes, a, b, skip) {
  const d = [b.x - a.x, b.y - a.y, b.z - a.z], o = [a.x, a.y, a.z], ax = ['x', 'y', 'z'];
  return boxes.find((q) => { if (q.ramp || skip?.has(q)) return false; let t0 = 0, t1 = 1; for (let i = 0; i < 3; i++) { const k = ax[i]; if (Math.abs(d[i]) < 1e-6) { if (o[i] < q.min[k] || o[i] > q.max[k]) return false; continue; } const u = (q.min[k] - o[i]) / d[i], v = (q.max[k] - o[i]) / d[i]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); if (t0 > t1) return false; } return true; });
}
export function graph(S) { // the places above plus the road, every 12 m
  const N = { ...NODES }, L = [...LINKS]; let last = 'cuesta'; for (let s = 6, i = 0; s < (S.T?.at(-1).s ?? 0); s += 12, i++) { const p = S.T.reduce((b, q) => (Math.abs(q.s - s) < Math.abs(b.s - s) ? q : b)); N['r' + i] = [p.x, p.z, p.y]; if (i === 14) { L.push([last, 'bus']); last = 'bus'; } L.push([last, 'r' + i]); last = 'r' + i; } // round the bus that stands across the road
  L.push([last, 'puerta']);
  const J = {}; for (const [a, b] of L) { const d = Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1], N[a][2] - N[b][2]); (J[a] ??= []).push([b, d]); (J[b] ??= []).push([a, d]); } return { N, L, J };
}
// walking distance from every place to `goal`, and the next place on the way
export function ways(g, goal) { const D = { [goal]: 0 }, next = {}, open = new Set([goal]); while (open.size) { let a = null; for (const k of open) if (a === null || D[k] < D[a]) a = k; open.delete(a); for (const [b, d] of g.J[a] || []) if (D[b] === undefined || D[a] + d < D[b]) { D[b] = D[a] + d; next[b] = a; open.add(b); } } return { D, next }; }
// what the mission wants now: [label, place, point]. Read from the state of the level, so no script has to remember to set it
function goals(S, P) {
  const h = (w) => S.holds.find((q) => q.label.includes(w)), to = (label, node, w) => { const q = h(w); return q && !q.done ? [[label, node, q.p]] : []; };
  if (S.escape) return S.ended ? [] : [['Mirador', MIR]];
  if (S.power === 0) return S.copyOn ? to('Transmisor', 'fondo', 'transmisor') : P.pos.y > F0 + 2 ? [['Patio', 'patioO']] : [];
  if (S.isOpen('S')) return to('Habitación 304', 'cuarto', 'cinta');
  return S.searching ? [...to('Recepción', 'recep', 'libro'), ...to('Cocina', 'cocinaN', 'fregadero'), ...to('Balcón', 'antena', 'antena')] : [['Hotel Aurora', 'vest']];
}
const CSS = '#guia{position:fixed;inset:0;pointer-events:none;z-index:4;font:700 15px/1.1 var(--type,Arial)}body.cine #guia{display:none}#guia div{position:absolute;left:0;top:0;text-align:center;color:#f3e6cc;text-shadow:0 1px 3px #000,0 0 6px #000;white-space:nowrap;transition:opacity .25s}#guia i{display:block;width:15px;height:15px;margin:0 auto 7px;background:#ff9a32;border:2px solid #1c1410;transform:rotate(45deg);box-shadow:0 0 0 1.5px #f3e6cc}#guia .r i{background:#e0392b}#guia .b i{background:#f3e6cc}#guia small{display:block;font:700 13px Arial;color:#ffb14c}';
export function guide(c, S) {
  if (typeof document === 'undefined') return; // the walk test has no page
  const { P, V, STORY, camera } = c, g = graph(S), W = {}, root = document.createElement('div'), pool = []; root.id = 'guia'; root.innerHTML = `<style>${CSS}</style>`; document.body.append(root);
  let list = [], t = 0; const eye = V(), q = V(), at = (k, h = 1.5) => V(g.N[k][0], g.N[k][2] + h, g.N[k][1]);
  const route = ([label, node, p]) => { // the farthest place on the way that can be seen from here
    const end = p ? p.clone().add(V(0, 1.2, 0)) : at(node), d0 = eye.distanceTo(end), level = (y) => Math.abs(y - P.pos.y) < 1.6; if (d0 < 40 && level(end.y - 1.2) && !blocked(c.boxes, eye, end)) return { label, p: end, d: d0 };
    const w = (W[node] ??= ways(g, node)), cand = Object.keys(w.D).map((k) => [k, Math.hypot(g.N[k][0] - P.pos.x, (g.N[k][2] - P.pos.y) * 4, g.N[k][1] - P.pos.z)]).filter((k) => k[1] < 60).sort((a, b) => a[1] + w.D[a[0]] - b[1] - w.D[b[0]]);
    let k = cand.find(([n]) => level(g.N[n][2]) && !blocked(c.boxes, eye, at(n)))?.[0] ?? cand.sort((a, b) => a[1] - b[1])[0]?.[0]; if (!k) return { label, p: end, d: d0 };
    if (Math.hypot(g.N[k][0] - P.pos.x, g.N[k][1] - P.pos.z) < 2.5 && w.next[k]) k = w.next[k]; const left = w.D[k] + P.pos.distanceTo(at(k, 0)); return { label, p: at(k), d: left + (p ? at(node, 0).distanceTo(p) : 0) };
  };
  c.tasks.push(() => { if (P.pos.z > 181 || c.CINE.on || P.pos.y > 8) return true; c.story.say([c.line(0, 'Dos baquetas en tiza. Y una flecha.'), c.line(1, 'Así marcaba el camino Batacas.'), c.KELLY('Entonces alguien les dejó un camino. Síganlo.')]); return false; });
  c.tasks.push((dt) => {
    eye.copy(P.pos); eye.y += 1.5; const foes = STORY.enc.filter((e) => !e.finished).flatMap((e) => (e.wave === e.waves.length - 1 ? e.foes : e.foes.concat(0, 0, 0))).filter((f) => f === 0 || !f.dead), fight = foes.length > 0;
    if ((t -= dt) <= 0) { t = 0.2; const L = []; for (const r of goals(S, P).map(route)) { const same = L.find((o) => o.p.distanceTo(r.p) < 1.5); if (same) { same.label += ' · ' + r.label; same.d = Math.min(same.d, r.d); } else L.push(r); } for (const h of S.holds) if (h.find && !h.done && Math.abs(h.p.y - P.pos.y) < 2 && h.p.distanceTo(P.pos) < 11 && !blocked(c.boxes, eye, q.copy(h.p).add(V(0, 0.5, 0)))) L.push({ label: 'Baquetas', p: h.p.clone().add(V(0, 0.9, 0)), d: h.p.distanceTo(P.pos), cls: 'b' }); list = L; }
    const show = [...list.map((r) => ({ ...r, o: r.d < 2.5 ? 0 : fight ? 0.35 : 1 })), ...(foes.length <= 3 ? foes.filter(Boolean).map((f) => ({ label: 'Robot', p: V(f.pos.x, f.pos.y + 2.4, f.pos.z), d: f.pos.distanceTo(P.pos), cls: 'r', o: 1 })) : []), ...c.enemies.filter((f) => !f.dead && (f.call > 0 || (!f.alert && !f.wait && f.sus > 0.12))).map((f) => ({ label: f.call > 0 ? '¡Pide refuerzos!' : f.sus > 0.5 ? '¿Quién anda ahí?' : '?', p: V(f.pos.x, f.pos.y + 2.4, f.pos.z), d: f.pos.distanceTo(P.pos), cls: 'r', o: 1 }))]; // the last ones of a fight are pointed at, so nobody has to hunt for them
    const X = innerWidth, Y = innerHeight, mx = Math.min(110, X * 0.14), put = [], top = Y * 0.17, bot = Y * 0.72;
    show.forEach((r, i) => { const e = (pool[i] ??= root.appendChild(document.createElement('div'))); q.copy(r.p).project(camera); const back = q.z > 1; let x = (q.x * (back ? -1 : 1) * 0.5 + 0.5) * X, y = back ? bot : (0.5 - q.y * 0.5) * Y; if (back) x = x < X / 2 ? mx : X - mx; x = Math.min(X - mx, Math.max(mx, x)); y = Math.min(bot, Math.max(top, y)); if (r.o) { for (const [u, v] of put) if (Math.abs(u - x) < 90 && Math.abs(v - y) < 62) y = v + 64; put.push([x, y]); } const s = `${r.label}|${Math.round(r.d)}|${r.cls || ''}`; if (e._s !== s) { e._s = s; e.className = r.cls || ''; e.innerHTML = `<i></i>${r.label}<small>${Math.round(r.d)} m</small>`; } e.style.opacity = r.o; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; });
    for (let i = show.length; i < pool.length; i++) pool[i].style.opacity = 0; return true;
  });
}
// two crossed drumsticks and an arrow in chalk. way: 'l', 'r', 'u' as you face the wall, '' without arrow. flat: lying on the floor
const H = Math.PI / 2, TURN = { l: Math.PI, r: 0, u: -H };
function chalk(K, x, y, z, ry, way, flat) {
  const { c, THREE } = K, t = c.canvasTex(256, 256, (g, w) => { g.strokeStyle = g.fillStyle = '#f0dfb8'; g.lineCap = 'round'; for (let n = 0; n < 3; n++) { const j = () => (Math.random() - 0.5) * 5; g.globalAlpha = 0.75; g.lineWidth = 8; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 - s * 58 + j(), w * 0.62 + j()); g.lineTo(w / 2 + s * 54 + j(), w * 0.16 + j()); g.stroke(); g.beginPath(); g.ellipse(w / 2 + s * 57, w * 0.145, 11, 7, -s * 0.72, 0, 7); g.fill(); } if (way) { g.save(); g.translate(w / 2, w * 0.82); g.rotate(TURN[way]); g.lineWidth = 11; const k = way === 'u' ? 30 : 70; g.beginPath(); g.moveTo(-k + j(), j()); g.lineTo(k, j()); g.moveTo(k - 26, -20 + j()); g.lineTo(k, 0); g.lineTo(k - 26, 20 + j()); g.stroke(); g.restore(); } } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(flat ? 1.3 : 1.9, flat ? 1.3 : 1.9), new THREE.MeshBasicMaterial({ map: t, color: flat ? 0xb09a70 : 0xfff0cc, transparent: true, depthWrite: false })); // unlit: chalk has to read in the dark too
  m.position.set(x, y, z); m.rotation.set(flat ? -H : 0, flat ? 0 : ry, flat ? ry : 0); K.keep(m);
}
export const MARKS = [['A', -6.84, ST + 2, 174, H, 'r'], ['D', -14.9, F0 + 2.35, -120.2, H, 'r'], ['D', 14.9, F0 + 2.35, -119.3, -H, 'l'], ['D', -36.9, F0 + 2, -106.7, Math.PI, 'r'], ['F', -43, F0 + 2, -105.9, 0, 'l'], ['F', -30.9, F1 + 2, -76.6, H, 'l'], ['F', -43.9, F1 + 2, -88.4, H, 'l']];
// pairs of drumsticks to find: where, and what the squad says
export const STICKS = [['D', -35.4, -122.6, F1, ['Baquetas, junto a las cartas.', 'Seguro les ganó a todos.']], ['E', 35.2, -52.6, F1, ['En el cuarto de la orquesta. Claro.', 'Él siempre encontraba a los músicos.']], ['F', -37, -51.6, F0, ['Detrás del escenario.', 'Revisó el sonido. Lo conozco.']], ['E', 38.5, -139.6, F0, ['¿En la cámara fría?', 'Aquí no lo oían practicar.']], ['F', -40.6, -60, F2, ['Estas están gastadas.', 'Son las que más usó.']]];
export function marks(K, id) {
  const { G, c, S } = K, { line, story, P } = c; for (const [z, ...a] of MARKS) if (z === id) chalk(K, ...a);
  for (const [z, x, d, y, say] of STICKS) if (z === id) {
    const a = x * 1.7; chalk(K, x, y + 0.03, d, a, '', true); const L = c.archKit(), n = c.scene.children.length; for (const s of [-1, 1]) { L.at(x, y + 0.06 + (s > 0 ? 0.035 : 0), d, a + s * 0.45); L.tube('wood', [[-0.3, 0, 0], [0.24, 0, 0]], 0.018, 0xd9a860, 7); L.tube('wood', [[0.24, 0, 0], [0.3, 0, 0]], 0.03, 0xe8c080, 7); } L.at(x + Math.cos(a) * 0.75, y, d + Math.sin(a) * 0.75, a); L.turn('metal', 0, 0, [[0.09, 0], [0.09, 0.1]], 9, 0x3d5a4a); L.turn('glow', 0, 0, [[0.06, 0.1], [0.06, 0.26]], 9, 0xffe0a8); L.turn('metal', 0, 0, [[0.095, 0.26], [0.05, 0.33]], 9, 0x3d5a4a); K.light(x + Math.cos(a) * 0.75, y + 0.7, d + Math.sin(a) * 0.75, 8, 0xffcf8a, 1.6, { vol: 0 }); L.flush(); const own = c.scene.children.slice(n); K.own.push(...own);
    K.hold(x, y, d, { label: 'guardar las baquetas', secs: 0.8, r: 1.9, find: true, on: () => { for (const m of own) if (m.userData.kit === 'wood') m.visible = false; const k = S.holds.filter((h) => h.find && h.done).length; P.hp = P.maxHp; P.ult = Math.min(100, P.ult + 50); story.toast(`Baquetas de Batacas ${k} de ${STICKS.length}`, 'Vida al máximo · +50% definitiva', 4); story.say([line(0, say[0]), line(1, say[1]), ...(k === STICKS.length ? [line(0, 'Están todas. Se vienen con nosotros.')] : [])]); } });
  }
}
