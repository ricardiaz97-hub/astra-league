import * as THREE from 'three';
import { boxes, doors, covers, path, clear, floorAt, ray, START } from './room.js';
import { newPlayer, step, M } from './move.js';
import { loadGun, loadClips, loadRobot } from './models.js';

const $ = (s) => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// every number that decides how the shooting feels
const T = { dmg: 26, head: 2.2, rpm: 620, mag: 30, reload: 1.5, spread: 0.02, adsSpread: 0.0015, kick: 0.013, zoom: 1.35, foeHp: 100, foeDmg: 12, foeAim: 0.55, punch: 70, punchReach: 2.6, rayReach: 9, rayStun: 2.4, rayWait: 10, alive: 4 };

// ---------- scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.autoClear = false;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(76, 1, 0.05, 120), gunScene = new THREE.Scene(), gunCam = new THREE.PerspectiveCamera(52, 1, 0.02, 10);
scene.background = new THREE.Color(0xb9bcc2); cam.rotation.order = 'YXZ';
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(14, 34, 18); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.04; Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 90 });
const flash = new THREE.PointLight(0xffc27a, 0, 12, 2), gunFlash = new THREE.PointLight(0xffc27a, 0, 3, 2), gunSun = new THREE.DirectionalLight(0xffffff, 2.2); gunSun.position.set(0.4, 1, 0.6);
scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8b8f96, 1.5), flash); gunScene.add(gunSun, gunFlash, new THREE.HemisphereLight(0xffffff, 0x8b8f96, 1.5));
{ // a one-metre grid, so distances can be read
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#c9ccd1'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const mats = Object.fromEntries(Object.entries({ floor: 0x9a9ea6, wall: 0xc4c7cc, deck: 0xaeb2b9, low: 0xf0a263 }).map(([k, color]) => [k, new THREE.MeshLambertMaterial({ map, color })])); // orange = cover you can shoot over
  for (const b of boxes) { const w = b.x1 - b.x0, h = b.y1 - b.y0, d = b.z1 - b.z0, g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv; for (let i = 0; i < 24; i++) { const f = i >> 2; uv.setXY(i, uv.getX(i) * (f < 2 ? d : w), uv.getY(i) * (f === 2 || f === 3 ? d : h)); } const m = new THREE.Mesh(g, mats[b.k]); m.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2); m.castShadow = b.k !== 'floor' && h < 6; m.receiveShadow = true; scene.add(m); }
}

// ---------- sound: recorded samples only ----------
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('tiroteo.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('tiroteo.' + k, JSON.stringify(v)); } catch { /* private mode: play without saving */ } } };
const opt = store.get('opt', { sens: 1, fov: 76, vol: 0.7 }); let ac = null, master = null;
const SND = {}, NOX = '../snd/nox/', nums = (n, f) => Array.from({ length: n }, (_, i) => NOX + f(String(i + 1).padStart(2, '0')));
const FILE = { step: nums(6, (i) => `Footsteps_DirtyGround_Run/Footsteps_DirtyGround_Run_${i}.wav`), land: nums(3, (i) => `Footsteps_DirtyGround_Land/Footsteps_DirtyGround_Jump_Land_${i}.wav`), jump: nums(3, (i) => `Footsteps_DirtyGround_Land/Footsteps_DirtyGround_Jump_Start_${i}.wav`), pain: nums(4, (i) => `Voice_Male_Hit/Voice_Male_V1_Hit_Mono_${i}.wav`) };
for (const n of ['shot_rifle.ogg', 'blaster_repeater.ogg', 'mag_out.wav', 'mag_in.wav', 'whoosh1.wav', 'whoosh2.wav', 'ping.wav', 'metal_tap.wav', 'metal_clang.wav', 'crunch.wav', 'warn.wav', 'rico.ogg', 'ui_confirm.ogg', 'cloth.wav', 'power.wav', 'air_burst.wav', 'ui_deny.ogg']) FILE[n.split('.')[0]] = ['../snd/' + n];
function startAudio() { if (ac) return ac.resume(); ac = new AudioContext(); master = ac.createGain(); master.gain.value = opt.vol; master.connect(ac.destination); for (const [k, fs] of Object.entries(FILE)) { SND[k] = []; for (const f of fs) fetch(f).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).then((b) => SND[k].push(b)).catch((e) => console.warn('sound failed', f, e)); } }
function play(k, vol = 0.5, rate = 1, at = null) {
  const b = ac && SND[k]?.length && pick(SND[k]); if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(), pan = ac.createStereoPanner(); let v = vol;
  if (at) { const x = at.x - P.x, z = at.z - P.z, l = Math.hypot(x, z) || 1; v /= 1 + l * 0.05; pan.pan.value = clamp((x * Math.cos(yaw) - z * Math.sin(yaw)) / l, -1, 1) * 0.7; }
  s.buffer = b; s.playbackRate.value = rate * rnd(0.96, 1.04); g.gain.value = v; s.connect(g).connect(pan).connect(master); s.start();
}

