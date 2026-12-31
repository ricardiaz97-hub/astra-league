// node tiroteo/test.mjs — checks the movement and the room without a browser
import assert from 'node:assert/strict';
import { boxes, doors, covers, path, blocked, clear, floorAt, START, X, Z } from './room.js';
import { newPlayer, step, M } from './move.js';
const dt = 1 / 120, sp = (p) => Math.hypot(p.vx, p.vz), at = (t, s) => Math.abs(t - s) < dt / 2;
const run = (p, secs, inp, each, list = boxes) => { for (let t = 0; t < secs; t += dt) { step(p, { f: 0, r: 0, yaw: 0, jump: false, crouch: false, ...inp(t) }, list, dt); each?.(p); } return p; };
const floor = [{ x0: -99, x1: 99, y0: -1, y1: 0, z0: -99, z1: 99 }];
assert(Math.abs(sp(run(newPlayer(0, 0, 0), 2, () => ({ f: 1 }), null, floor)) - M.run) < 0.3, 'run speed');
{ let top = 0; run(newPlayer(0, 0, 0), 1.2, (t) => ({ jump: at(t, 0.1) || at(t, 0.35) }), (p) => { top = Math.max(top, p.y); }, floor); assert(top > 0.8 && top < 1.2, 'one human jump ' + top); }
{ let slid = 0; const p = run(newPlayer(0, 0, 0), 3, (t) => ({ f: 1, crouch: t > 1 }), (q) => { if (q.slide) slid += dt; }, floor); assert(slid > 0.4 && slid < 1.2 && sp(p) < 3.2, 'short slide ' + slid); }
{ const ev = []; run(newPlayer(0, 0, 16), 2, (t) => ({ f: 1, jump: at(t, 0.35) }), (q) => ev.push(...q.ev.splice(0))); assert(ev.includes('mantle'), 'vault low cover ' + ev); }
{ const p = run(newPlayer(18, 0, 11), 2.2, () => ({ f: 1 })); assert(p.y > 2.9, 'stairs reach the balcony ' + p.y); run(p, 2.2, () => ({ f: -1 }), (q) => assert(q.ground, 'walks down without falling')); assert(p.y < 0.1, 'back down ' + p.y); }
for (const [x, z] of doors) { assert(!blocked(x, z)); for (const c of covers) assert(path(x, z, c.x, c.z)?.length, 'route'); }
let s = 5, k = 0; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
for (let n = 0; n < 40; n++) { const p = newPlayer(START.x, 0, START.z); let f = 1, r = 0, yaw = 0, crouch = false; for (let t = 0; t < 1800; t++, k++) { if (t % 40 === 0) { yaw += (R() - 0.5) * 3; r = ((R() * 3) | 0) - 1; f = R() < 0.9 ? 1 : -1; crouch = R() < 0.3; } step(p, { f, r, yaw, crouch, jump: R() < 0.03 }, boxes, dt); p.ev.length = 0; assert(p.y > -0.01 && Math.abs(p.x) < X && Math.abs(p.z) < Z, 'left the room'); for (const b of boxes) if (!p.mantle) assert(!(p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1 && p.y + 0.5 > b.y0 && p.y + 0.5 < b.y1), 'inside a wall'); } }
const spot = { x: 0, y: 1.5, z: START.z }; assert(covers.some((c) => !clear({ x: c.x, y: 0.7, z: c.z }, spot) && clear({ x: c.x, y: 1.45, z: c.z }, spot)), 'some cover hides crouched and shoots standing');
console.log('ok', boxes.length, 'boxes,', covers.length, 'cover spots,', k, 'random steps');
