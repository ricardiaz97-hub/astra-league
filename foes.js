// How robots think on level 3 and in the training field (smart() in index.html): guards that have to notice you, shooters that live behind cover, snipers.
// The other levels keep the older brain in updateEnemies. Numbers to tune are in TUNE.
export const TUNE = {
  see: 30, seeSniper: 62, crouch: 0.55, cone: 0.35, fill: [[7, 3.2], [15, 1.5], [99, 0.75]], forget: 0.22, // noticing: metres, cosine of the half angle, suspicion per second up to each distance
  shooters: 3, shootersHurt: 1, hurt: 0.3, hide: [1.1, 2.3], bursts: 2, // how many may fire at once; seconds down behind cover; bursts before it changes place
  aimed: 0.5, dash: [2.4, 4], dashGap: 0.7, still: 3, nadeGap: 8, // in your sights this long and it dashes; seconds between dashes, and between two robots; standing still this long brings a grenade
  sniperAim: 1.3, sniperLock: 0.35, sniperRest: 2.8, sniperDmg: 36, sniperClose: 9,
};
const rnd = ([a, b]) => a + Math.random() * (b - a);
// does it fit standing at (x, y, z)?
const free = (C, x, y, z) => C.floorUnder(x, z, y) && !C.near(x, z).some((b) => !b.peg && x > b.min.x - 0.32 && x < b.max.x + 0.32 && z > b.min.z - 0.32 && z < b.max.z + 0.32 && b.min.y < y + 1.7 && b.max.y > y + 0.45);
// a place to fight from: hidden when it ducks there, with a clear shot after standing up (low cover) or one step to the side (tall cover)
export function spot(C, e, tp, o = {}) {
  const { V } = C, y = e.pos.y, cand = [], eye = V(tp.x, tp.y + 1.5, tp.z), aim = V(tp.x, tp.y + 1, tp.z);
  for (const b of C.boxes) {
    if (b.peg || b.ramp || b.min.y > y + 0.35) continue; const h = b.max.y - y; if (h < 0.85) continue;
    const nx = Math.max(b.min.x, Math.min(e.pos.x, b.max.x)), nz = Math.max(b.min.z, Math.min(e.pos.z, b.max.z)); if (Math.hypot(nx - e.pos.x, nz - e.pos.z) > 13) continue;
    for (const [ax, s, off] of [['x', -1, 0.6], ['x', 1, 0.6], ['z', -1, 0.6], ['z', 1, 0.6], ['x', -1, 1.3], ['x', 1, 1.3], ['z', -1, 1.3], ['z', 1, 1.3]]) { // 1.3: a thing made of several boxes, like the fountain, has no room right at its inner faces
      const u = ax === 'x' ? 'z' : 'x', p = s < 0 ? b.min[ax] - off : b.max[ax] + off, t = ax === 'x' ? tp.x : tp.z; if ((t - p) * s > 0) continue; // the side away from the target
      const a = b.min[u], c = b.max[u], L = c - a, ends = [[a + Math.min(0.4, L / 2), -1], [c - Math.min(0.4, L / 2), 1]], list = h < 1.5 ? [...ends, ...Array.from({ length: Math.min(4, Math.floor(L / 2.5)) }, (_, i, n = Math.min(4, Math.floor(L / 2.5))) => [a + L * (i + 1) / (n + 1), 0])] : ends;
      for (const [v, side] of list) {
        const x = ax === 'x' ? p : v, z = ax === 'x' ? v : p, d = Math.hypot(x - e.pos.x, z - e.pos.z), D = Math.hypot(x - tp.x, z - tp.z); if (d > 13 || D < 6 || D > 34) continue;
        let sc = d * 0.6 + Math.abs(D - 14) * 0.35; if (o.last && Math.hypot(x - o.last.x, z - o.last.z) < 2) sc += 7;
        if (o.flank != null) sc -= Math.abs(Math.atan2(Math.sin(Math.atan2(z - tp.z, x - tp.x) - o.flank), Math.cos(Math.atan2(z - tp.z, x - tp.x) - o.flank))) * 3.5; // the farther out of your view the better
        cand.push({ x, z, sc, low: h < 1.5, px: h < 1.5 ? x : ax === 'x' ? x : v + side * 1.5, pz: h < 1.5 ? z : ax === 'x' ? v + side * 1.5 : z });
      }
    }
  }
  cand.sort((a, b) => a.sc - b.sc);
  let n = 0; for (const q of cand) {
    if (!free(C, q.x, y, q.z) || C.enemies.some((f) => f !== e && !f.dead && f.g?.spot && Math.hypot(f.g.spot.x - q.x, f.g.spot.z - q.z) < 1.6)) continue; if (++n > 26) break;
    if (C.clearLine(eye, V(q.x, y + 0.7, q.z))) continue; // it would be seen crouching
    if (!q.low && !free(C, q.px, y, q.pz)) continue; if (!C.clearLine(V(q.px, y + 1.35, q.pz), aim)) continue;
    return q;
  }
  return null;
}
export function makeFoes(C) {
  const { V, T, P, enemies, THREE, scene } = C, G = { nade: 0, dash: 0 }, _a = V(), _b = V();
  const alive = (f) => enemies.filter((q) => !q.dead && f(q));
  // ---- on guard: walks its round or watches its post; what it half sees makes it stop, look and come over
  function calm(e, dt) {
    const pt = C.pt(); if (e.wait) { e.duck = true; return [0, 0]; } const d = _a.copy(P.pos).sub(e.pos), dy = d.y; d.y = 0; const L = d.length() || 1, F = [-Math.sin(e.rot), -Math.cos(e.rot)], dot = (F[0] * d.x + F[1] * d.z) / L;
    if ((e.senT = (e.senT ?? Math.random() * 0.2) - dt) <= 0) { e.senT = 0.15; const R = (e.sniper ? TUNE.seeSniper : TUNE.see) * (P.crouch ? TUNE.crouch : 1); e.glimpse = C.seen() && !C.CINE.on && L < R && (dot > TUNE.cone || (L < 3.2 && !P.crouch)) && C.clearLine(V(e.pos.x, e.pos.y + 1.6, e.pos.z), V(P.pos.x, P.pos.y + (P.crouch ? 0.7 : 1.3), P.pos.z)); }
    const s0 = e.sus || 0; e.sus = Math.max(0, Math.min(1, s0 + dt * (e.glimpse ? (TUNE.fill.find(([m]) => L < m) ?? TUNE.fill.at(-1))[1] : -TUNE.forget))); if (e.glimpse) { e.lastSeen.copy(P.pos); }
    if (e.sus >= 1) { C.wake(e, 0.35); return [0, 0]; }
    const turn = (a, k) => { e.rot += Math.atan2(Math.sin(a - e.rot), Math.cos(a - e.rot)) * (1 - Math.exp(-k * dt)); };
    if (e.sus > 0.3) { if (s0 <= 0.3) C.sfx.foe(e, 'alert'); const x = e.lastSeen.x - e.pos.x, z = e.lastSeen.z - e.pos.z, l = Math.hypot(x, z); turn(Math.atan2(-x, -z), 5); e.hunt = pt + 2.5; return !e.post && !e.sniper && e.sus > 0.5 && l > 3 && Math.abs(dy) < 2 ? C.steer(e, x / l * 1.7, z / l * 1.7) : [0, 0]; }
    if (e.hunt > pt) return [0, 0];
    if (e.route) { const [x, z] = e.route[e.ri ??= 0], dx = x - e.pos.x, dz = z - e.pos.z, l = Math.hypot(dx, dz); if (e.rest > pt) { turn(e.restA + Math.sin(pt * 0.9) * 0.8, 3); return [0, 0]; } if (l < 0.7) { e.ri = (e.ri + 1) % e.route.length; e.rest = pt + 1.5 + Math.random() * 1.5; e.restA = e.rot; return [0, 0]; } turn(Math.atan2(-dx, -dz), 5); return C.steer(e, dx / l * 1.35, dz / l * 1.35); }
    if (e.looks) { if (pt > (e.lookT || 0)) { e.lookT = pt + 2.6 + Math.random() * 1.6; e.li = ((e.li ?? -1) + 1) % e.looks.length; } turn(e.looks[e.li], 2.2); }
    return [0, 0];
  }
  // ---- a sniper: it stays at its post. A glint and a thin line tell you it has you; the line stops following just before the shot, and that is when to move
  const lineMat = () => new THREE.MeshBasicMaterial({ color: 0xff3a24, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
  function lineOf(e) { if (!e.beam) { e.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 5, 1, true).rotateX(Math.PI / 2), lineMat()); e.beam.raycast = () => {}; scene.add(e.beam); } return e.beam; }
  function sniper(e, dt, dist) {
    const pt = C.pt(), m = V(e.pos.x - Math.sin(e.rot) * 0.8, e.pos.y + 1.42, e.pos.z - Math.cos(e.rot) * 0.8), c = C.chest(), g = (e.g ??= { aim: 0, cd: 1, p: c.clone() }); e.tgt = null;
    if (dist < TUNE.sniperClose && Math.abs(P.pos.y - e.pos.y) < 2.5) { e.sniper = false; e.g = null; if (e.beam) e.beam.visible = false; return [0, 0]; } // you got to it: it fights like the rest
    if ((g.t = (g.t || 0) - dt) <= 0) { g.t = 0.1; g.los = C.seen() && C.clearLine(m, c); } g.cd -= dt;
    if (g.los && g.cd <= 0 && !C.CINE.on) { if (g.aim === 0) { g.p.copy(c); C.sfx.glint(e.pos); } g.aim += dt; } else if (g.aim > 0 && !g.los) g.aim = Math.max(0, g.aim - dt * 2);
    const lock = g.aim > TUNE.sniperAim - TUNE.sniperLock; if (!lock) g.p.lerp(c, 1 - Math.exp(-9 * dt)); const b = lineOf(e); b.visible = g.aim > 0.05;
    if (b.visible) { _b.copy(g.p).sub(m); const L = _b.length(); b.position.copy(m).addScaledVector(_b, 0.5); b.lookAt(g.p); b.scale.set(lock ? 2.2 : 1, lock ? 2.2 : 1, L); b.material.opacity = lock ? 0.9 : 0.18 + 0.4 * g.aim / TUNE.sniperAim; if (Math.sin(pt * 22) > 0.3) C.px(m, { s: lock ? 1.1 : 0.6, c: 0xffe9c8, k: 2, l: 0.04, cell: 3 }); }
    if (g.aim >= TUNE.sniperAim) { g.aim = 0; g.cd = TUNE.sniperRest; b.visible = false; const o = new THREE.Object3D(); o.position.copy(m); C.projs.push({ m: o, vel: g.p.clone().sub(m).normalize().multiplyScalar(150), life: 1.2, owner: e, dmg: TUNE.sniperDmg, shot: true }); C.sw('sniper_fire', { p: m, v: 1, ref: 26, w: 0.6, max: 3 }); C.px(m, { s: 1.5, c: 0xffc080, k: 2, l: 0.06, cell: 3 }); }
    return [0, 0];
  }
  // ---- a shooter: down behind cover, up or out to fire a burst, down again, and off to another place. Aim at it in the open and it dashes; stand still and it throws
  function gun(e, dt, tp, dist, dn, seeT, see) {
    if (e.sniper) return sniper(e, dt, dist); const pt = C.pt(), g = (e.g ??= { st: 'pick', t: 0, n: 0, aim: 0 }), s = e.speed, hurt = P.hp < P.maxHp * TUNE.hurt;
    if ((g.lt = (g.lt || 0) - dt) <= 0) { g.lt = 0.12; const to = e.tgt ? V(tp.x, tp.y + 1, tp.z) : C.chest(); g.los = seeT && C.clearLine(V(e.pos.x, e.pos.y + 1.32, e.pos.z), to); const q = C.camera.position, f = C.camera.getWorldDirection(_a), x = e.pos.x - q.x, y = e.pos.y + 1 - q.y, z = e.pos.z - q.z, t = x * f.x + y * f.y + z * f.z; g.inSight = g.los && !e.duck && t > 0 && Math.hypot(x - f.x * t, y - f.y * t, z - f.z * t) < 0.95; }
    g.aim = Math.max(0, g.aim + (g.inSight ? dt : -dt * 2));
    if (e.call > 0) { e.duck = false; return [0, 0]; } // busy calling the others: this is the moment to stop it
    if (e.burst) { const B = e.burst; e.duck = false; B.t -= dt; while (e.burst && B.t <= 0) { B.t += B.int; C.foeShot(e, B); if (--B.n <= 0) { e.burst = null; g.n++; g.t = rnd(TUNE.hide); g.st = g.spot && g.n < TUNE.bursts ? 'back' : 'pick'; } } return g.spot ? [0, 0] : [-dn.z * e.strafe * s * 0.5, dn.x * e.strafe * s * 0.5]; }
    // it hopped onto a table or a railing: down again, on the side away from you if there is floor there
    if (e.onGround && !(e.burst) && C.near(e.pos.x, e.pos.z).some((b) => Math.abs(b.max.y - e.pos.y) < 0.12 && b.max.y - b.min.y < 1.7 && Math.min(b.max.x - b.min.x, b.max.z - b.min.z) < 1.3 && e.pos.x > b.min.x - 0.3 && e.pos.x < b.max.x + 0.3 && e.pos.z > b.min.z - 0.3 && e.pos.z < b.max.z + 0.3)) {
      const D = [[-dn.x, -dn.z], [-dn.z, dn.x], [dn.z, -dn.x], [dn.x, dn.z]].find(([x, z]) => C.floorUnder(e.pos.x + x * 1.3, e.pos.z + z * 1.3, e.pos.y - 1.1)); if (D) { e.duck = false; if (g.st !== 'open') g.st = 'pick'; return [D[0] * s * 1.2, D[1] * s * 1.2]; }
    }
    const shotAt = pt - Math.max(e.pain ?? -9, e.near ?? -9) < 0.3;
    if ((g.aim > TUNE.aimed || (shotAt && !e.duck)) && e.onGround && pt > (e.evCd || 0) && pt > G.dash) { e.duck = false; if (C.evade(e, dn)) { G.dash = pt + TUNE.dashGap; e.evCd = pt + rnd(TUNE.dash); g.aim = 0; if (g.st !== 'run') g.st = 'pick'; return [e.vel.x, e.vel.z]; } e.evCd = pt + 0.5; }
    const may = alive((q) => q !== e && !q.sniper && (q.burst || q.atk?.type === 'shot')).length < (hurt ? TUNE.shootersHurt : TUNE.shooters), fire = () => { if (g.los && may && e.atkCd <= 0 && dist < 42) { e.blind = false; e.duck = false; C.startEnemyAtk(e, C.ATKS.gShot); return true; } return false; };
    if (!e.light && !hurt && see && !e.tgt && C.DIR.still > TUNE.still && pt > G.nade && dist > 7 && dist < 26 && Math.abs(P.pos.y - e.pos.y) < 9) { G.nade = pt + TUNE.nadeGap; e.duck = false; C.startEnemyAtk(e, C.ATKS.gNade); return [0, 0]; }
    const go = (x, z, v) => { const dx = x - e.pos.x, dz = z - e.pos.z, l = Math.hypot(dx, dz) || 1; return C.steer(e, dx / l * Math.min(v, l * 6), dz / l * Math.min(v, l * 6)); };
    g.t -= dt;
    if (g.st === 'pick') { const q = spot(C, e, tp, { last: g.spot, flank: e.role === 'flanker' && !e.tgt ? Math.atan2(-Math.cos(C.yaw()), -Math.sin(C.yaw())) : null }); g.spot = q; g.n = 0; g.st = q ? 'run' : 'open'; g.t = q ? 4.5 : 1.6; }
    if (g.st === 'run' || g.st === 'back') { e.duck = false; const d = Math.hypot(g.spot.x - e.pos.x, g.spot.z - e.pos.z); if (d < 0.3) { g.st = 'hide'; g.t = rnd(TUNE.hide); } else { if (g.st === 'run' && g.t < 0) { g.st = 'open'; g.t = 2; } return go(g.spot.x, g.spot.z, s * (g.st === 'run' ? 1.75 : 1)); } }
    if (g.st === 'hide') {
      e.duck = true; if ((g.ct = (g.ct || 0) - dt) <= 0) { g.ct = 0.3; if (C.clearLine(V(tp.x, tp.y + 1.5, tp.z), V(e.pos.x, e.pos.y + 0.7, e.pos.z))) { g.st = 'pick'; return [0, 0]; } } // you went round it
      if (g.t <= 0 && may) { g.st = 'peek'; g.t = 1.8; e.atkCd = Math.min(e.atkCd, 0.1); } return [0, 0];
    }
    if (g.st === 'peek') { e.duck = false; if (fire()) return [0, 0]; if (g.t <= 0) { g.st = g.los ? 'back' : 'pick'; return [0, 0]; } const d = Math.hypot(g.spot.px - e.pos.x, g.spot.pz - e.pos.z); return d > 0.25 ? go(g.spot.px, g.spot.pz, s) : [0, 0]; }
    // in the open: keep the distance, keep moving, look for cover again
    e.duck = false; if (g.t <= 0) g.st = 'pick'; if (fire()) return [0, 0]; if (Math.random() < dt * 0.5) e.strafe *= -1; const k = dist > 24 || !g.los ? 1 : dist < 9 ? -1.1 : 0, r = [dn.x * s * k - dn.z * e.strafe * s * 0.7, dn.z * s * k + dn.x * e.strafe * s * 0.7]; return C.steer(e, r[0], r[1]);
  }
  return { calm, gun, drop(e) { if (e.beam) { scene.remove(e.beam); e.beam.geometry.dispose(); e.beam.material.dispose(); e.beam = null; } } };
}