// ---------- effects: 3D bits, streaks and light ----------
const BITS = 300, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), BITS), bit = Array.from({ length: BITS }, () => ({ t: 0 })), _o = new THREE.Object3D(), _c = new THREE.Color(); let bitN = 0;
bits.frustumCulled = false; scene.add(bits); for (let i = 0; i < BITS; i++) bits.setColorAt(i, _c);
function burst(p, n, { color = 0xffb35c, speed = 6, size = 0.035, life = 0.4, dir = null } = {}) { for (let i = 0; i < n; i++) { const k = bitN++ % BITS, v = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); if (dir) v.add(dir); bit[k] = { p: V(p.x, p.y, p.z), v: v.multiplyScalar(speed * rnd(0.3, 1)), t: life * rnd(0.6, 1), max: life, s: size * rnd(0.6, 1.5) }; bits.setColorAt(k, _c.set(color)); } bits.instanceColor.needsUpdate = true; }
const streaks = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); m.visible = false; scene.add(m); return { m, t: 0 }; }); let streakN = 0;
function streak(a, b, color, w = 0.018, life = 0.06) { const s = streaks[streakN++ % streaks.length], L = a.distanceTo(b); if (L < 0.4) return; s.m.position.copy(a).lerp(b, 0.5); s.m.lookAt(b); s.m.scale.set(w, w, L); s.m.material.color.set(color); s.t = s.max = life; s.m.visible = true; }
function bolt(a, b) { let p = a.clone(); for (let i = 1; i <= 5; i++) { const q = a.clone().lerp(b, i / 5); if (i < 5) q.add(V(rnd(-0.3, 0.3), rnd(-0.3, 0.3), rnd(-0.3, 0.3))); streak(p, q, 0xffd23c, 0.045, 0.22); p = q; } }
function effects(dt) {
  bit.forEach((q, i) => { if (q.t > 0) { q.t -= dt; q.v.y -= 12 * dt; q.p.addScaledVector(q.v, dt); const s = q.s * Math.max(0, q.t / q.max); _o.position.copy(q.p); _o.lookAt(q.p.x + q.v.x, q.p.y + q.v.y, q.p.z + q.v.z); _o.scale.set(s, s, s * 3); } else _o.scale.setScalar(0); _o.updateMatrix(); bits.setMatrixAt(i, _o.matrix); }); bits.instanceMatrix.needsUpdate = true;
  for (const s of streaks) if (s.m.visible) { s.t -= dt; s.m.material.opacity = Math.max(0, s.t / s.max); s.m.visible = s.t > 0; }
  flash.intensity = ease(flash.intensity, 0, 28, dt); gunFlash.intensity = ease(gunFlash.intensity, 0, 28, dt); star.visible = (starT -= dt) > 0;
}

