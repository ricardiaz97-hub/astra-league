// First-person movement in the spirit of Titanfall 2: momentum, double jump, wall run, slide, mantle. Metres and seconds.
import { height, normal, HALF } from './world.js';
export const M = { r: 0.35, stand: 1.8, crouch: 1.1, run: 8.2, walk: 3.6, ground: 11, air: 16, g: 19, jump: 7.2, jump2: 6.8, coyote: 0.14, buffer: 0.12,
  wallSpeed: 10.5, wallTime: 1.9, wallOut: 6.5, wallUp: 6.6, slideMin: 5.5, slideKick: 3, slideCap: 13, slideFric: 0.3, max: 26, mantle: 0.26 };
export const newPlayer = (x, y, z) => ({ x, y, z, vx: 0, vy: 0, vz: 0, h: M.stand, ground: false, sand: false, coyote: 0, buf: 0, jumps: 1, wall: null, wallCd: 0, lastWall: null,
  slide: false, slideCd: 0, mantle: null, ev: [] });
const hits = (p, b, h = p.h) => p.x + M.r > b.x0 && p.x - M.r < b.x1 && p.z + M.r > b.z0 && p.z - M.r < b.z1 && p.y + h > b.y0 + 1e-4 && p.y < b.y1 - 1e-4;
const free = (p, x, y, z, h, list) => { const q = { x, y, z }; return !list.some((b) => hits(q, b, h)); };

