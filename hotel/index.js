// LEVEL 3, HOTEL AURORA: puts the sky and the seven zones together and runs the mission. Each zone lives in its own file (zoneA.js .. zoneG.js) with build(K) and flow(K).
import * as plan from './plan.js';
import { makeKit } from './kit.js';
import { buildSky } from './sky.js';
import { buildAround } from './around.js';
import { flood } from '../sewer/check.js';
import { setup, props } from './fight.js';
import { guide, marks } from './guide.js';
import { runFights } from './fights.js';
import { garrison, rig } from './garrison.js';
const { ZONES } = plan, IDS = Object.keys(ZONES), q = new URLSearchParams(location.search).get('zone')?.toUpperCase(), only = ZONES[q] ? q : null; // ?zone=C#nivel3 starts in that zone with everything before it open
const S = { gates: {}, holds: [], zones: {}, kits: {}, flags: {}, marks: {}, light: null, power: 1 };
const col3 = () => ({ r: 0, g: 0, b: 0, setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; }, multiplyScalar(k) { this.r *= k; this.g *= k; this.b *= k; }, lerp(o, k) { this.r += (o.r - this.r) * k; this.g += (o.g - this.g) * k; this.b += (o.b - this.b) * k; } }), BOUNCE = col3(), HELD = col3();
export const HOTEL = {
  S, plan, roofs: plan.roofs, ground: plan.ground, places: plan.places, join: plan.join, spawn: ZONES[only || 'A'].spawn,
  light(P) { // last light: a weak violet key from above, shadows that go to plum and black; lamps, the fire below and the neon do the rest
    P.uKeyCol.value.setRGB(0.33, 0.31, 0.56); const p = S.c?.P.pos; S.in = (S.in ?? 0) + ((p && S.c.underRoof(p.x, p.z) ? 1 : 0) - (S.in ?? 0)) * 0.04; if (p && !(S.n = ((S.n ?? 0) + 1) % 8)) { // what the lamps around the player give: the shadows take their colour (light bounces off walls), and where there are few the eye opens, as it does in a dark room
      let L = 0; BOUNCE.setRGB(0, 0, 0); for (const l of S.c.STORY.lamps) { const q = 1 - l.p.distanceTo(p) / (l.r * 1.3); if (q <= 0 || l.p.y < p.y - 2 || l.p.y > p.y + 6) continue; /* not through floors */ const w = q * q * (l.flick && l.fk !== undefined ? l.fk : 1); BOUNCE.r += l.c.r * w; BOUNCE.g += l.c.g * w; BOUNCE.b += l.c.b * w; L += (l.c.r + l.c.g + l.c.b) / 3 * w; }
      S.lit = Math.min(1, L / 2.2); BOUNCE.multiplyScalar(0.07 / Math.max(1, L)); }
    HELD.lerp(BOUNCE, 0.06); S.eye = (S.eye ?? 0) + ((1 - (S.lit ?? 1)) - (S.eye ?? 0)) * 0.03; const k = 1.15 + S.in * 1.25 + S.eye * (0.35 + S.in * 1.1); // indoors the dark side of things gets more light, so rooms and robots still read
    P.uShadowTint.value.setRGB(0.085 * k + HELD.r, 0.066 * k + HELD.g, 0.125 * k + HELD.b); P.uBounceCol.value.setRGB(0.145 * k + HELD.r * 1.6, 0.085 * k + HELD.g * 1.6, 0.085 * k + HELD.b * 1.6); P.uFill.value = 1; P.uWet.value = 0.18 * (1 - S.in); S.light?.(P);
  },
  check() { // walk test over the real colliders
    const skip = new Set(Object.values(S.gates).flat().map((g) => g.col.userData.box)), B = S.c.boxes, pts = { ...Object.fromEntries(Object.entries(ZONES).map(([k, z]) => [k + ' inicio', z.spawn])), ...Object.fromEntries(S.holds.map((h, i) => [`${h.zone} usar ${i} ${h.label}`, [h.p.x, h.p.z, h.p.y]])), ...S.marks }, k = Object.keys(pts), rooms = [[-64, -152, 94, 224, 48]];
    const r = flood(B, HOTEL.spawn, Object.values(pts), { skip, rooms }), f = flood(B, HOTEL.spawn, Object.values(pts), { skip, rooms, foe: true }); return Object.fromEntries(k.map((n, i) => [n, { player: r.hit[i], onStairsOnly: f.hit[i] }]));
  },
};
S.isOpen = (id) => !S.gates[id] || !!S.flags['gate' + id];
export async function buildHotel(c) {
  const { THREE, scene, floor, hazeMat, STORY, LSH, tasks } = S.c = c; STORY.cover.length = 0;
  scene.background = new THREE.Color(0x0a0710); scene.fog = new THREE.Fog(0x2a1526, 60, 420); hazeMat.uniforms.uHazeC.value.set(0x3a1d38); hazeMat.uniforms.uSkyHaze.value = 0.12; floor.visible = false; // the ground is 1.5 m above the engine's floor
  for (const f of ['radio', 'neon_on', 'power_cut', 'gate']) c.NOX.list.push(`../hotel/${f}.mp3`); // played like any other recording: noxPlay('hotel/radio')
  S.open = (id) => { if (S.flags['gate' + id]) return; S.flags['gate' + id] = true; for (const g of S.gates[id] || []) { c.removeBox(g.col); LSH.dirty = true; c.noxAt('hotel/gate', g.p, 0.9, 30); let t = 0; tasks.push(c.onBeat((dt) => { const k = Math.min(1, (t += dt) / 2.4), e = k * k * (3 - 2 * k); for (const m of g.parts) m.position.y = g.h * 0.97 * e; return k < 1; })); } };
  buildSky(c); S.around = buildAround(c);
  const mods = await Promise.all(IDS.map((id) => import(`./zone${id}.js`).catch((e) => { if (!/Failed to fetch|Cannot find/.test(e.message)) console.error('hotel zone ' + id + ':', e); else console.warn('hotel zone ' + id + ' is missing'); return null; })));
  IDS.forEach((id, i) => { if (!mods[i]) return; const K = (S.kits[id] = makeKit(c, S, id, 3000 + i * 131)); try { mods[i].build(K); if (id === 'C') props(K); marks(K, id); rig(K, id); } catch (e) { console.error('hotel zone ' + id + ' build:', e); } K.done(); S.zones[id] = mods[i]; });
  for (const [id, g] of Object.entries(S.gates)) if (only && IDS.indexOf(id) <= IDS.indexOf(only)) for (const p of g) { c.removeBox(p.col); for (const m of p.parts) m.position.y = p.h * 0.97; S.flags['gate' + id] = true; }
  if (c.ENV_CATS) c.ENV_CATS.splice(0, c.ENV_CATS.length, 'mercado', 'bus_stops'); await c.loadEnv?.(); c.buildEnv?.(); // only the packs the hotel uses
}
export function hotelFlow(c) {
  const { STORY, P, keys, SPAWN, story } = c, from = only ? IDS.indexOf(only) : 0;
  STORY.tick = (dt) => { // hold T, as in the sewer
    let near = null; for (const h of S.holds) { if (h.done || (h.when && !h.when())) continue; if (h.p.distanceTo(P.pos) < h.r) near = h; else h.k = Math.max(0, h.k - dt * 0.7); }
    if (near) { near.k = keys.KeyT ? near.k + dt : Math.max(0, near.k - dt * 0.7); STORY.prompt = `Mantén T para ${near.label} · ${Math.min(100, Math.floor(near.k / near.secs * 100))}%`; if (near.k >= near.secs) { near.done = true; STORY.prompt = ''; c.sfx.ui('confirm'); near.on?.(); } }
    if (P.pos.y < 0.6 || Math.abs(P.pos.x) > 130 || P.pos.z > 226 || P.pos.z < -200) { P.pos.copy(SPAWN); P.vel.set(0, 0, 0); c.hookOff(); } // over the parapet: back to the checkpoint
  };
  const send = c.encounter, up = ([t, x, z, y = 0, o]) => [t, x, z, Math.max(y, c.groundAt(x + 0.07, z + 0.07, y + 1.2) + 0.02), o]; // the hill is made of steps: a robot placed a hand too low would stand inside one and fall through (0.07: never ask exactly on a joint)
  c.encounter = (name, waves, done, o) => send(name, waves.map((w) => w.map(up)), done, o);
  c.tasks.push(() => { for (const e of c.enemies) if (!e.dead) { if (e.pos.y < 1) { if (e.safe) { e.pos.copy(e.safe); e.vel.set(0, 0, 0); } } else if (e.onGround) (e.safe ??= e.pos.clone()).copy(e.pos); } return true; }); // off the cliff: back to where it last stood, or its wave would never end
  setup(c, S); guide(c, S); runFights(c, S); garrison(c, S); if (only && from > 1) S.search();
  const inside = () => c.underRoof(P.pos.x, P.pos.z); c.noxBed('Ambiance_Wind_Calm', () => (inside() ? 0.08 : 0.3)); c.noxBed('Ambiance_Cicadas', () => (inside() ? 0.03 : 0.16)); c.noxBed('Ambiance_Fire_Big', () => (P.pos.z > 100 && P.pos.z < 152 ? 0.14 : 0.03));
  IDS.forEach((id, i) => { if (i >= from && S.zones[id]?.flow) try { S.zones[id].flow(S.kits[id]); } catch (e) { console.error('hotel flow ' + id + ':', e); } });
  if (only && from > 1) S.sign?.wake(true);
}