// ---------- player ----------
let P = newPlayer(START.x, 0, START.z), yaw = START.yaw, pitch = 0, hp = 100, hurtAt = -9, now = 0, dead = false, playing = false, ready = false, kills = 0;
let ammo = T.mag, cd = 0, reload = 0, punchT = 0, rayT = 0, ads = 0, bloom = 0, kick = 0, recoil = 0, side = 0, roll = 0, eye = 1.55, dip = 0, stepD = 0, shake = 0, hold = 0, starT = 0, markT = 0, msgT = 0; const lag = { x: 0, y: 0 };
const keys = {}, press = { jump: false, fire: false }, mouse = { l: false, r: false }, vm = new THREE.Group(); let gun = null; gunScene.add(vm);
const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), new THREE.MeshBasicMaterial({ color: 0xffe0a8 })); star.visible = false; vm.add(star);
const look = () => V(0, 0, -1).applyEuler(cam.rotation), muzzle = () => V(0.16 * (1 - ads), -0.13, -0.75).applyEuler(cam.rotation).add(cam.position);
function startReload() { if (reload > 0 || ammo === T.mag) return; reload = T.reload; play('mag_out', 0.5); }
// nearest robot on a ray: the head is a sphere, the body a stack of spheres
function aim(o, d, max) {
  let best = null;
  for (const e of foes) { if (e.dead) continue; const p = e.o.position, test = (y, r, head) => { const c = V(p.x, p.y + y, p.z), t = c.clone().sub(o).dot(d); if (t < 0) return; const m = c.distanceToSquared(o.clone().addScaledVector(d, t)); if (m >= r * r) return; const k = Math.max(0, t - Math.sqrt(r * r - m)); if (k < max && (!best || k < best.t || (head && best.e === e))) best = { e, t: k, head }; }; for (let y = 0.3; y < e.tall * 0.8; y += 0.25) test(y, 0.3, false); test(e.tall * 0.91, 0.17, true); }
  return best;
}
function fire() {
  if (ammo <= 0) return startReload(); ammo--; cd = 60 / T.rpm; kick = 1; recoil += T.kick * (1 - ads * 0.3); side += rnd(-0.5, 0.5) * T.kick; starT = 0.04; star.rotation.z = rnd(0, 6); star.scale.setScalar(rnd(0.8, 1.6));
  const o = cam.position.clone(), a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * (T.adsSpread + (T.spread - T.adsSpread) * (1 - ads) + bloom), d = look().add(V(Math.cos(a) * r, Math.sin(a) * r, 0).applyEuler(cam.rotation)).normalize(), w = ray(o, d, 100), e = aim(o, d, w ? w.t : 100), end = o.clone().addScaledVector(d, e ? e.t : w ? w.t : 100);
  flash.position.copy(muzzle()); flash.intensity = 40; gunFlash.intensity = 5; play('shot_rifle', 0.5); streak(muzzle(), end, 0xffe0a8); bloom = Math.min(0.022, bloom + 0.003);
  if (e) { burst(end, e.head ? 10 : 5, { color: e.head ? 0xffffff : 0xffb35c, speed: 7 }); damage(e.e, T.dmg * (e.head ? T.head : 1), e.head, d); } else if (w) { burst(end, 5, { color: 0xe8e8e8, speed: 4, dir: V(w.n.x, w.n.y, w.n.z) }); if (Math.random() < 0.25) play('rico', 0.2, 1, end); }
}
function inFront(reach, cone) { const f = look(); f.y = 0; f.normalize(); return foes.filter((e) => { const d = V(e.o.position.x - P.x, 0, e.o.position.z - P.z), l = d.length(); return !e.dead && l < reach && Math.abs(e.o.position.y - P.y) < 1.8 && d.normalize().dot(f) > cone && clear(cam.position, chest(e)); }).sort((a, b) => a.o.position.distanceTo(P) - b.o.position.distanceTo(P)); }
function punch() { if (punchT > 0) return; punchT = 0.5; reload = 0; play('whoosh1', 0.5, 1.1); const e = inFront(T.punchReach, 0.6)[0]; if (!e) return; const f = look(); play('crunch', 0.7); shake = 0.2; hold = 0.05; burst(chest(e), 10); damage(e, e.stun > 0 ? 999 : T.punch, false, f); if (!e.dead) { e.push.set(f.x * 6, 0, f.z * 6); e.stun = Math.max(e.stun, 0.9); } }
function shock() { if (rayT > 0) return play('ui_deny', 0.3); rayT = T.rayWait; play('power', 0.6, 1.2); play('air_burst', 0.4); flash.position.copy(cam.position); flash.intensity = 60; const a = muzzle(), hit = inFront(T.rayReach, 0.75).slice(0, 3); for (const e of hit) { bolt(a, chest(e)); e.stun = T.rayStun; e.shots = 0; damage(e, 10, false, look()); } if (!hit.length) bolt(a, a.clone().addScaledVector(look(), 6)); }
function hurt(n, from) {
  if (dead) return; hp -= n; hurtAt = now; shake = Math.max(shake, 0.14); $('#hurt').style.opacity = 0.7; play('pain', 0.3); roll += Math.sign((from.x - P.x) * Math.cos(yaw) - (from.z - P.z) * Math.sin(yaw)) * 0.03;
  if (hp <= 0) { hp = 0; dead = true; say('CAÍSTE', 2); setTimeout(restart, 2000); }
}
function restart() { while (foes.length) remove(foes[0]); for (const s of shots.splice(0)) scene.remove(s.m); P = newPlayer(START.x, 0, START.z); yaw = START.yaw; pitch = 0; hp = 100; ammo = T.mag; reload = rayT = 0; dead = false; round = 0; left = 0; waitT = 1.5; kills = 0; }