function slideAxis(p, a, d, list, wish) {
  p[a] += d;
  for (const b of list) {
    if (!hits(p, b)) continue;
    const rise = b.y1 - p.y;
    if (p.ground && rise <= 0.55 && free(p, p.x, b.y1 + 0.001, p.z, p.h, list)) { p.y = b.y1 + 0.001; continue; }
    const s = Math.sign(d) || 1, n = { x: 0, z: 0 }; n[a] = -s;
    p[a] = s > 0 ? b[a + '0'] - M.r - 1e-4 : b[a + '1'] + M.r + 1e-4;
    p['v' + a] = 0;
    if (rise > 0.4 && rise < 2.1 && p.vy < 5 && wish.x * n.x + wish.z * n.z < -0.4) {
      const tx = p.x - n.x * 0.75, tz = p.z - n.z * 0.75, ty = b.y1 + 0.002;
      if (free(p, tx, ty, tz, M.crouch, list) && free(p, p.x, ty, p.z, M.crouch, list)) { p.mantle = { t: 0, x: p.x, y: p.y, z: p.z, tx, ty, tz, n }; p.wall = null; p.slide = false; p.ev.push('mantle'); return; }
    }
  }
}
function findWall(p, list) {
  for (const b of list) {
    if (b.y1 - b.y0 < 3 || b.y0 > p.y + 0.4 || b.y1 < p.y + 1.2) continue;
    const inX = p.x > b.x0 && p.x < b.x1, inZ = p.z > b.z0 && p.z < b.z1, reach = M.r + 0.22;
    if (inZ && Math.abs(b.x0 - p.x) < reach && p.x < b.x0) return { b, x: -1, z: 0 };
    if (inZ && Math.abs(p.x - b.x1) < reach && p.x > b.x1) return { b, x: 1, z: 0 };
    if (inX && Math.abs(b.z0 - p.z) < reach && p.z < b.z0) return { b, x: 0, z: -1 };
    if (inX && Math.abs(p.z - b.z1) < reach && p.z > b.z1) return { b, x: 0, z: 1 };
  }
  return null;
}
// push toward the wish direction; keeps speed already earned but never adds beyond `top`
function push(p, w, top, acc, dt) {
  const before = Math.hypot(p.vx, p.vz); p.vx += w.x * acc * dt; p.vz += w.z * acc * dt;
  const now = Math.hypot(p.vx, p.vz), cap = Math.max(top, before); if (now > cap) { p.vx *= cap / now; p.vz *= cap / now; }
}
// i: { f, r, yaw, jump (pressed this step), crouch (held) }
export function step(p, i, list, dt) {
  p.wallCd -= dt; p.slideCd -= dt; p.buf = i.jump ? M.buffer : p.buf - dt;
  if (p.mantle) {
    const m = p.mantle; m.t += dt / M.mantle; const k = Math.min(1, m.t), up = Math.min(1, k * 1.6), fw = Math.max(0, (k - 0.4) / 0.6);
    p.y = m.y + (m.ty - m.y) * up; p.x = m.x + (m.tx - m.x) * fw; p.z = m.z + (m.tz - m.z) * fw; p.h = M.crouch;
    if (k >= 1) { p.mantle = null; p.vx = -m.n.x * 6; p.vz = -m.n.z * 6; p.vy = 0; p.jumps = 1; p.ground = true; p.sand = false; }
    return;
  }
  const s = Math.sin(i.yaw), c = Math.cos(i.yaw), l = Math.hypot(i.f, i.r) || 1, fx = -s, fz = -c, w = { x: (fx * i.f + c * i.r) / l, z: (fz * i.f - s * i.r) / l };
  let sp = Math.hypot(p.vx, p.vz);

  // ---- crouch and slide
  const wantH = i.crouch || p.slide ? M.crouch : M.stand;
  if (wantH < p.h) p.h = Math.max(wantH, p.h - 6 * dt); else if (wantH > p.h) { const h = Math.min(wantH, p.h + 6 * dt); if (free(p, p.x, p.y, p.z, h, list)) p.h = h; }
  if (p.ground && i.crouch && !p.slide && sp > M.slideMin) {
    p.slide = true; p.ev.push('slide');
    if (p.slideCd <= 0 && sp < M.slideCap) { const k = Math.min(M.slideCap, sp + M.slideKick) / sp; p.vx *= k; p.vz *= k; }
    p.slideCd = 1.4;
  }
  if (p.slide && (!i.crouch || (p.ground && sp < 3))) p.slide = false;

  // ---- wall run
  if (!p.ground && !p.wall && p.wallCd <= 0 && p.vy < 7 && i.f > 0 && !i.crouch) {
    const q = findWall(p, list), tx = q && -q.z, tz = q && q.x, along = q && p.vx * tx + p.vz * tz;
    if (q && Math.abs(along) > 3 && w.x * q.x + w.z * q.z < 0.35 && p.y - height(p.x, p.z) > 0.5) {
      const dir = Math.sign(along), same = p.lastWall && p.lastWall.b === q.b && p.lastWall.x === q.x && p.lastWall.z === q.z;
      p.wall = { ...q, tx: tx * dir, tz: tz * dir, t: same ? M.wallTime * 0.6 : 0, side: Math.sign(-(q.x * c - q.z * s)) || 1 };
      if (!same) { p.jumps = 1; p.vy = Math.max(p.vy * 0.5, 1.6); }
      const keep = Math.max(Math.abs(along), Math.min(sp, M.wallSpeed)); p.vx = p.wall.tx * keep; p.vz = p.wall.tz * keep; p.lastWall = q; p.ev.push('wall');
    }
  }
  if (p.wall) {
    const W = p.wall, q = findWall(p, list); W.t += dt; W.side = Math.sign(-(W.x * c - W.z * s)) || 1;
    if (p.buf > 0) {
      p.vx += W.x * M.wallOut + fx * 1.5; p.vz += W.z * M.wallOut + fz * 1.5; p.vy = M.wallUp; p.buf = 0; p.wall = null; p.wallCd = 0.22; p.jumps = 1; p.ev.push('walljump');
    } else if (!q || q.x !== W.x || q.z !== W.z || W.t > M.wallTime || i.f <= 0 || i.crouch) { p.wall = null; p.wallCd = 0.3; if (q) { p.vx += W.x * 1.5; p.vz += W.z * 1.5; } } 
    else {
      let v = p.vx * W.tx + p.vz * W.tz; v = v < M.wallSpeed ? Math.min(M.wallSpeed, v + 14 * dt) : v - 0.6 * dt;
      p.vx = W.tx * v - W.x * 0.6; p.vz = W.tz * v - W.z * 0.6;
      p.vy += ((W.t < 1.1 ? 0.2 : -2.6 * (W.t - 1.1) - 0.3) - p.vy) * Math.min(1, 6 * dt);
      if (v < 3) { p.wall = null; p.wallCd = 0.3; }
    }
  }

  // ---- jump, then ground or air control
  if (p.buf > 0 && !p.wall) {
    if ((p.ground || p.coyote > 0) && free(p, p.x, p.y, p.z, Math.min(M.stand, p.h + 0.1), list)) { p.vy = Math.max(p.vy, 0) * 0.6 + M.jump; p.ground = false; p.coyote = 0; p.buf = 0; p.slide = false; p.ev.push('jump'); }
    else if (!p.ground && p.jumps > 0) { p.jumps--; p.vy = M.jump2; push(p, w, M.run, 60, 0.12); p.buf = 0; p.ev.push('double'); }
  }
  p.coyote = p.ground ? M.coyote : p.coyote - dt;
  const n = p.ground && p.sand ? normal(p.x, p.z) : { x: 0, y: 1, z: 0 };
  if (p.ground && p.slide) {
    p.vx += n.x * n.y * M.g * 1.4 * dt; p.vz += n.z * n.y * M.g * 1.4 * dt; sp = Math.hypot(p.vx, p.vz);
    const k = Math.max(0, 1 - M.slideFric * dt); p.vx *= k; p.vz *= k; push(p, w, 0, 5, dt);
  } else if (p.ground) {
    const top = i.crouch ? M.walk : M.run, moving = i.f || i.r, k = Math.max(0, 1 - (moving && sp <= top ? 3 : sp > top ? 2.2 : 9) * dt);
    p.vx *= k; p.vz *= k; if (moving) push(p, w, top, M.ground * 5, dt);
  } else if (!p.wall) { if (i.f || i.r) push(p, w, M.run, M.air, dt); p.vy -= M.g * dt; }
  sp = Math.hypot(p.vx, p.vz); if (sp > M.max) { p.vx *= M.max / sp; p.vz *= M.max / sp; }

  // ---- move and collide
  const was = p.ground, vy0 = p.vy;
  if (was) p.vy = p.sand ? -(n.x * p.vx + n.z * p.vz) / n.y : 0;
  slideAxis(p, 'x', p.vx * dt, list, w); if (p.mantle) return;
  slideAxis(p, 'z', p.vz * dt, list, w); if (p.mantle) return;
  p.x = Math.min(HALF - 8, Math.max(8 - HALF, p.x)); p.z = Math.min(HALF - 8, Math.max(8 - HALF, p.z));
  p.y += p.vy * dt; p.ground = false;
  for (const b of list) {
    if (!hits(p, b)) continue;
    if (p.vy <= 0 || p.y > (b.y0 + b.y1) / 2) { p.y = b.y1; p.vy = 0; p.ground = true; p.sand = false; } else { p.y = b.y0 - p.h - 1e-3; p.vy = 0; }
  }
  if (!p.ground && was && !p.sand) for (const b of list) if (p.y >= b.y1 - 1e-3 && p.y - b.y1 < 0.05 && p.x + M.r > b.x0 && p.x - M.r < b.x1 && p.z + M.r > b.z0 && p.z - M.r < b.z1) { p.y = b.y1; p.ground = true; }
  if (!p.ground) {
    const g = height(p.x, p.z), snap = was && p.sand ? (p.slide ? 0.02 : 0.3) : 0;
    if (p.y <= g + snap) {
      const m = normal(p.x, p.z), into = p.vx * m.x + p.vy * m.y + p.vz * m.z;
      if (!was && into < 0) { p.vx -= m.x * into; p.vz -= m.z * into; } // landing on a downhill turns the fall into speed
      p.y = g; p.ground = true; p.sand = true;
    }
  }
  if (p.ground) { if (!was) p.ev.push(vy0 < -9 ? 'landhard' : 'land'); p.vy = Math.min(p.vy, 0); p.jumps = 1; p.wall = null; p.lastWall = null; }
}
