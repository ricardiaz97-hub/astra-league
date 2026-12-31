// node desierto/test.mjs — checks the movement and the map without a browser
import assert from 'node:assert/strict';
import { height, boxes, boxesNear, outposts, ray, floorAt, HALF, rng } from './world.js';
import { newPlayer, step, M } from './move.js';
const dt = 1 / 120, sp = (p) => Math.hypot(p.vx, p.vz);
const run = (p, secs, inp, list = boxesNear(p.x, p.z, 60), each) => { for (let t = 0; t < secs; t += dt) { step(p, { f: 0, r: 0, yaw: 0, jump: false, crouch: false, ...(typeof inp === 'function' ? inp(t, p) : inp) }, list, dt); each?.(p, t); } return p; };
const slab = (o) => ({ x0: -9, x1: 9, y0: 400, y1: 401, z0: -400, z1: 9, mat: 'x', ...o }), floor = slab({});
{ const p = run(newPlayer(0, 401, 0), 2, { f: 1 }, [floor]); assert(p.ground && Math.abs(sp(p) - M.run) < 0.6, 'run speed ' + sp(p)); }
{ let top = 0; run(newPlayer(0, 401, 0), 1.5, (t) => ({ jump: Math.abs(t - 0.1) < dt / 2 || Math.abs(t - 0.45) < dt / 2 }), [floor], (p) => { top = Math.max(top, p.y - 401); }); assert(top > 2 && top < 4, 'double jump ' + top); }
{ const wall = slab({ x0: 1, x1: 2, y1: 412 }), ev = []; let onWall = 0; const p = newPlayer(0.4, 401, 0);
  run(p, 3, (t) => ({ f: 1, r: 0.3, jump: Math.abs(t - 0.6) < dt / 2 || Math.abs(t - 1.7) < dt / 2 }), [floor, wall], (q) => { if (q.wall) { onWall += dt; assert(q.wall.side === 1, 'wall is on the right'); } ev.push(...q.ev.splice(0)); });
  assert(onWall > 0.6 && ev.includes('wall') && ev.includes('walljump'), 'wall run ' + onWall + ' ' + ev); }
{ const ledge = slab({ z1: -6, y1: 402.9 }), ev = []; const p = newPlayer(0, 401, 0); run(p, 2, (t) => ({ f: 1, jump: Math.abs(t - 0.6) < dt / 2 }), [floor, ledge], (q) => ev.push(...q.ev.splice(0))); assert(ev.includes('mantle') && p.y > 402.8, 'mantle ' + ev + p.y); }
{ let best = 0; for (let k = 0; k < 12; k++) { const p = newPlayer(150 + k * 9, 0, 150); p.y = height(p.x, p.z); run(p, 5, (t) => ({ f: 1, crouch: t > 1, yaw: Math.PI / 2 * (k % 4) }), [], (q) => { best = Math.max(best, sp(q)); }); } assert(best > M.slideCap + 1, 'sliding dunes gains speed ' + best); console.log('best dune slide', best.toFixed(1), 'm/s'); }
// random play on the real map: never inside a ruin, under the sand, or NaN
const R = rng(3); let steps = 0;
for (let k = 0; k < 60; k++) {
  const o = outposts[k % 9], p = newPlayer(o.x + 33 + R() * 6, 0, o.z + 33 * (R() < 0.5 ? 1 : -1)); p.y = floorAt(p.x, p.z, 1e9); if (boxes.some((b) => p.x > b.x0 - 1 && p.x < b.x1 + 1 && p.z > b.z0 - 1 && p.z < b.z1 + 1)) continue;
  let yaw = R() * 6, f = 1, r = 0, crouch = false, list = [];
  for (let t = 0; t < 1800; t++) {
    if (t % 30 === 0) { yaw += (R() - 0.5) * 2; r = ((R() * 3) | 0) - 1; f = R() < 0.9 ? 1 : -1; crouch = R() < 0.25; list = boxesNear(p.x, p.z, 30); }
    step(p, { f, r, yaw, crouch, jump: R() < 0.03 }, list, dt); p.ev.length = 0; steps++;
    assert(Number.isFinite(p.x + p.y + p.z + p.vx + p.vy + p.vz), 'NaN'); assert(p.y > height(p.x, p.z) - 0.05, 'under the sand');
    if (!p.mantle) for (const b of list) assert(!(p.x > b.x0 + 0.05 && p.x < b.x1 - 0.05 && p.z > b.z0 + 0.05 && p.z < b.z1 - 0.05 && p.y + 0.9 > b.y0 && p.y + 0.9 < b.y1), 'inside a ruin');
  }
}
for (const o of outposts) { const h = ray({ x: o.x + 40, y: o.y + 30, z: o.z + 40 }, { x: 0, y: -1, z: 0 }, 60); assert(h && Math.abs(h.t - (o.y + 30 - height(o.x + 40, o.z + 40))) < 0.1, 'ray hits sand'); }
console.log('ok', boxes.length, 'ruins,', steps, 'random steps, half', HALF);