// ---------- robots: run to cover, hide, stand up, aim, shoot, move on ----------
const foes = [], shots = [], make = [], chest = (e) => V(e.o.position.x, e.o.position.y + e.tall * 0.68, e.o.position.z);
function spawn() {
  const far = doors.filter(([x, z]) => Math.hypot(x - P.x, z - P.z) > 14 && !clear({ x, y: 1.5, z }, { x: P.x, y: P.y + 1.5, z: P.z })), [x, z] = pick(far.length ? far : doors.slice().sort((a, b) => Math.hypot(b[0] - P.x, b[1] - P.z) - Math.hypot(a[0] - P.x, a[1] - P.z)).slice(0, 2));
  const e = { ...pick(make)(), tall: 1.85, hp: T.foeHp, v: V(), push: V(), way: null, spot: null, state: 'think', t: rnd(0, 0.4), shots: 0, peeks: 0, stun: 0, flash: 0, dead: 0 };
  e.o.position.set(x + rnd(-0.6, 0.6), 0, z); scene.add(e.o); foes.push(e); e.play('Jog_Fwd_Loop');
}
function remove(e) { scene.remove(e.o); e.mixer.uncacheRoot(e.o); e.o.traverse((k) => k.skeleton?.dispose()); e.mats.forEach((m) => m.dispose()); if (e.spot) e.spot.user = null; foes.splice(foes.indexOf(e), 1); }
function damage(e, n, head, dir) {
  if (e.dead) return; e.hp -= n; e.flash = 1; const k = e.hp <= 0; markT = k ? 0.28 : 0.12; $('#hit').className = k ? 'k' : ''; play(head ? 'ping' : 'metal_tap', head ? 0.55 : 0.4, head ? 1.4 : 1.15); e.push.addScaledVector(dir, 1.2);
  if (!k) { if (e.stun <= 0 && (head || Math.random() < 0.35)) { e.play('Hit_Chest', { once: true, fade: 0.05, speed: 1.7 }); e.stun = 0.35; e.shots = 0; if (e.state === 'peek') { e.state = 'hide'; e.t = 0.7; } } return; }
  kills++; e.dead = 0.001; if (e.spot) { e.spot.user = null; e.spot = null; } if (head) hold = 0.045; play('metal_clang', 0.55, 1, e.o.position); burst(chest(e), 18, { speed: 8, size: 0.05 }); e.play('Death01', { once: true, fade: 0.06, speed: 1.4 });
}
const shotGeo = new THREE.BoxGeometry(0.05, 0.05, 0.8), shotMat = new THREE.MeshBasicMaterial({ color: 0xff3b1f });
function shoot(e) { const y = e.o.rotation.y, from = V(e.o.position.x + Math.sin(y) * 0.8, e.o.position.y + 1.42, e.o.position.z + Math.cos(y) * 0.8), d = V(P.x, P.y + P.h * 0.62, P.z).sub(from), off = 0.03 + Math.hypot(P.vx, P.vz) * 0.007; d.normalize().add(V(rnd(-off, off), rnd(-off, off) * 0.6, rnd(-off, off))).normalize(); const m = new THREE.Mesh(shotGeo, shotMat); m.position.copy(from); m.lookAt(from.clone().add(d)); scene.add(m); shots.push({ m, d, t: 2 }); burst(from, 3, { speed: 3 }); play('blaster_repeater', 0.4, 1, from); }
const eyes = () => ({ x: P.x, y: P.y + P.h - 0.15, z: P.z }), sees = (e, y = 1.45) => clear({ x: e.o.position.x, y: e.o.position.y + y, z: e.o.position.z }, eyes());
function choose(e) { // a free spot that hides the robot when crouched but lets it shoot standing
  const me = e.o.position, pl = eyes(); if (e.spot) { e.spot.user = null; e.spot = null; }
  const c = covers.filter((q) => { const d = Math.hypot(q.x - pl.x, q.z - pl.z); return !q.user && d > 6 && d < 26 && !clear({ x: q.x, y: 0.7, z: q.z }, pl) && clear({ x: q.x, y: 1.45, z: q.z }, pl); }).map((q) => ({ q, s: Math.hypot(q.x - me.x, q.z - me.z) + Math.abs(Math.hypot(q.x - pl.x, q.z - pl.z) - 13) * 0.8 + rnd(0, 6) })).sort((a, b) => a.s - b.s)[0];
  if (c) { e.spot = c.q; c.q.user = e; e.way = path(me.x, me.z, c.q.x, c.q.z); } else e.way = path(me.x, me.z, P.x, P.z); // no cover: come looking for you
  e.state = 'run'; e.peeks = 0; e.t = c ? 6 : 1.5; if (!e.way) { e.state = 'think'; e.t = 0.8; }
}
const face = (e, x, z, k, dt) => { const a = Math.atan2(x, z) - e.o.rotation.y; e.o.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, k * dt); };
function foe(e, dt) {
  const p = e.o.position; e.mixer.update(dt); e.flash = Math.max(0, e.flash - dt * 9); for (const m of e.mats) m.emissive.setRGB(e.flash * 0.7, e.flash * 0.7 + (e.stun > 0.5 ? 0.12 : 0), e.flash * 0.7);
  if (e.dead) { e.dead += dt; if (e.dead > 2.5) p.y -= dt * 0.8; if (e.dead > 3.6) remove(e); return; }
  const dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz) || 1; let vx = 0, vz = 0, low = false; e.t -= dt;
  if (e.stun > 0) { e.stun -= dt; if (e.stun > 0.4 && Math.random() < dt * 14) burst(chest(e), 2, { color: 0xffd23c, speed: 3 }); if (e.stun <= 0 && e.state !== 'hide') { e.state = 'think'; e.t = 0.2; } }
  else if (e.state === 'think') { e.play('Pistol_Aim_Neutral'); if (e.t <= 0) choose(e); }
  else if (e.state === 'run') {
    const g = e.way[0]; if (!g) { e.state = e.spot ? 'hide' : 'peek'; e.t = e.spot ? rnd(0.5, 1.3) : T.foeAim; e.shots = 4; }
    else { const x = g.x - p.x, z = g.z - p.z, l = Math.hypot(x, z); if (l < 0.25) e.way.shift(); else { vx = x / l * 4.6; vz = z / l * 4.6; face(e, x, z, 10, dt); e.play('Jog_Fwd_Loop'); } if (e.t <= 0 || (!e.spot && d < 16 && sees(e))) { e.way = []; if (e.spot && Math.hypot(e.spot.x - p.x, e.spot.z - p.z) > 1) { e.spot.user = null; e.spot = null; } } }
  } else if (e.state === 'hide') {
    low = true; face(e, dx, dz, 8, dt); e.play('Crouch_Idle_Loop'); if (d < 5 || sees(e, 0.7)) { e.state = 'peek'; e.t = T.foeAim * 0.8; e.shots = 4; } // found out: fight back
    else if (e.t <= 0) { if (e.peeks > 2 || !sees(e)) choose(e); else { e.state = 'peek'; e.t = T.foeAim + rnd(0, 0.25); e.shots = 3 + (Math.random() * 3 | 0); } }
  } else { // peek: stand, aim for a moment (your chance), then a short volley
    face(e, dx, dz, 9, dt); e.play('Pistol_Aim_Neutral'); if (e.t <= 0) { if (e.shots > 0 && sees(e)) { e.shots--; e.t = 0.13; shoot(e); } else { e.peeks++; const exposed = !e.spot || d < 5 || sees(e, 0.7); if (exposed) { e.state = 'think'; e.t = rnd(0.3, 0.8); } else { e.state = 'hide'; e.t = rnd(0.9, 2); } } }
  }
  e.tall = ease(e.tall, low ? 1.2 : 1.85, 10, dt);
  for (const q of foes) if (q !== e && !q.dead) { const x = p.x - q.o.position.x, z = p.z - q.o.position.z, l = Math.hypot(x, z); if (l < 0.9 && l > 0.01) { vx += x / l * 2; vz += z / l * 2; } }
  e.push.multiplyScalar(Math.exp(-7 * dt)); p.x += (vx + e.push.x) * dt; p.z += (vz + e.push.z) * dt;
  for (const b of boxes) if (b.k !== 'floor' && b.y0 < 1.7 && p.x > b.x0 - 0.32 && p.x < b.x1 + 0.32 && p.z > b.z0 - 0.32 && p.z < b.z1 + 0.32) { const s = [[p.x - b.x0 + 0.32, 'x', -1], [b.x1 + 0.32 - p.x, 'x', 1], [p.z - b.z0 + 0.32, 'z', -1], [b.z1 + 0.32 - p.z, 'z', 1]].sort((a, c) => a[0] - c[0])[0]; p[s[1]] += s[0] * s[2]; }
}
let round = 0, left = 0, waitT = 1.5, spawnT = 0;
function rounds(dt) { const alive = foes.filter((e) => !e.dead).length; if (left > 0) { spawnT -= dt; if (alive < T.alive && spawnT <= 0) { spawn(); left--; spawnT = 0.9; } } else if (!alive && (waitT -= dt) <= 0) { round++; left = 3 + round * 2; waitT = 3; spawnT = 0; say('RONDA ' + round); play('warn', 0.4); } }

