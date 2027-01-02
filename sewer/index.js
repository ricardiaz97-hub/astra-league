// LEVEL 2, ALCANTARILLAS: puts the shell and the six zones together and runs the mission. Each zone lives in its own file, zoneA.js .. zoneF.js, with build(K) and flow(K).
import * as plan from './plan.js';
import { makeKit, rng, shores, uBody } from './kit.js';
import { flood } from './check.js';
const { ZONES, WALLS, WALK, HIGH } = plan, IDS = Object.keys(ZONES);
const only = new URLSearchParams(location.search).get('zone')?.toUpperCase(); // ?zone=B#nivel2: start in that zone, every gate behind it open (building and testing)
const S = { gates: {}, holds: [], zones: {}, kits: {}, flags: {}, light: null };
export const SEWER = {
  S, plan, roofs: plan.roofs, ground: plan.ground, places: plan.places, join: plan.join, spawn: ZONES[only && ZONES[only] ? only : 'A'].spawn,
  light(P) { // no moon down here: a cold, low ambient, so the lamps do the work and the robots still read against the walls
    P.uKeyCol.value.setRGB(0.085, 0.115, 0.15); P.uShadowTint.value.setRGB(0.085, 0.135, 0.155); P.uBounceCol.value.setRGB(0.12, 0.125, 0.105); P.uFill.value = 1.15; P.uWet.value = 0.62; S.light?.(P);
    if (S.c) { const { P: me, STORY, enemies } = S.c, near = [me, ...STORY.allies, ...enemies].filter((e) => e.pos && !e.dead).sort((a, b) => a.pos.distanceToSquared(me.pos) - b.pos.distanceToSquared(me.pos)); uBody.value.forEach((v, i) => { const e = near[i]; e ? v.set(e.pos.x, e.pos.y, e.pos.z, Math.max(0.22, (e.r || 0.4) * 0.7)) : v.set(0, 0, 0, 0); }); } // the water draws foam around the ten closest that wade
  },
  check() { // walk test over the real colliders; true everywhere = the mission can be finished on foot
    const skip = new Set(Object.values(S.gates).flat().map((g) => g.col.userData.box)), B = S.c.boxes, doors = { B: [0, 60, 0], C: [33, 14, WALK], D: [28, -22, WALK], E: [-3, -60, WALK], F: [0, -150, 0] }, high = { C: [33, 24.5, HIGH], D: [28, -9.5, HIGH], E: [21, -60, HIGH] };
    const rooms = [...Object.values(ZONES).map((z) => [...z.r, z.h]), ...WALLS.flatMap((w) => w.open.map(([a, b, , t]) => (w.axis === 'x' ? [a, w.p[0], b, w.p[1], t] : [w.p[0], a, w.p[1], b, t])))], leaks = [];
    const pts = { ...Object.fromEntries(Object.entries(doors).map(([k, v]) => ['low ' + k, v])), ...Object.fromEntries(Object.entries(high).map(([k, v]) => ['high ' + k, v])), ...Object.fromEntries(S.holds.map((h, i) => [h.zone + ' hold ' + i + ' ' + h.label, [h.p.x, h.p.z, h.p.y]])), ...S.marks }; const k = Object.keys(pts), r = flood(B, ZONES.A.spawn, Object.values(pts), { skip, rooms, leaks }), f = flood(B, ZONES[only && ZONES[only] ? only : 'A'].spawn, Object.values(pts), { skip, foe: true, rooms }); SEWER.leaks = leaks; return Object.fromEntries(k.map((n, i) => [n, { player: r.hit[i], onStairsOnly: f.hit[i] }]));
  },
};
S.marks = {}; // zone files add points here ([x, z, y]) that check() must be able to reach
S.isOpen = (id) => !S.gates[id] || !!S.flags['gate' + id];
export async function buildSewer(c) {
  const { THREE, scene, floor, hazeMat, STORY, V, LSH, solids, boxes, tasks } = S.c = c; const drop = c.removeBox; c.removeBox = (m) => { drop(m); if (S.wet) shores(THREE, boxes, m.userData.box); }; /* a gate or sluice that opens takes its foam with it */ STORY.cover.length = 0;
  scene.background = new THREE.Color(0x05090c); scene.fog = new THREE.Fog(0x0a1418, 40, 260); hazeMat.uniforms.uHazeC.value.set(0x1d3a42); hazeMat.uniforms.uSkyHaze.value = 0.2;
  floor.material = c.astraMat('Concrete_Slate_A'); floor.scale.multiplyScalar(3.2); { const uv = floor.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3.2, uv.getY(i) * 3.2); uv.needsUpdate = true; } floor.material.color.set(0x59635f);
  S.open = (id) => { // the gates of a doorway rise into the wall
    if (S.flags['gate' + id]) return; S.flags['gate' + id] = true;
    for (const g of S.gates[id] || []) { c.removeBox(g.col); LSH.dirty = true; c.noxAt('Truck_Back_Door_Opening', g.p, 0.9, 30); c.sw('slam', { p: g.p.clone(), v: 0.8 }); let t = 0; tasks.push(c.onBeat((dt) => { const k = Math.min(1, (t += dt) / 2.4), e = k * k * (3 - 2 * k); for (const m of g.parts) m.position.y = g.h * 0.97 * e; return k < 1; })); }
  };
  // the shell: each wall is split where it leaves one zone and enters the next, so a zone out of sight is not drawn
  const shell = makeKit(c, S, 'shell', 7); for (const w of WALLS) shell.wall(w.axis, w.p[0], w.p[1], w.a[0], w.a[1], w.h, w.open, { waterline: 1.7 }); for (const z of Object.values(ZONES)) shell.sol(z.r[0] - 2, z.h, z.r[1] - 2, z.r[2] + 2, z.h + 3, z.r[3] + 2).userData.box.ghost = true; /* a lid nobody sees: no climbing over the walls */ shell.done();
  const mods = await Promise.all(IDS.map((id) => import(`./zone${id}.js`).catch((e) => { console.error('sewer zone ' + id + ':', e); return null; }))); // a zone that fails to load leaves its room empty instead of stopping the level
  IDS.forEach((id, i) => { if (!mods[i]) return; const K = (S.kits[id] = makeKit(c, S, id, 1000 + i * 97)); try { mods[i].build(K); } catch (e) { console.error('sewer zone ' + id + ' build:', e); } K.done(); S.zones[id] = mods[i]; });
  for (const [id, g] of Object.entries(S.gates)) if (only && ZONES[only] && IDS.indexOf(id) <= IDS.indexOf(only)) for (const q of g) { c.removeBox(q.col); for (const m of q.parts) m.position.y = q.h * 0.97; S.flags['gate' + id] = true; }
  shores(THREE, boxes); S.wet = true;
}
export function sewerFlow(c) {
  const { STORY, P, keys, story, SPAWN } = c;
  STORY.tick = (dt) => { // hold T
    let near = null; for (const h of S.holds) { if (h.done || (h.when && !h.when())) continue; if (h.p.distanceTo(P.pos) < h.r) near = h; else h.k = Math.max(0, h.k - dt * 0.7); }
    if (near) { near.k = keys.KeyT ? near.k + dt : Math.max(0, near.k - dt * 0.7); STORY.prompt = `Mantén T para ${near.label} · ${Math.min(100, Math.floor(near.k / near.secs * 100))}%`; if (near.k >= near.secs) { near.done = true; STORY.prompt = ''; c.sfx.ui('confirm'); near.on?.(); } }
    if (Math.abs(P.pos.x) > 100 || P.pos.z > 125 || P.pos.z < -226) { P.pos.copy(SPAWN); P.vel.set(0, 0, 0); } // out of the world by any means: back to the checkpoint
  };
  const at = (r) => () => { const p = P.pos; return p.x > r[0] && p.x < r[2] && p.z > r[1] && p.z < r[3]; }, big = at(ZONES.E.r), pump = at(ZONES.C.r);
  c.noxBed('Ambiance_Cave_Drips', () => 0.3); c.noxBed('Ambiance_Cave_Deep', () => (big() ? 0.34 : 0.16)); c.noxBed('Atmosphere_Scifi_Bunker', () => (pump() ? 0.26 : 0.08));
  const from = only && ZONES[only] ? IDS.indexOf(only) : 0; IDS.forEach((id, i) => { if (i >= from && S.zones[id]?.flow) try { S.zones[id].flow(S.kits[id]); } catch (e) { console.error('sewer flow ' + id + ':', e); } });
}
