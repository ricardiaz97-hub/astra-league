// The robots that hold the hotel: they are at their posts before you arrive, they have to notice you, they call for help, and what they rigged can be turned on them.
// Every post says why it is there. How they think is in ../foes.js; the fights that still work by trigger are in fights.js.
import { F0, F1, F2, ST } from './plan.js';
const M = 'MISIÓN 3', to = (dx, dz) => Math.atan2(-dx, -dz), S_ = to(0, 1), H = Math.PI / 2; // to: the turn that makes a robot look that way
const light = (o) => ({ light: true, ...o });
export const POSTS = {
  patio: [
    ['gunner', 4, -46, F0, light({ post: true, looks: [S_, S_ - 0.9, S_, S_ + 0.9] }), 'guarda la reja: por ahí tiene que entrar cualquiera'],
    ['gunner', -6, -54, F0, light({ route: [[-6, -54], [11, -57], [13.5, -67], [-5, -69]] }), 'ronda entre la reja y la alberca'],
    ['gunner', -11, -74, F0, light({ route: [[-11, -74], [-11.5, -98.6], [10, -99.9], [-11.5, -98.6]] }), 'ronda entre la alberca y el pórtico'],
    ['gunner', -28.5, -72, F0, { post: true, looks: [to(1, 0), to(1, 0.8), to(0, 1)] }, 'cuida la galería oeste, el camino cubierto hacia el salón'],
    ['gunner', 28.5, -66, F0, { post: true, looks: [to(-1, 0), to(-1, 0.8), to(0, 1)] }, 'cuida la galería este, el camino cubierto hacia la cocina'],
    ['gunner', 28.5, -84, F1, { post: true, looks: [to(-1, 0), to(-1, 0.6)] }, 'vigila la alberca desde el balcón este'],
    ['gunner', 18, -106.45, 41, { sniper: true, post: true, looks: [S_, S_ - 0.35, S_, S_ + 0.35] }, 'tirador en el techo: ve la reja y todo el patio'],
    ['duelist', 0, -102.5, F0, { boss: true, post: true, looks: [S_, S_ - 0.5, S_ + 0.5] }, 'el que manda: nadie cruza el pórtico sin pasar por su hoja'],
  ],
  vestibulo: [
    ['gunner', -12.8, -125, F1, { wait: true, rot: to(1, 0.4) }, 'agachado en la galería: espera a que alguien se acerque a la radio'],
    ['gunner', 12.8, -130, F1, { wait: true, rot: to(-1, 0.4) }, 'el otro lado de la misma trampa'],
    ['duelist', -18, -125, F0, { wait: true, rot: to(1, 0), via: [-12.4, -125] }, 'cierra la salida por la recepción'],
  ],
};
// who comes when the alarm sounds, through the door farther from you: [inside, outside]
const DOORS = [[[-28.8, -110.5], [-28.8, -103.5]], [[28.8, -110.5], [28.8, -103.5]]], RESERVE = [['gunner', { light: true }], ['brawler', {}], ['gunner', {}], ['gunner', { light: true }]];
// a: one end, b: the other, y: the floor. charge: it blows up · bell: it tells them where you are. x: where Batacas chalked his warning [x, z, turn]
export const WIRES = [
  { zone: 'C', kind: 'charge', a: [-30.8, -103.6], b: [-26.5, -103.6], y: F0, x: [-28.6, -100.6, 0], why: 'la puerta de la galería oeste a la recepción' },
  { zone: 'C', kind: 'bell', a: [26.5, -55], b: [30.8, -55], y: F0, x: [28.6, -51.8, 0], why: 'cubre la entrada por la galería este' },
  { zone: 'D', kind: 'charge', a: [-3.4, -135.3], b: [3.4, -135.3], y: F0, x: [0, -131.8, 0], why: 'la gran escalera: el camino más corto hacia arriba' },
];
// what they dragged out of the hotel to hold the courtyard: a table on its side, a mattress, trunks. Waist high, so you see over it and can use it too. [x, z, width, turned]
export const BARRICADES = [[-2.5, -58.6, 2.6], [8.6, -62.2, 2.6], [17.5, -70.5, 2.6], [-16.5, -75, 2.6], [-7.5, -74.6, 2.2], [-17, -91, 2.6], [22.6, -75.6, 2.4], [22.8, -94, 2.6], [-22.6, -61.5, 2.4], [-6.5, -89.5, 2], [-30, -79, 1.6], [-27.6, -64, 1.5], [30, -73, 1.6], [27.6, -60.5, 1.5], [30, -90, 1.6]];
const mats = {};
export function rig(K, id) { // called while the zones are built
  if (id === 'C') { const { G, S } = K, r = (i, n) => ((i * 7919 + n * 104729) % 97) / 97, wood = [0x6a4630, 0x5a3826, 0x7a5638], cloth = [0xcfc4b2, 0xa99ab8, 0xb9a58c]; BARRICADES.forEach(([x, z, w], i) => { // the table lies on its edge towards the gate, legs and trunks on their side
    const a = (r(i, 1) - 0.5) * 0.12, h = 1.12; G.at(x, F0, z, a); G.box('wood', -w / 2, 0, 0.2, w / 2, h, 0.28, wood[i % 3], 0.02); G.box('wood', -w / 2, h * 0.45, 0.28, w / 2, h * 0.55, 0.32, wood[(i + 1) % 3], 0.01); for (const s of [-1, 1]) for (const y of [0.14, h - 0.14]) G.tube('wood', [[s * (w / 2 - 0.16), y, 0.2], [s * (w / 2 - 0.16), y, -0.42]], 0.035, wood[i % 3], 6);
    if (i % 2 === 0) { G.box('cloth', -w * 0.42, 0.02, 0.3, w * 0.3, 0.95, 0.46, cloth[i % 3], 0.07); } G.at(0, 0, 0, 0);
    S.suitcase(x - w * 0.24, F0, z - 0.08, a + 0.1, w * 0.42, 0.36, 0.42, wood[(i + 2) % 3]); S.suitcase(x - w * 0.2, F0 + 0.42, z - 0.06, a - 0.15, w * 0.34, 0.28, 0.36, 0x3a4a5a); S.suitcase(x + w * 0.26, F0, z - 0.1, a - 0.2, w * 0.36, 0.52, 0.34, 0x8a5a34);
    K.sol(x - w / 2, F0, z - 0.42, x + w / 2, F0 + h, z + 0.4, 'wood'); }); }
  const { c, S } = K, { THREE, V } = c; for (const w of WIRES) { if (w.zone !== id) continue; const g = new THREE.Group(), m = (k, o) => (mats[k] ??= c.paintMat({ world: 1, rough: 0.5, ...o })), iron = m('iron', { color: 0x3a3438, metal: 0.5 }), red = m('red', { color: 0xa8321f }), brass = m('brass', { color: 0xc79a45, metal: 0.6 });
    const A = V(w.a[0], w.y + 0.34, w.a[1]), B = V(w.b[0], w.y + 0.34, w.b[1]), L = A.distanceTo(B), box = (x, y, z, a, b, d, q) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, d), q); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; }, sgn = (e) => (e === A ? 1 : -1);
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, L, 5).rotateZ(H), new THREE.MeshBasicMaterial({ color: 0xd9c9a4 })); line.position.copy(A).lerp(B, 0.5); g.add(line);
    for (const e of [A, B]) { box(e.x, w.y + 0.22, e.z, 0.07, 0.44, 0.07, iron); if (w.kind === 'charge') { const x = e.x + sgn(e) * 0.24; box(x, w.y + 0.17, e.z, 0.3, 0.34, 0.2, iron); box(x, w.y + 0.19, e.z, 0.31, 0.09, 0.21, red); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 7), brass); t.position.set(x, w.y + 0.42, e.z); g.add(t); } }
    if (w.kind === 'bell') for (let i = 1; i < 8; i++) { const x = A.x + (B.x - A.x) * i / 8; if (i === 4) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 8, 0, 6.3, 0, H), brass); b.position.set(x, w.y + 0.2, A.z); g.add(b); } else { const f = box(x, w.y + 0.24, A.z, 0.025, 0.19, 0.012, brass); f.rotation.z = (i % 3 - 1) * 0.2; } }
    const t = c.canvasTex(256, 256, (q) => { q.strokeStyle = '#f0dfb8'; q.lineCap = 'round'; q.globalAlpha = 0.75; for (let n = 0; n < 3; n++) { const j = () => (Math.random() - 0.5) * 12; q.lineWidth = 15; for (const s of [-1, 1]) { q.beginPath(); q.moveTo(128 - s * 88 + j(), 40 + j()); q.lineTo(128 + s * 88 + j(), 216 + j()); q.stroke(); } } }); // his chalk again: an X on the floor means do not step past
    const X = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: t, color: 0xfff0cc, transparent: true, depthWrite: false })); X.rotation.x = -H; X.position.set(w.x[0], w.y + 0.035, w.x[1]); K.keep(X);
    c.scene.add(g); (S.wires ??= []).push({ ...w, A, B, g, mid: A.clone().lerp(B, 0.5), live: true }); }
}
export function garrison(c, S) {
  const { P, V, STORY, story, line, KELLY, tasks, enemies } = c, G = {}, rest = []; S.posts = POSTS; if (c.NOX?.list?.push) for (const f of ['alarm', 'bell', 'crash']) c.NOX.list.push(`../hotel/${f}.mp3`);
  // one robot every few frames: a body at once per robot would be a hitch
  const queue = [], put = (E, [type, x, z, y, o], alert) => queue.push(() => { const e = c.spawnFoe(type, x, z, Math.max(y, c.groundAt(x + 0.07, z + 0.07, y + 1.2)) + 0.02, { drop: 0, calm: !alert, ...o }); e.via = o.via; E.foes.push(e); if (o.boss) E.boss = e; E.due--; });
  let qt = 0; tasks.push((dt) => { if (queue.length && (qt -= dt) <= 0) { qt = 0.08; queue.shift()(); } return true; });
  const open = (name, list, o) => { const E = (G[name] = { name, waves: [[]], wave: 0, foes: [], due: list.length, finished: false, tick() {}, tries: 0, ...o }); list.forEach((p) => put(E, p)); return E; };
  const alarm = (E) => { if (E.alarm || E.finished || !E.reserve) return; E.alarm = true; c.noxPlay('hotel/alarm', { vol: 0.9 }); story.say([KELLY('Sonó la alarma. Vienen más por las puertas de la galería.')]); const [[x, z], out] = [...DOORS].sort((a, b) => Math.hypot(b[0][0] - P.pos.x, b[0][1] - P.pos.z) - Math.hypot(a[0][0] - P.pos.x, a[0][1] - P.pos.z))[0];
    E.due += RESERVE.length; RESERVE.forEach(([t, o], i) => put(E, [t, x + (i % 2 ? 0.8 : -0.8), z - Math.floor(i / 2) * 1.3, F0, { ...o, rot: S_, via: out }], true)); for (const e of E.foes) if (!e.dead && !e.alert) { e.wait = false; e.lastSeen.copy(P.pos); c.wake(e, 0.5); } };
  S.alarm = () => alarm(G.patio || {});
  tasks.push((dt) => {
    for (const E of Object.values(G)) {
      if (E.finished) continue; const up = E.foes.filter((e) => !e.dead), on = up.filter((e) => e.alert);
      if (on.length && !E.seen) { E.seen = true; STORY.enc.push(E); E.onSeen?.(); E.callT = 1.6; }
      // somebody runs for help: a few seconds to stop it, and it gets two tries
      if (E.seen && E.reserve && !E.alarm) { const who = E.caller; if (who) { if (who.dead) { E.caller = null; E.callT = 6; } else if (!(who.stagger > 0) && (who.call -= dt) <= 0) { E.caller = null; who.call = 0; alarm(E); } } else if (E.tries < 2 && (E.callT -= dt) <= 0) { const q = on.filter((e) => e.type === 'gunner' && !e.sniper && !e.burst && e.pos.distanceTo(P.pos) > 7).sort((a, b) => (b.light ? 1 : 0) - (a.light ? 1 : 0) || b.pos.distanceTo(P.pos) - a.pos.distanceTo(P.pos))[0]; if (q) { E.tries++; E.caller = q; q.call = 3.4; if (E.tries === 1) story.say([line(0, '¡Está pidiendo refuerzos! ¡Párenlo!')]); } } }
      if (E.boss?.dead && !E.lost) { E.lost = true; for (const e of on) { e.stagger = Math.max(e.stagger, 0.7); e.atkCd = Math.max(e.atkCd, 3); e.burst = null; } if (on.length) story.say([line(1, 'Cayó el que mandaba. ¡Ahora!')]); }
      if (!up.length && E.due <= 0) { E.finished = true; E.onDone?.(); }
    }
    return true;
  });
  // ---- who is where, and when they take their places: always before you can see the place
  let told = false; tasks.push(() => {
    if (S.power === 0) return false; const p = P.pos;
    if (!G.patio && p.z < 12 && p.z > -62 && p.y > 15) open('patio', POSTS.patio, { reserve: true, onSeen: () => story.say([line(1, '¡Nos vieron!')]), onDone: () => { story.say([line(0, 'Patio limpio.'), KELLY('La entrada es el arco grande. Adentro no se oye nada.')]); if (!S.searching) story.objective(M, 'Entra al hotel'); } });
    if (!told && p.z < -24 && p.z > -42 && p.y > 15) { told = true; c.setCheckpoint(4, -34, F0); if (G.patio && !G.patio.seen) story.say([line(0, 'Guardias en la reja. Y alguien en el techo.'), KELLY('Ocupan el hotel. De frente, o por las galerías de los lados. Ustedes eligen.')]); }
    if (!G.vestibulo && p.z < -86 && p.z > -112 && p.y < 29 && p.y > 19) open('vestibulo', POSTS.vestibulo, { onDone: () => story.say([line(0, 'Eso sonaba para nosotros.'), KELLY('Entonces alguien quiere que se queden. Busquen rápido.')]) });
    const L = G.vestibulo; if (L && !L.sprung && L.due <= 0 && Math.abs(p.x) < 15 && p.y < 29 && (p.z < -120 || (p.z < -106.5 && Math.hypot(p.x - (S.radio?.[0] ?? 8.8), p.z - (S.radio?.[2] ?? -110.9)) < 2.8) || L.foes.some((e) => e.alert || e.dead))) { L.sprung = true; c.setCheckpoint(0, -109.5, F0); story.say([line(1, 'La radio... ¡Es una trampa! ¡Arriba, en la galería!')]); for (const e of L.foes) if (!e.dead) { e.wait = false; e.duck = false; e.lastSeen.copy(p); c.wake(e, 0.25 + Math.random() * 0.5); } }
    return true;
  });
  // ---- the wires, and what hangs over the stair
  const blow = (w) => { w.live = false; c.sw('gear', { p: w.mid, v: 1, ref: 8 }); let t = 0.5; tasks.push((dt) => { if ((t -= dt) > 0) return true; c.scene.remove(w.g); c.blastFx(w.mid.clone(), 3.6); const d = V(P.pos.x - w.mid.x, 0, P.pos.z - w.mid.z); if (d.length() < 3.6 && Math.abs(P.pos.y - w.y) < 2.5) c.hurtPlayer(P.maxHp * 0.18, d.normalize()); for (const e of enemies) { const q = V(e.pos.x - w.mid.x, 0, e.pos.z - w.mid.z); if (!e.dead && q.length() < 4.2 && Math.abs(e.pos.y - w.y) < 2.5) c.damageEnemy(e, 190, { dir: q.normalize(), knock: 10, launch: 4, big: true, power: 3, force: true }); } c.alertNoise(w.mid, 40); return false; }); };
  const ring = (w) => { w.live = false; c.noxAt('hotel/bell', w.mid, 1, 30); c.scene.remove(w.g); c.alertNoise(w.mid, 32); story.say([line(1, 'Una campana... ¡Ya saben dónde estamos!')]); };
  const drop = () => { const L = S.hang; if (!L || L.fell) return; L.fell = true; c.hold(...L.parts); c.noxAt('hotel/crash', V(0, 30, -137.6), 1, 40); let v = 0, y = 0; tasks.push((dt) => { v += 20 * dt; y = Math.min(L.fall, y + v * dt); for (const m of L.parts) m.position.y = -y; S.hangOn = 1 - y / L.fall; if (y < L.fall) return true; const at = V(0, L.y - y, -137.6); c.shake(0.6); c.sparks(at, 30, 0xffd9a0, 10); for (const e of enemies) if (!e.dead && Math.hypot(e.pos.x, e.pos.z + 137.6) < 3.2 && e.pos.y < at.y + 2) c.damageEnemy(e, 900, { dir: V(0, -1, 0), knock: 2, big: true, power: 3, force: true, unblockable: true }); if (Math.hypot(P.pos.x, P.pos.z + 137.6) < 3 && P.pos.y < at.y + 2) c.hurtPlayer(P.maxHp * 0.2, V(0, 0, 1)); c.alertNoise(at, 40); return false; }); };
  const old = V(P.pos.x, P.pos.y, P.pos.z), cross = (w, x0, z0, x1, z1) => { const lo = Math.min(w.A.x, w.B.x), hi = Math.max(w.A.x, w.B.x), x = (x0 + x1) / 2; return x > lo && x < hi && (z0 - w.A.z) * (z1 - w.A.z) <= 0 && Math.abs(z1 - z0) < 3; }; // shortcut: every wire runs along x; one along z needs the other half of this test
  let last = c.gun?.last ?? 0; const dir = V(), q = V();
  tasks.push(() => {
    for (const w of S.wires || []) { if (!w.live) continue; if (P.pos.y - w.y < 0.3 && P.pos.y - w.y > -0.5 && cross(w, old.x, old.z, P.pos.x, P.pos.z)) (w.kind === 'bell' ? ring : blow)(w); else if (w.kind === 'charge' && enemies.some((e) => !e.dead && (e.stagger > 0 || e.evT > 0) && Math.abs(e.pos.y - w.y) < 0.6 && Math.abs(e.pos.z - w.A.z) < 0.5 && e.pos.x > Math.min(w.A.x, w.B.x) && e.pos.x < Math.max(w.A.x, w.B.x))) blow(w); } // they know where it is, unless you throw them into it
    old.copy(P.pos); if (!c.gun || c.gun.last === last) return true; last = c.gun.last; const o = c.camera.position; c.camera.getWorldDirection(dir); // a shot: did it meet a charge, or the chain?
    const hit = (x, y, z, r) => { q.set(x - o.x, y - o.y, z - o.z); const t = q.dot(dir); if (t < 0 || t > 90 || q.addScaledVector(dir, -t).length() > r) return false; const k = c.traceWorld(o, dir, t); return !k || k.t > t - 0.6; };
    for (const w of S.wires || []) if (w.live && w.kind === 'charge' && [w.A, w.B].some((e, i) => hit(e.x + (i ? -0.24 : 0.24), w.y + 0.2, e.z, 0.3))) blow(w);
    if (S.hang && !S.hang.fell && (hit(0, S.hang.y + 3, -137.6, 0.35) || hit(0, S.hang.y + 1.4, -137.6, 0.4) || hit(0, S.hang.y, -137.6, 1.7))) drop(); return true;
  });
  S.G = G; return G;
}