// ---------- screen and frame ----------
function say(t, s = 1.6) { const m = $('#msg'); m.textContent = t; m.style.opacity = 1; msgT = s; }
function hud(dt) {
  const set = (s, t) => { const e = $(s); if (e.textContent !== t) e.textContent = t; }, h = $('#hurt').style;
  $('#x').style.setProperty('--g', 5 + ((T.spread * (1 - ads)) + bloom) * 420 + 'px'); $('#x').style.opacity = 1 - ads * 0.8; markT -= dt; $('#hit').style.opacity = markT > 0 ? 1 : 0; h.opacity = Math.max(hp < 35 ? 0.35 : 0, h.opacity - dt * 1.8);
  $('#life b').style.transform = `scaleX(${hp / 100})`; $('#ray b').style.transform = `scaleX(${1 - Math.max(0, rayT) / T.rayWait})`; set('#gun small', 'CARABINA'); set('#gun strong', reload > 0 ? '···' : `${ammo} / ${T.mag}`); set('#info', `RONDA ${round}  //  QUEDAN ${left + foes.filter((e) => !e.dead).length}  //  BAJAS ${kills}`); msgT -= dt; if (msgT < 0) $('#msg').style.opacity = 0;
}
const FIX = 1 / 120; let acc = 0, last = performance.now(), prev = { x: P.x, y: P.y, z: P.z };
function tick(real) {
  hold -= real; const dt = hold > 0 ? real * 0.1 : real; now += dt; acc = Math.min(acc + dt, 0.1); // a kill freezes time for an instant
  while (acc >= FIX) { prev = { x: P.x, y: P.y, z: P.z }; if (!dead) step(P, { f: (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), r: (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), yaw, jump: press.jump, crouch: !!(keys.ShiftLeft || keys.ShiftRight || keys.KeyC) }, boxes, FIX); press.jump = false; acc -= FIX; }
  for (const k of P.ev.splice(0)) { if (k === 'jump') play('jump', 0.4); else if (k === 'slide') play('whoosh2', 0.35, 0.8); else if (k === 'mantle') play('cloth', 0.6); else { play('land', k === 'landhard' ? 0.7 : 0.35); dip = k === 'landhard' ? 0.2 : 0.07; } }
  const v = Math.hypot(P.vx, P.vz); if (P.ground && !P.slide) { stepD += v * dt; if (stepD > 2.3) { stepD = 0; play('step', P.h < 1.3 ? 0.12 : 0.3); } }
  cd -= dt; punchT -= dt; rayT -= dt; bloom = ease(bloom, 0, 7, dt); if (reload > 0 && (reload -= dt) <= 0) { ammo = T.mag; play('mag_in', 0.5); }
  const can = !dead && reload <= 0 && punchT <= 0; ads = ease(ads, mouse.r && can ? 1 : 0, 15, dt); if (can && cd <= 0 && (mouse.l || press.fire)) fire(); press.fire = false; if (now - hurtAt > 4 && !dead) hp = Math.min(100, hp + 30 * dt);
  for (const s of [...shots]) { s.t -= dt; const p = s.m.position, L = 48 * dt, c = V(P.x, P.y + P.h * 0.5, P.z), t = clamp(c.clone().sub(p).dot(s.d), 0, L), q = p.clone().addScaledVector(s.d, t), w = ray(p, s.d, L), me = (!w || t < w.t) && Math.hypot(q.x - c.x, q.z - c.z) < 0.35 && Math.abs(q.y - c.y) < P.h * 0.5; if (me) hurt(T.foeDmg, p); else if (w) burst(p.clone().addScaledVector(s.d, w.t), 4, { color: 0xff7a4a, speed: 3 }); if (me || w || s.t <= 0) { scene.remove(s.m); shots.splice(shots.indexOf(s), 1); } else p.addScaledVector(s.d, L); }
  for (const e of [...foes]) foe(e, dt); if (!dead) rounds(dt); effects(dt);
  recoil = ease(recoil, 0, 8, dt); side = ease(side, 0, 8, dt); kick = ease(kick, 0, 16, dt); dip = ease(dip, 0, 9, dt); shake = ease(shake, 0, 7, dt); eye = ease(eye, dead ? 0.3 : P.h - 0.15, 14, dt); roll = ease(roll, P.slide ? 0.05 : 0, 9, dt);
  const a = acc / FIX, mix = (k) => prev[k] + (P[k] - prev[k]) * a, bob = P.ground && !P.slide ? Math.min(1, v / M.run) * (1 - ads * 0.85) : 0, ph = stepD / 2.3 * Math.PI;
  cam.position.set(mix('x') + rnd(-1, 1) * shake * 0.1, mix('y') + eye - dip + Math.sin(ph) * 0.03 * bob + rnd(-1, 1) * shake * 0.1, mix('z')); cam.rotation.set(clamp(pitch + recoil, -1.55, 1.55), yaw + side, roll);
  const fov = 2 * Math.atan(Math.tan(opt.fov * Math.PI / 360) / (1 + (T.zoom - 1) * ads)) * 180 / Math.PI; if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  const top = gun.userData.top, down = reload > 0 ? Math.min(1, (T.reload - reload) * 5, reload * 5) * 0.6 : 0, sw = punchT > 0 ? Math.sin((1 - punchT / 0.5) * Math.PI) : 0; lag.x = ease(lag.x, 0, 12, dt); lag.y = ease(lag.y, 0, 12, dt);
  vm.position.set(0.18 * (1 - ads) + lag.x * 0.04 + Math.cos(ph) * 0.012 * bob + sw * 0.05, (-top - 0.08) * (1 - ads) - (top + 0.02) * ads + lag.y * 0.04 - down * 0.25 + Math.abs(Math.sin(ph)) * 0.01 * bob, -0.42 + kick * 0.06 * (1 - ads * 0.35) - sw * 0.28); vm.rotation.set(kick * 0.05 * (1 - ads * 0.7) - down * 0.6 + lag.y * 0.2, lag.x * 0.25 + sw * 1.1, (P.slide ? 0.25 * (1 - ads) : 0) - down * 0.5); star.position.copy(gun.userData.muzzle); gunFlash.position.copy(vm.position).add(star.position);
  hud(real);
}
function size() { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25)); renderer.setSize(innerWidth, innerHeight, false); for (const c of [cam, gunCam]) { c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); } }
function frame(t) { requestAnimationFrame(frame); const dt = Math.min(0.05, (t - last) / 1000); last = t; if (!(dt > 0)) return; if (playing) tick(dt); renderer.clear(); renderer.render(scene, cam); if (playing) { renderer.clearDepth(); renderer.render(gunScene, gunCam); } }

