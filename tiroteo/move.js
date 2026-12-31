// First-person movement of a fit human: run, one jump, short slide, mantle. Metres and seconds.
export const M = { r: 0.35, stand: 1.7, crouch: 1.05, run: 6.2, walk: 2.8, ground: 11, air: 7, g: 19, jump: 6.3, coyote: 0.1, buffer: 0.12,
  slideMin: 4.8, slideKick: 2.4, slideCap: 8.6, slideFric: 1.5, mantle: 0.36 };
export const newPlayer = (x, y, z) => ({ x, y, z, vx: 0, vy: 0, vz: 0, h: M.stand, ground: false, coyote: 0, buf: 0,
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
      if (free(p, tx, ty, tz, M.crouch, list) && free(p, p.x, ty, p.z, M.crouch, list)) { p.mantle = { t: 0, x: p.x, y: p.y, z: p.z, tx, ty, tz, n }; p.slide = false; p.ev.push('mantle'); return; }
    }
  }
}
// push toward the wish direction; keeps speed already earned but never adds beyond `top`
function push(p, w, top, acc, dt) {
  const before = Math.hypot(p.vx, p.vz); p.vx += w.x * acc * dt; p.vz += w.z * acc * dt;
  const now = Math.hypot(p.vx, p.vz), cap = Math.max(top, before); if (now > cap) { p.vx *= cap / now; p.vz *= cap / now; }
}
// i: { f, r, yaw, jump (pressed this step), crouch (held) }
export function step(p, i, list, dt) {
  p.slideCd -= dt; p.buf = i.jump ? M.buffer : p.buf - dt;
  if (p.mantle) {
    const m = p.mantle; m.t += dt / M.mantle; const k = Math.min(1, m.t), up = Math.min(1, k * 1.6), fw = Math.max(0, (k - 0.4) / 0.6);
    p.y = m.y + (m.ty - m.y) * up; p.x = m.x + (m.tx - m.x) * fw; p.z = m.z + (m.tz - m.z) * fw; p.h = M.crouch;
    if (k >= 1) { p.mantle = null; p.vx = -m.n.x * 3; p.vz = -m.n.z * 3; p.vy = 0; p.ground = true; }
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

  // ---- jump, then ground or air control
  if (p.buf > 0 && (p.ground || p.coyote > 0) && free(p, p.x, p.y, p.z, Math.min(M.stand, p.h + 0.1), list)) { p.vy = M.jump; p.ground = false; p.coyote = 0; p.buf = 0; p.slide = false; p.ev.push('jump'); }
  p.coyote = p.ground ? M.coyote : p.coyote - dt;
  if (p.ground && p.slide) { const k = Math.max(0, 1 - M.slideFric * dt); p.vx *= k; p.vz *= k; push(p, w, 0, 4, dt); }
  else if (p.ground) {
    const top = i.crouch ? M.walk : M.run, moving = i.f || i.r, k = Math.max(0, 1 - (moving && sp <= top ? 3 : moving ? 5 : 10) * dt);
    p.vx *= k; p.vz *= k; if (moving) push(p, w, top, M.ground * 5, dt);
  } else { if (i.f || i.r) push(p, w, M.run, M.air, dt); p.vy -= M.g * dt; }

  // ---- move and collide
  const was = p.ground, vy0 = p.vy; if (was) p.vy = 0;
  slideAxis(p, 'x', p.vx * dt, list, w); if (p.mantle) return;
  slideAxis(p, 'z', p.vz * dt, list, w); if (p.mantle) return;
  p.y += p.vy * dt; p.ground = false;
  for (const b of list) {
    if (!hits(p, b)) continue;
    if (p.vy <= 0) { p.y = b.y1; p.vy = 0; p.ground = true; } else { p.y = b.y0 - p.h - 1e-3; p.vy = 0; }
  }
  if (!p.ground && was) { // still on the floor, or stepping down a stair
    let top = -Infinity; for (const b of list) if (b.y1 <= p.y + 1e-3 && b.y1 > top && p.x + M.r > b.x0 && p.x - M.r < b.x1 && p.z + M.r > b.z0 && p.z - M.r < b.z1) top = b.y1;
    if (p.y - top < 0.45) { p.y = top; p.ground = true; }
  }
  if (p.ground && !was) p.ev.push(vy0 < -9 ? 'landhard' : 'land');
}