// ---------- input and menu ----------
const pause = () => { playing = false; mouse.l = mouse.r = false; for (const k in keys) keys[k] = false; document.body.classList.remove('play'); $('#go').textContent = 'CONTINUAR'; };
addEventListener('resize', size);
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === renderer.domElement) { playing = true; document.body.classList.add('play'); last = performance.now(); } else pause(); });
document.addEventListener('mousemove', (e) => { if (!playing) return; const k = 0.0021 * opt.sens / (1 + (T.zoom - 1) * ads); yaw -= e.movementX * k; pitch = clamp(pitch - e.movementY * k, -1.5, 1.5); lag.x = clamp(lag.x - e.movementX * 0.004, -1, 1); lag.y = clamp(lag.y + e.movementY * 0.004, -1, 1); });
document.addEventListener('mousedown', (e) => { if (!playing) return; if (e.button === 0) { mouse.l = true; press.fire = true; } if (e.button === 2) mouse.r = true; });
document.addEventListener('mouseup', (e) => { if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; });
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('keydown', (e) => { if (!playing) return; if (e.code === 'Space') e.preventDefault(); if (e.repeat) return; keys[e.code] = true; if (dead) return; if (e.code === 'Space') press.jump = true; if (e.code === 'KeyR') startReload(); if (e.code === 'KeyF') punch(); if (e.code === 'KeyQ') shock(); });
document.addEventListener('keyup', (e) => { keys[e.code] = false; });
for (const k of ['sens', 'fov', 'vol']) { const i = $('#' + k); i.value = opt[k]; i.addEventListener('input', () => { opt[k] = +i.value; store.set('opt', opt); if (master) master.gain.value = opt.vol; }); }
$('#go').addEventListener('click', () => { startAudio(); renderer.domElement.requestPointerLock(); });

cam.position.set(8, 5, 25); cam.lookAt(-3, 0.5, 0); size(); requestAnimationFrame(frame);
try {
  [gun] = await Promise.all([loadGun('assault'), loadClips(['Jog_Fwd_Loop', 'Pistol_Aim_Neutral', 'Crouch_Idle_Loop', 'Hit_Chest', 'Death01'])]);
  make.push(...await Promise.all(['robot-gunner-m', 'robot-gunner-f'].map((f) => loadRobot(f, 1.85, gun)))); vm.add(gun);
  for (const mk of make) { const { o } = mk(); scene.add(o); renderer.compile(scene, cam); o.traverse((k) => { if (k.material?.map) renderer.initTexture(k.material.map); k.skeleton?.dispose(); }); scene.remove(o); } // warm up now, not when the first robot walks in
  ready = true; $('#go').disabled = false; $('#go').textContent = 'JUGAR';
} catch (err) { console.error(err); $('#go').textContent = 'NO CARGÓ'; $('#sub').textContent = 'Falló un archivo: ' + err.message; }
