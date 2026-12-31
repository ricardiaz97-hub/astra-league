import * as THREE from 'three';
import { H, N, CELL, HALF, height, boxes, boxesNear, outposts, floorAt, ray, rng } from './world.js';
import { newPlayer, step, M } from './move.js';
import { FIT, loadGun, loadClips, loadRobot, loadDrone, loadShip } from './models.js';

const $ = (s) => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('desierto.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('desierto.' + k, JSON.stringify(v)); } catch { /* private mode: play without saving */ } } };

// ---------- scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.body.prepend(renderer.domElement);
const HAZE = 0xe9a877, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(76, 1, 0.08, 1500), gunScene = new THREE.Scene(), gunCam = new THREE.PerspectiveCamera(52, 1, 0.02, 10);
scene.fog = new THREE.FogExp2(HAZE, 0.0021); cam.rotation.order = 'YXZ';
const SUN = V(-0.62, 0.5, -0.6).normalize(), sun = new THREE.DirectionalLight(0xffd29a, 3.4);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 400 });
scene.add(sun, sun.target, new THREE.HemisphereLight(0x8fd0d6, 0xc07a48, 1.25));
const gunSun = new THREE.DirectionalLight(0xffd29a, 3), flash = new THREE.PointLight(0xffb060, 0, 14, 2), gunFlash = new THREE.PointLight(0xffb060, 0, 3, 2);
scene.add(flash); gunScene.add(gunSun, gunFlash, new THREE.HemisphereLight(0x8fd0d6, 0xc07a48, 1.5));
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN }, haze: { value: new THREE.Color(HAZE) } },
  vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec3 d; uniform vec3 sun, haze;
  void main() { vec3 n = normalize(d); float s = max(dot(n, sun), 0.0), h = max(n.y, 0.0);
    vec3 c = mix(haze, vec3(0.12, 0.36, 0.46), pow(smoothstep(0.0, 0.75, h), 0.7));
    c += vec3(1.0, 0.5, 0.2) * pow(s, 8.0) * 0.35 + vec3(1.0, 0.85, 0.6) * smoothstep(0.9988, 0.9993, s) * 4.0;
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` })); sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);

const tl = new THREE.TextureLoader(), tex = (n, color) => { const t = tl.load(`../textures/astra/${n}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; };
{ // sand, in tiles so only what you look at is drawn
  const mat = new THREE.MeshLambertMaterial({ map: tex('Ground_Packed_Dirt_a', true), normalMap: tex('Ground_Packed_Dirt_n') });
  mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `float fine = dot(texture2D(map, vMapUv).rgb, vec3(0.333)), wide = dot(texture2D(map, vMapUv * 0.11).rgb, vec3(0.333));
    diffuseColor.rgb *= vec3(0.66, 0.40, 0.21) * (0.7 + 0.45 * fine + 0.75 * wide);`); };
  const T = 25, W = N + 1;
  for (let a = 0; a < N; a += T) for (let b = 0; b < N; b += T) {
    const p = [], u = [], nr = [], ix = [];
    for (let j = 0; j <= T; j++) for (let i = 0; i <= T; i++) {
      const gi = a + i, gj = b + j, x = gi * CELL - HALF, z = gj * CELL - HALF, h = (q, r) => H[clamp(r, 0, N) * W + clamp(q, 0, N)];
      p.push(x, h(gi, gj), z); u.push(x / 5, -z / 5); const n = V(h(gi - 1, gj) - h(gi + 1, gj), 2 * CELL, h(gi, gj - 1) - h(gi, gj + 1)).normalize(); nr.push(n.x, n.y, n.z);
      if (i < T && j < T) { const k = j * (T + 1) + i, d = k + T + 1; ix.push(k, d, k + 1, k + 1, d, d + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
  }
}
{ // ruins: one mesh per material, texture size in metres
  const FILES = { concrete: 'Concrete_WarmGray_A', slate: 'Concrete_Slate_A', teal: 'Corrugated_Painted_Teal', rust: 'Corrugated_Rusty', brick: 'Brick_Terracotta', coral: 'Plaster_Coral', mustard: 'Plaster_Mustard', plate: 'Metal_Diamond_Plate', crate: 'Crate_Face' };
  const by = {}, FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const solid = (b, mat) => {
    const g = (by[mat] ||= { p: [], n: [], u: [], i: [] });
    for (const f of FACES) {
      const n = V(...f), t = f[0] ? V(0, 0, -f[0]) : V(f[2] || 1, 0, 0), up = V().crossVectors(n, t), k = g.p.length / 3, c = V((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2), s = V(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0).multiplyScalar(0.5);
      for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const q = n.clone().addScaledVector(t, a).addScaledVector(up, e).multiply(s).add(c); g.p.push(q.x, q.y, q.z); g.n.push(...f);
        mat === 'crate' ? g.u.push((a + 1) / 2, (e + 1) / 2) : g.u.push(q.dot(t) / 3, q.dot(up) / 3);
      }
      g.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  };
  for (const b of boxes) {
    solid(b, b.mat); if (b.y1 - b.y0 < 3) continue;
    const metal = b.mat === 'teal' || b.mat === 'rust', o = 0.12, trim = metal ? 'slate' : 'concrete';
    solid({ x0: b.x0 - o, x1: b.x1 + o, z0: b.z0 - o, z1: b.z1 + o, y0: b.y1 - 0.35, y1: b.y1 + 0.02 }, trim);
    if (metal) for (const e of [0, 0.5, 1]) { const alongX = b.x1 - b.x0 > b.z1 - b.z0, x = alongX ? b.x0 + (b.x1 - b.x0) * e : (b.x0 + b.x1) / 2, z = alongX ? (b.z0 + b.z1) / 2 : b.z0 + (b.z1 - b.z0) * e, w = (alongX ? b.z1 - b.z0 : b.x1 - b.x0) / 2 + 0.1; solid({ x0: x - w, x1: x + w, z0: z - w, z1: z + w, y0: b.y0, y1: b.y1 }, 'slate'); }
  }
  for (const [mat, g] of Object.entries(by)) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); geo.setIndex(g.i);
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex(FILES[mat] + '_a', true), normalMap: tex(FILES[mat] + '_n') })); m.castShadow = m.receiveShadow = true; scene.add(m);
  }
  const R = rng(21), n = 900, rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xa8704a, flatShading: true }), n), o = new THREE.Object3D(); // small stones, only to look at
  for (let i = 0; i < n; i++) { const x = (R() - 0.5) * 900, z = (R() - 0.5) * 900, s = 0.12 + R() * R() * 0.4; o.position.set(x, height(x, z), z); o.rotation.set(R() * 6, R() * 6, 0); o.scale.set(s * (1 + R()), s, s * (1 + R())); o.updateMatrix(); rocks.setMatrixAt(i, o.matrix); }
  rocks.receiveShadow = true; scene.add(rocks);
}

// ---------- sound: recorded samples only ----------
let ac = null, master = null; const SND = {}, list = (n, f) => Array.from({ length: n }, (_, i) => f(String(i + 1).padStart(2, '0')));
const NOX = '../snd/nox/', FILE = { step: list(8, (i) => `${NOX}Footsteps_Sand_Run/Footsteps_Sand_Run_${i}.wav`), metal: list(8, (i) => `${NOX}Footsteps_Metal_Run/Footsteps_MetalV1_Run_${i}.wav`), land: list(4, (i) => `${NOX}Footsteps_Sand_Jump/Footsteps_Sand_Jump_Land_${i}.wav`),
  jump: list(4, (i) => `${NOX}Footsteps_Sand_Jump/Footsteps_Sand_Jump_Start_${i}.wav`), pain: list(4, (i) => `${NOX}Voice_Male_Hit/Voice_Male_V1_Hit_Mono_${i}.wav`), wind: [NOX + 'Nature_Essentials_NOX_SOUND/Ambiance_Wind_Calm_Loop_Stereo.wav'] };
for (const n of ['shot_rifle.ogg', 'shot_heavy.ogg', 'shot_quiet.wav', 'blaster_repeater.ogg', 'boom.ogg', 'pump.ogg', 'mag_out.wav', 'mag_in.wav', 'equip.wav', 'whoosh1.wav', 'whoosh2.wav', 'air_burst.wav', 'ping.wav', 'metal_tap.wav', 'metal_clang.wav', 'crunch.wav', 'sword_light.wav', 'warn.wav', 'thud.wav', 'rico.ogg', 'ui_confirm.ogg', 'cloth.wav', 'power.wav']) FILE[n.split('.')[0]] = ['../snd/' + n];
function startAudio() {
  if (ac) return ac.resume(); ac = new AudioContext(); master = ac.createGain(); master.gain.value = opt.vol; master.connect(ac.destination);
  for (const [k, fs] of Object.entries(FILE)) { SND[k] = []; for (const f of fs) fetch(f).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).then((b) => { SND[k].push(b); if (k === 'wind') { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0.35; s.connect(g).connect(master); s.start(); } }).catch((e) => console.warn('sound failed', f, e)); }
}
function play(k, vol = 0.5, rate = 1, at = null) {
  const b = ac && SND[k]?.length && pick(SND[k]); if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(), pan = ac.createStereoPanner(); let v = vol;
  if (at) { const d = V(at.x - cam.position.x, 0, at.z - cam.position.z), l = d.length() || 1; v /= 1 + l * 0.06; pan.pan.value = clamp((d.x * Math.cos(yaw) - d.z * Math.sin(yaw)) / l, -1, 1) * 0.7; }
  s.buffer = b; s.playbackRate.value = rate * rnd(0.95, 1.05); g.gain.value = v; s.connect(g).connect(pan).connect(master); s.start();
}

// ---------- effects: 3D bits, light streaks and light. No sprites. ----------
const BITS = 500, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), BITS), bit = Array.from({ length: BITS }, () => ({ t: 0 })), _o = new THREE.Object3D(), _c = new THREE.Color(); let bitN = 0;
bits.frustumCulled = false; scene.add(bits); for (let i = 0; i < BITS; i++) bits.setColorAt(i, _c);
function burst(p, n, { color = 0xffc070, speed = 7, size = 0.05, life = 0.45, grav = 12, dir = null, long = 1 } = {}) {
  for (let i = 0; i < n; i++) { const k = bitN++ % BITS, v = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); if (dir) v.addScaledVector(dir, 1.1); bit[k] = { p: V(p.x, p.y, p.z), v: v.multiplyScalar(speed * rnd(0.3, 1)), t: life * rnd(0.6, 1), max: life, s: size * rnd(0.6, 1.5), grav, long }; bits.setColorAt(k, _c.set(color)); }
  bits.instanceColor.needsUpdate = true;
}
const dust = (p, n = 10, speed = 4) => burst(p, n, { color: 0xc98f5e, speed, size: 0.09, life: 0.6, grav: 5, dir: V(0, 1, 0) });
const streaks = Array.from({ length: 40 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.visible = false; scene.add(m); return { m, t: 0 }; }); let streakN = 0;
function streak(a, b, color, w = 0.025, life = 0.08) { const s = streaks[streakN++ % streaks.length], L = a.distanceTo(b); if (L < 0.5) return; s.m.position.copy(a).lerp(b, 0.5); s.m.lookAt(b); s.m.scale.set(w, w, L); s.m.material.color.set(color); s.t = s.max = life; s.m.visible = true; }
function effects(dt) {
  bit.forEach((q, i) => { if (q.t > 0) { q.t -= dt; q.v.y -= q.grav * dt; q.p.addScaledVector(q.v, dt); const s = q.s * Math.max(0, q.t / q.max); _o.position.copy(q.p); _o.lookAt(q.p.x + q.v.x, q.p.y + q.v.y, q.p.z + q.v.z); _o.scale.set(s, s, s * (1 + q.long * 2)); } else _o.scale.setScalar(0); _o.updateMatrix(); bits.setMatrixAt(i, _o.matrix); });
  bits.instanceMatrix.needsUpdate = true;
  for (const s of streaks) if (s.m.visible) { s.t -= dt; s.m.material.opacity = Math.max(0, s.t / s.max); s.m.visible = s.t > 0; }
  flash.intensity = ease(flash.intensity, 0, 26, dt); gunFlash.intensity = ease(gunFlash.intensity, 0, 26, dt); star.visible = (starT -= dt) > 0;
}

// ---------- player and weapons ----------
const opt = store.get('opt', { sens: 1, fov: 76, vol: 0.7 });
const GUNS = [
  { id: 'assault', name: 'CARABINA', dmg: 18, rpm: 760, auto: 1, mag: 32, spread: 0.016, kick: 0.011, zoom: 1.25, snd: ['shot_rifle', 0.45, 1.08] },
  { id: 'rifle_futur', name: 'RIFLE', dmg: 30, rpm: 440, auto: 1, mag: 24, spread: 0.008, kick: 0.015, zoom: 1.6, snd: ['shot_rifle', 0.5, 0.85] },
  { id: 'blaster', name: 'ESCOPETA', dmg: 14, rpm: 80, mag: 7, pellets: 9, spread: 0.05, kick: 0.05, zoom: 1.15, snd: ['shot_heavy', 0.6, 0.95], pump: 1 },
  { id: 'revolver', name: 'REVÓLVER', dmg: 65, rpm: 180, mag: 6, spread: 0.004, kick: 0.045, zoom: 1.4, snd: ['shot_heavy', 0.5, 1.3] },
  { id: 'launcher', name: 'LANZACOHETES', dmg: 150, rpm: 60, mag: 4, spread: 0, kick: 0.05, zoom: 1.2, rocket: 5.5, snd: ['boom', 0.35, 1.5] },
  { id: 'tefa_sniper_riffke', name: 'FRANCOTIRADOR', dmg: 160, rpm: 50, mag: 5, spread: 0.03, kick: 0.07, zoom: 3.2, snd: ['shot_heavy', 0.7, 0.75] }];
for (const g of GUNS) g.ammo = g.mag;
const START = { x: 75, z: 75, yaw: Math.PI / 4 };
let P = newPlayer(START.x, height(START.x, START.z), START.z), yaw = START.yaw, pitch = 0, hp = 100, hurtAt = -9, now = 0, kills = 0, dead = false, playing = false, ready = false;
let gi = 0, cd = 0, reload = 0, swap = 0, melee = 0, ads = 0, bloom = 0, kick = 0, recoil = 0, roll = 0, eye = 1.62, dip = 0, stepD = 0, shake = 0, fovK = 0, lag = { x: 0, y: 0 }, starT = 0, won = false;
const keys = {}, press = { jump: false, fire: false }, mouse = { l: false, r: false }, vm = new THREE.Group(), holder = {}; gunScene.add(vm);
const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); star.visible = false; vm.add(star);
const look = () => V(0, 0, -1).applyEuler(cam.rotation), gun = () => GUNS[gi];
const muzzleWorld = () => { const m = holder[gun().id].userData.muzzle; return V(0.2 * (1 - ads), -0.16, -0.5 + m.z * 0.6).applyEuler(cam.rotation).add(cam.position); };
function choose(i) { i = (i + GUNS.length) % GUNS.length; if (i === gi || !playing) return; gi = i; swap = 0.32; reload = 0; bloom = 0; play('equip', 0.4); showGun(); }
function showGun() { for (const g of GUNS) holder[g.id].visible = g === gun(); }
function startReload() { const g = gun(); if (reload > 0 || g.ammo === g.mag) return; reload = g.rocket || g.zoom > 3 ? 2 : 1.35; play('mag_out', 0.5); }

const rockets = [], shots = [];
function explode(p, r, dmg) {
  burst(p, 50, { speed: 16, size: 0.14, life: 0.7, long: 2 }); dust(p, 30, 9); flash.position.copy(p); flash.color.set(0xffa050); flash.distance = 40; flash.intensity = 900; play('boom', 0.9, 1, p);
  for (const e of [...foes]) { const d = centre(e).distanceTo(p); if (d < r) damage(e, dmg * (1 - 0.6 * d / r)); }
  const me = V(P.x, P.y + 0.9, P.z), d = me.distanceTo(p); if (d < r) { const k = (1 - d / r) * 14, u = me.sub(p).normalize(); P.vx += u.x * k; P.vz += u.z * k; P.vy = Math.max(P.vy, u.y * k + 3); P.ground = false; } shake = Math.max(shake, 0.5 * Math.max(0, 1 - d / 30));
}
// nearest enemy on a ray: head is a sphere, body a capsule
function aim(o, d, max) {
  let best = null;
  for (const e of foes) {
    if (e.dead) continue; const test = (c, r, head) => { const t = c.clone().sub(o).dot(d); if (t < 0 || t > max) return; const m = c.distanceToSquared(o.clone().addScaledVector(d, t)); if (m < r * r) { const k = Math.max(0, t - Math.sqrt(r * r - m)); if (!best || k < best.t || (head && best.e === e)) best = { e, t: k, head }; } };
    if (e.kind === 'drone') test(e.o.position, 0.65, false);
    else { for (let y = 0.35; y < e.h * 0.82; y += 0.3) test(V(e.o.position.x, e.o.position.y + y, e.o.position.z), 0.4, false); test(V(e.o.position.x, e.o.position.y + e.h * 0.91, e.o.position.z), 0.22, true); }
  }
  return best;
}
function fire() {
  const g = gun(); if (g.ammo <= 0) return startReload();
  g.ammo--; cd = 60 / g.rpm; recoil += g.kick * (1 - ads * 0.35); kick = 1; yaw += rnd(-0.3, 0.3) * g.kick; starT = 0.045; star.rotation.z = rnd(0, 6); star.scale.setScalar(rnd(0.8, 1.5));
  const o = cam.position.clone(), f = look(), right = V(1, 0, 0).applyEuler(cam.rotation), up = V(0, 1, 0).applyEuler(cam.rotation), mz = muzzleWorld(), sp = (g.spread + bloom) * (g.pellets ? 1 - ads * 0.3 : 1 - ads * 0.92);
  flash.position.copy(mz); flash.color.set(0xffb060); flash.distance = 14; flash.intensity = 60; gunFlash.intensity = 6; play(...g.snd); if (g.pump) setTimeout(() => play('pump', 0.4), 260);
  if (g.rocket) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.5, 8), new THREE.MeshBasicMaterial({ color: 0xffc27a })); m.position.copy(mz); m.quaternion.setFromUnitVectors(V(0, 1, 0), f); scene.add(m); rockets.push({ m, v: f.multiplyScalar(48), t: 5, g }); return; }
  let hit = 0;
  for (let i = 0; i < (g.pellets || 1); i++) {
    const a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * sp, d = f.clone().addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize(), w = ray(o, d, 400), e = aim(o, d, w ? w.t : 400), end = o.clone().addScaledVector(d, e ? e.t : w ? w.t : 400);
    streak(mz, end, 0xffd9a0, g.zoom > 3 ? 0.06 : 0.025, g.zoom > 3 ? 0.25 : 0.07);
    if (e) { const fall = g.pellets ? clamp(1.25 - e.t / 28, 0.2, 1) : 1; damage(e.e, g.dmg * fall * (e.head ? 1.8 : 1), e.head); burst(end, 4, { color: 0x7fe8dc, speed: 6 }); hit = 1; }
    else if (w) { const sand = w.n.y > 0.5 && Math.abs(end.y - height(end.x, end.z)) < 0.3; sand ? dust(end, 4, 3) : burst(end, 4, { dir: V(w.n.x, w.n.y, w.n.z), speed: 5 }); }
  }
  bloom = Math.min(0.03, bloom + g.spread * 0.25); return hit;
}
function punch() {
  if (melee > 0) return; melee = 0.42; play('sword_light', 0.6); const f = look(); let best = null, bd = 4;
  for (const e of foes) { const d = centre(e).sub(cam.position), l = d.length(); if (!e.dead && l < bd && d.normalize().dot(f) > 0.6) { best = e; bd = l; } }
  if (best) { P.vx += f.x * 5; P.vz += f.z * 5; damage(best, 110); burst(centre(best), 16, { speed: 9 }); play('crunch', 0.6); shake = 0.25; }
}
function hurt(n, from) {
  if (dead || !playing || won) return; hp -= n; hurtAt = now; shake = Math.max(shake, 0.18); $('#hurt').style.opacity = 0.75; play('pain', 0.35); if (from) roll += Math.sign((from.x - P.x) * Math.cos(yaw) - (from.z - P.z) * Math.sin(yaw)) * 0.03;
  if (hp <= 0) { hp = 0; dead = true; say('CAÍSTE', 2.2); setTimeout(respawn, 2200); }
}
function respawn() {
  const o = active; if (active) stopFight(); clearFoes(); let x = START.x, z = START.z; if (o) { x = o.x + 62; z = o.z + 62; }
  P = newPlayer(x, floorAt(x, z, 1e9), z); yaw = Math.PI / 4; pitch = 0; hp = 100; dead = false; for (const g of GUNS) g.ammo = g.mag;
}

// ---------- the swarm ----------
const KIND = { gunner: { hp: 75, sp: 4.8, h: 1.85 }, brawler: { hp: 95, sp: 8, h: 1.95 }, drone: { hp: 40, sp: 11, h: 0.8 } }, make = {}, foes = [];
const shadowGeo = new THREE.CircleGeometry(0.55, 20).rotateX(-Math.PI / 2), shadowMat = new THREE.MeshBasicMaterial({ color: 0x2a1408, transparent: true, opacity: 0.4, depthWrite: false });
const centre = (e) => V(e.o.position.x, e.o.position.y + (e.kind === 'drone' ? 0 : e.h * 0.55), e.o.position.z);
function spawn(kind, x, z) {
  const K = KIND[kind], b = kind === 'drone' ? { o: make.drone.clone(), play() {}, mixer: null } : pick(make[kind])(), blob = new THREE.Mesh(shadowGeo, shadowMat);
  const e = { ...b, kind, h: K.h, hp: K.hp, sp: K.sp * rnd(0.9, 1.12), v: V(0, -42, 0), fall: true, t: rnd(0.5, 1.5), busy: 0, turn: Math.random() < 0.5 ? 1 : -1, a: rnd(0, 6.28), blob, stuck: 0, dead: 0 };
  e.o.position.set(x, floorAt(x, z, 1e9) + rnd(70, 95), z); scene.add(e.o, blob); foes.push(e); e.play(kind === 'drone' ? '' : 'Jump_Loop'); return e;
}
function remove(e) { scene.remove(e.o, e.blob); e.mixer?.uncacheRoot(e.o); e.o.traverse((k) => k.skeleton?.dispose()); foes.splice(foes.indexOf(e), 1); }
function clearFoes() { while (foes.length) remove(foes[0]); for (const s of shots.splice(0)) scene.remove(s.m); }
let markT = 0;
function damage(e, n, head) {
  if (e.dead) return; e.hp -= n; const k = e.hp <= 0, el = $('#hit'); markT = k ? 0.25 : 0.12; el.className = k ? 'k' : ''; play(head ? 'ping' : 'metal_tap', head ? 0.5 : 0.35, head ? 1.4 : 1.2);
  if (!k) { if (e.kind !== 'drone' && !e.fall && e.busy <= 0 && Math.random() < 0.3) { e.play('Hit_Chest', { once: true, fade: 0.06, speed: 1.6 }); e.busy = 0.28; e.hitting = false; } return; }
  kills++; e.dead = 0.001; play('metal_clang', 0.5, 1, e.o.position); burst(centre(e), 22, { speed: 10, size: 0.08 }); burst(centre(e), 14, { color: 0x3a2a22, speed: 6, size: 0.14, life: 0.9 });
  if (e.kind === 'drone') { explode(centre(e), 0.1, 0); e.dead = 9; } else e.play('Death01', { once: true, fade: 0.08, speed: 1.3 });
}
const shotGeo = new THREE.BoxGeometry(0.07, 0.07, 0.9), shotMat = new THREE.MeshBasicMaterial({ color: 0xff5a3c, fog: false });
function shoot(e, from) {
  const d = V(P.x, P.y + P.h * 0.65, P.z).sub(from), t = d.length() / 40; d.x += P.vx * t * 0.55 + rnd(-0.7, 0.7); d.z += P.vz * t * 0.55 + rnd(-0.7, 0.7); d.y += rnd(-0.4, 0.4); // a fast player is hard to hit
  const m = new THREE.Mesh(shotGeo, shotMat); m.position.copy(from); m.lookAt(from.clone().add(d)); scene.add(m); shots.push({ m, v: d.normalize().multiplyScalar(40), t: 3 }); play('blaster_repeater', 0.35, 1, from);
}
const sees = (e) => { const a = centre(e), d = V(P.x, P.y + 1.2, P.z).sub(a), l = d.length(); return l < 90 && !ray(a, d.divideScalar(l), l - 0.3, boxesNear((a.x + P.x) / 2, (a.z + P.z) / 2, l / 2 + 2)); };
// walk toward an angle, turning around corners of ruins
function steer(e, wx, wz, speed, near, dt) {
  const p = e.o.position, o = { x: p.x, y: p.y + 0.8, z: p.z }; let bx = wx, bz = wz;
  for (const a of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) { const k = a * e.turn, x = wx * Math.cos(k) - wz * Math.sin(k), z = wx * Math.sin(k) + wz * Math.cos(k); if (!ray(o, { x, y: 0, z }, 2.6, near)?.n || ray(o, { x, y: 0, z }, 2.6, near).n.y > 0.5) { bx = x; bz = z; break; } }
  for (const q of foes) if (q !== e && !q.dead && q.kind !== 'drone') { const x = p.x - q.o.position.x, z = p.z - q.o.position.z, d = Math.hypot(x, z); if (d < 1.4 && d > 0.01) { bx += x / d * 0.7; bz += z / d * 0.7; } }
  e.v.x = ease(e.v.x, bx * speed, 7, dt); e.v.z = ease(e.v.z, bz * speed, 7, dt);
}
const face = (e, x, z, dt) => { const a = Math.atan2(x, z) - e.o.rotation.y; e.o.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, 9 * dt); };
function leap(e, x, y, z) { const p = e.o.position, d = Math.hypot(x - p.x, z - p.z), t = clamp(d / 15, 0.55, 1.3); e.v.set((x - p.x) / t, (y - p.y) / t + 9.5 * t, (z - p.z) / t); e.air = true; e.play('Jump_Loop'); play('whoosh2', 0.4, 0.8, p); }
function foe(e, dt) {
  const p = e.o.position; e.mixer?.update(dt);
  if (e.dead) { e.dead += dt; if (e.kind !== 'drone' && p.y > floorAt(p.x, p.z, p.y + 0.6)) p.y = Math.max(floorAt(p.x, p.z, p.y + 0.6), p.y - 14 * dt); if (e.dead > 2.6) p.y -= dt; if (e.dead > 3.4) remove(e); return; }
  const near = boxesNear(p.x, p.z, 5), dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d; e.t -= dt; e.busy -= dt;
  const floor = floorAt(p.x, p.z, p.y + 0.6 + (e.fall ? 2 : 0), near); e.blob.position.set(p.x, floor + 0.04, p.z); e.blob.visible = p.y - floor < 25;
  if (e.fall) { p.y -= 42 * dt; const stop = floor + (e.kind === 'drone' ? 7 : 0); if (p.y <= stop) { p.y = stop; e.fall = false; e.v.set(0, 0, 0); dust({ x: p.x, y: floor + 0.1, z: p.z }, 14, 7); play('thud', 0.7, 0.9, p); if (e.kind !== 'drone') { e.play('Jump_Land', { once: true, fade: 0.05 }); e.busy = 0.5; } } return; }
  if (e.kind === 'drone') {
    e.a += e.turn * dt * 0.7; const tx = P.x + Math.cos(e.a) * 13, tz = P.z + Math.sin(e.a) * 13, ty = Math.max(height(p.x, p.z) + 4, floorAt(p.x, p.z, 1e9, near) + 2, P.y + 4 + Math.sin(now * 2 + e.a) * 1.2), w = V(tx - p.x, ty - p.y, tz - p.z), l = w.length(); w.multiplyScalar(Math.min(e.sp, l * 2) / (l || 1)); e.v.lerp(w, 1 - Math.exp(-2.5 * dt)); p.addScaledVector(e.v, dt); face(e, dx, dz, dt); e.o.rotation.z = clamp(-e.v.x * 0.02, -0.3, 0.3);
    if (e.t <= 0) { e.t = rnd(1.4, 2.4); if (d < 45 && sees(e)) shoot(e, p.clone()); } return;
  }
  if (e.air) { // leaping onto the player's roof
    e.v.y -= 19 * dt; p.addScaledVector(e.v, dt); const f = floorAt(p.x, p.z, p.y + 0.8, near); if (e.v.y < 0 && p.y <= f) { p.y = f; e.air = false; e.v.y = 0; e.play('Jump_Land', { once: true, fade: 0.05, speed: 1.6 }); e.busy = 0.22; dust(p, 8); play('thud', 0.5, 1, p); } return;
  }
  const up = P.y - p.y; let spd = Math.hypot(e.v.x, e.v.z);
  if (e.busy > 0) { e.v.x = ease(e.v.x, 0, 9, dt); e.v.z = ease(e.v.z, 0, 9, dt); face(e, dx, dz, dt); if (e.hitting && e.busy < 0.32) { e.hitting = false; if (d < 2.5 && Math.abs(up) < 1.8) { hurt(16, p); play('thud', 0.7); } } }
  else if (e.kind === 'brawler') {
    if (d < 2 && Math.abs(up) < 1.6) { e.play('Melee_Hook', { once: true, fade: 0.08, speed: 1.4 }); e.busy = 0.65; e.hitting = true; play('whoosh1', 0.5, 0.8, p); }
    else if (e.t <= 0 && d < 24 && (d > 7 || up > 1.5) && (up > 1.5 || p.y > height(p.x, p.z) + 1.5 || e.stuck > 0.6 || Math.random() < 0.4)) { e.t = rnd(2, 4); const f = floorAt(P.x, P.z, P.y + 0.5); leap(e, P.x - nx * 1.2, Math.max(f, height(P.x - nx * 1.2, P.z - nz * 1.2)), P.z - nz * 1.2); }
    else { steer(e, nx, nz, e.sp, near, dt); face(e, e.v.x, e.v.z, dt); e.play('Sprint_Loop'); }
  } else {
    if (e.volley > 0) { steer(e, 0, 0, 0, near, dt); face(e, dx, dz, dt); e.play('Pistol_Aim_Neutral'); if (e.t <= 0) { e.t = 0.16; e.volley--; shoot(e, V(p.x + nx * 0.7, p.y + 1.35, p.z + nz * 0.7)); if (!e.volley) e.t = rnd(1.2, 2.4); } }
    else if (e.t <= 0 && d < 60 && sees(e)) { e.volley = 3; e.t = 0.45; } // half a second of aiming before the shots
    else { const k = d > 24 ? 1 : d < 10 ? -1 : 0.1, s = e.turn * (d > 30 ? 0.2 : 0.9), x = nx * k - nz * s, z = nz * k + nx * s, l = Math.hypot(x, z) || 1; steer(e, x / l, z / l, e.sp, near, dt); face(e, e.v.x, e.v.z, dt); e.play('Jog_Fwd_Loop'); }
  }
  const x0 = p.x, z0 = p.z; p.x += e.v.x * dt; p.z += e.v.z * dt;
  for (const b of near) if (b.y1 > p.y + 0.6 && b.y0 < p.y + e.h && p.x > b.x0 - 0.4 && p.x < b.x1 + 0.4 && p.z > b.z0 - 0.4 && p.z < b.z1 + 0.4) { const s = [[p.x - b.x0 + 0.4, 'x', -1], [b.x1 + 0.4 - p.x, 'x', 1], [p.z - b.z0 + 0.4, 'z', -1], [b.z1 + 0.4 - p.z, 'z', 1]].sort((a, c) => a[0] - c[0])[0]; p[s[1]] += s[0] * s[2]; }
  spd = Math.hypot(e.v.x, e.v.z); if (spd > 1 && Math.hypot(p.x - x0, p.z - z0) < spd * dt * 0.3) { e.stuck += dt; if (e.stuck > 0.5 && Math.random() < 0.05) e.turn *= -1; } else e.stuck = Math.max(0, e.stuck - dt);
  const f = floorAt(p.x, p.z, p.y + 0.6, near); p.y = p.y > f + 0.4 ? Math.max(f, p.y - 12 * dt) : ease(p.y, f, 20, dt);
}

// ---------- outposts ----------
const clean = new Set(store.get('clean', [])); let active = null, wave = 0, queue = [], dropT = 0, roamT = 40;
const waveOf = (n, o) => { const k = clean.size, g = 3 + n + (k >> 1), b = 2 + n * 2 + (k >> 1), d = n + (k > 2 ? 2 : 0), q = [...Array(g).fill('gunner'), ...Array(b).fill('brawler'), ...Array(d).fill('drone')]; return q.sort(() => Math.random() - 0.5); };
function dropPoint(cx, cz, r0, r1) { for (let i = 0; i < 20; i++) { const a = rnd(0, 6.283), r = rnd(r0, r1), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) < HALF - 40 && !boxesNear(x, z, 1).length) return [x, z]; } return [cx, cz + r1]; }
function stopFight() { active = null; queue = []; wave = 0; }
function fights(dt) {
  if (won) return; const o = outposts.find((q) => Math.hypot(P.x - q.x, P.z - q.z) < 58);
  if (!active && o && !clean.has(o.id)) { active = o; wave = 0; queue = waveOf(0, o); dropT = 0.8; say(o.name); play('warn', 0.5); }
  if (active) {
    if (Math.hypot(P.x - active.x, P.z - active.z) > 150) { say('PUESTO ABANDONADO', 1.6); stopFight(); clearFoes(); return; }
    dropT -= dt; const alive = foes.filter((e) => !e.dead).length;
    if (queue.length && dropT <= 0 && alive < 11) { dropT = 0.35; spawn(queue.pop(), ...dropPoint(active.x, active.z, 8, 36)); }
    else if (!queue.length && !alive) {
      if (++wave < 3) { queue = waveOf(wave, active); dropT = 3; say('OLEADA ' + (wave + 1)); play('power', 0.4); }
      else { clean.add(active.id); store.set('clean', [...clean]); play('ui_confirm', 0.7); say(clean.size === outposts.length ? 'DESIERTO LIBRE' : 'PUESTO LIMPIO', 3); won = clean.size === outposts.length; hp = 100; stopFight(); }
    }
  } else { // out on the dunes a pack may find you
    roamT -= dt; for (const e of [...foes]) if (Math.hypot(e.o.position.x - P.x, e.o.position.z - P.z) > 130) remove(e);
    if (roamT <= 0 && !foes.length && !won) { roamT = rnd(45, 75); const s = Math.hypot(P.vx, P.vz) || 1, cx = P.x + (P.vx / s) * 38, cz = P.z + (P.vz / s) * 38; say('EMBOSCADA', 1.4); play('warn', 0.5); for (const k of ['brawler', 'brawler', 'brawler', 'gunner', 'drone']) spawn(k, ...dropPoint(cx, cz, 3, 14)); }
  }
}

// ---------- screen ----------
let msgT = 0; function say(t, s = 2) { const m = $('#msg'); m.textContent = t; m.style.opacity = 1; msgT = s; }
function hud(dt) {
  const g = gun(), v = Math.hypot(P.vx, P.vz), set = (s, t) => { const e = $(s); if (e.textContent !== t) e.textContent = t; };
  $('#x').style.setProperty('--g', 5 + (g.spread + bloom) * 420 * (1 - ads) + 'px'); $('#x').style.opacity = 1 - ads * (g.zoom > 3 ? 0 : 0.6);
  markT -= dt; $('#hit').style.opacity = markT > 0 ? 1 : 0; $('#hurt').style.opacity = hp < 35 ? Math.max(0.35, $('#hurt').style.opacity - dt) : Math.max(0, $('#hurt').style.opacity - dt * 1.8);
  $('#life b').style.transform = `scaleX(${hp / 100})`; set('#gun small', g.name); set('#gun strong', reload > 0 ? '···' : `${g.ammo} / ${g.mag}`); set('#speed', `${Math.round(v * 3.6)} KM/H`);
  set('#info', active ? `${active.name}  //  OLEADA ${wave + 1} DE 3  //  QUEDAN ${queue.length + foes.filter((e) => !e.dead).length}` : `PUESTOS ${clean.size} DE ${outposts.length}  //  BAJAS ${kills}`);
  msgT -= dt; if (msgT < 0) $('#msg').style.opacity = 0;
  const o = !active && outposts.filter((q) => !clean.has(q.id)).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0], el = $('#goal'); el.style.display = o ? '' : 'none';
  if (o) { const q = V(o.x, o.y + 16, o.z).project(cam), back = q.z > 1, w = innerWidth, h = innerHeight, x = back ? (q.x > 0 ? 90 : w - 90) : clamp((q.x + 1) / 2 * w, 90, w - 90), y = back ? h / 2 : clamp((1 - q.y) / 2 * h, 90, h - 140); set('#goal', `${o.name}  ${Math.round(Math.hypot(o.x - P.x, o.z - P.z))} M`); el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; }
}

// ---------- frame ----------
const FIX = 1 / 120; let acc = 0, last = performance.now(), prev = { x: P.x, y: P.y, z: P.z }, slow = 0, res = Math.min(devicePixelRatio, 1.25), shadowAt = V(1e9);
function sounds() {
  for (const k of P.ev.splice(0)) {
    if (k === 'jump') play('jump', 0.5); else if (k === 'double') { play('air_burst', 0.35, 1.3); dust(P, 10, 5); } else if (k === 'walljump') { play('whoosh1', 0.5, 1.1); play('metal', 0.5); } else if (k === 'wall') play('metal', 0.5);
    else if (k === 'slide') { play('cloth', 0.5); play('whoosh2', 0.35, 0.8); } else if (k === 'mantle') play('cloth', 0.6); else { play('land', k === 'landhard' ? 0.8 : 0.4); dip = k === 'landhard' ? 0.22 : 0.08; if (k === 'landhard') dust(P, 12); }
  }
}
function tick(dt) {
  now += dt; const list = boxesNear(P.x, P.z, 12); acc = Math.min(acc + dt, 0.1);
  while (acc >= FIX) { prev = { x: P.x, y: P.y, z: P.z }; if (!dead) step(P, { f: (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), r: (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), yaw, jump: press.jump, crouch: !!(keys.ShiftLeft || keys.ShiftRight || keys.KeyC) }, list, FIX); press.jump = false; acc -= FIX; }
  sounds(); const g = gun(), v = Math.hypot(P.vx, P.vz), a = acc / FIX;
  if ((P.ground && !P.slide) || P.wall) { stepD += v * dt; if (stepD > 2.7) { stepD = 0; play(P.sand && !P.wall ? 'step' : 'metal', 0.3); } } if (P.ground && P.slide && P.sand && Math.random() < dt * 40) dust(P, 2, 3);
  // weapon state
  cd -= dt; swap -= dt; melee -= dt; bloom = ease(bloom, 0, 7, dt); if (reload > 0 && (reload -= dt) <= 0) { g.ammo = g.mag; play('mag_in', 0.5); }
  const can = !dead && reload <= 0 && swap <= 0 && melee <= 0; ads = ease(ads, mouse.r && can ? 1 : 0, 14, dt);
  if (can && cd <= 0 && (press.fire || (mouse.l && (g.auto || g.ammo <= 0)))) fire(); press.fire = false;
  if (now - hurtAt > 4 && !dead) hp = Math.min(100, hp + 28 * dt);
  for (const r of [...rockets]) { r.t -= dt; const d = r.v.clone().normalize(), L = r.v.length() * dt, w = ray(r.m.position, d, L), e = aim(r.m.position, d, L); burst(r.m.position, 1, { speed: 1, size: 0.09, grav: 0 }); if (w || e || r.t <= 0) { explode(r.m.position.clone().addScaledVector(d, (e || w)?.t ?? 0).addScaledVector(d, -0.2), r.g.rocket, r.g.dmg); scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); rockets.splice(rockets.indexOf(r), 1); } else r.m.position.addScaledVector(d, L); }
  for (const s of [...shots]) { // enemy shots, checked along the whole step so they can't skip past you
    s.t -= dt; const d = s.v.clone().normalize(), L = s.v.length() * dt, p = s.m.position, c = V(P.x, P.y + P.h * 0.55, P.z), t = clamp(c.clone().sub(p).dot(d), 0, L), hit = p.clone().addScaledVector(d, t); hit.y = c.y + Math.max(0, Math.abs(hit.y - c.y) - P.h * 0.4);
    const me = hit.distanceTo(c) < 0.45; if (me) hurt(9, p); if (me || s.t <= 0 || ray(p, d, L, boxesNear(p.x, p.z, 3))) { scene.remove(s.m); shots.splice(shots.indexOf(s), 1); } else p.addScaledVector(d, L); }
  for (const e of [...foes]) foe(e, dt); fights(dt); effects(dt);
  // camera
  recoil = ease(recoil, 0, 9, dt); kick = ease(kick, 0, 14, dt); dip = ease(dip, 0, 9, dt); shake = ease(shake, 0, 6, dt); eye = ease(eye, dead ? 0.3 : P.h - 0.18, 14, dt);
  roll = ease(roll, P.wall ? P.wall.side * 0.2 : P.slide ? 0.05 : -((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)) * 0.012, 9, dt);
  const mix = (k) => prev[k] + (P[k] - prev[k]) * a, bobA = P.ground && !P.slide ? Math.min(1, v / M.run) * (1 - ads * 0.8) : 0, ph = stepD / 2.7 * Math.PI;
  cam.position.set(mix('x') + rnd(-1, 1) * shake * 0.12, mix('y') + eye - dip + Math.sin(ph) * 0.035 * bobA + rnd(-1, 1) * shake * 0.12, mix('z')); cam.rotation.set(clamp(pitch + recoil, -1.55, 1.55), yaw, roll);
  fovK = ease(fovK, clamp((v - M.run) * 0.9, 0, 12), 6, dt); const zoom = 1 + (g.zoom - 1) * ads, fov = 2 * Math.atan(Math.tan((opt.fov + fovK) * Math.PI / 360) / zoom) * 180 / Math.PI; if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  sky.position.copy(cam.position);
  // weapon in hand
  const h = holder[g.id], top = h.userData.top; lag.x = ease(lag.x, 0, 12, dt); lag.y = ease(lag.y, 0, 12, dt);
  const down = Math.max(clamp(swap / 0.32, 0, 1), reload > 0 ? Math.min(1, reload * 5, 1) * 0.55 : 0), sw = melee > 0 ? Math.sin((1 - melee / 0.42) * Math.PI) : 0, long = Math.max(0, h.userData.len - 0.6) * 0.18;
  vm.position.set(0.21 * (1 - ads) + lag.x * 0.05 + Math.cos(ph) * 0.012 * bobA - sw * 0.12, (-top - 0.07 - long * 0.3) * (1 - ads) + (-top - 0.022) * ads + lag.y * 0.05 - down * 0.28 + Math.abs(Math.sin(ph)) * 0.01 * bobA - clamp(P.vy * 0.003, -0.03, 0.03), -0.42 - long + kick * 0.07 * (1 - ads * 0.4) - sw * 0.25);
  vm.rotation.set(kick * 0.09 * (1 - ads * 0.7) - down * 0.7 + lag.y * 0.25, lag.x * 0.3 + sw * 0.9, (P.wall ? P.wall.side * -0.12 : 0) + (P.slide ? 0.35 * (1 - ads) : 0) + sw * 0.5 + (reload > 0 ? -0.35 * down : 0));
  star.position.copy(h.userData.muzzle); gunFlash.position.copy(vm.position).add(star.position); gunSun.position.copy(SUN).applyQuaternion(cam.quaternion.clone().invert());
  hud(dt);
}
function draw() {
  if (V(P.x, P.y, P.z).distanceTo(shadowAt) > 12) { shadowAt.set(P.x, P.y, P.z); sun.target.position.copy(shadowAt); sun.position.copy(shadowAt).addScaledVector(SUN, 200); sun.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; }
  renderer.clear(); renderer.render(scene, cam); if (ready) { renderer.clearDepth(); renderer.render(gunScene, gunCam); }
}
function size() { renderer.setPixelRatio(res); renderer.setSize(innerWidth, innerHeight, false); for (const c of [cam, gunCam]) { c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); } }
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (t - last) / 1000); last = t; if (!(dt > 0)) return;
  if (playing) { tick(dt); slow = dt > 1 / 42 ? slow + dt : Math.max(0, slow - dt); if (slow > 2.5 && res > 0.65) { res = Math.max(0.65, res - 0.15); slow = 0; size(); } }
  draw();
}

// ---------- input and menu ----------
const pause = () => { playing = false; mouse.l = mouse.r = false; for (const k in keys) keys[k] = false; document.body.classList.remove('play'); $('#go').textContent = 'CONTINUAR'; };
addEventListener('resize', size);
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === renderer.domElement) { playing = true; document.body.classList.add('play'); last = performance.now(); } else pause(); });
document.addEventListener('mousemove', (e) => { if (!playing) return; const k = 0.0021 * opt.sens / (1 + (gun().zoom - 1) * ads); yaw -= e.movementX * k; pitch = clamp(pitch - e.movementY * k, -1.5, 1.5); lag.x = clamp(lag.x - e.movementX * 0.004, -1, 1); lag.y = clamp(lag.y + e.movementY * 0.004, -1, 1); });
document.addEventListener('mousedown', (e) => { if (!playing) return; if (e.button === 0) { mouse.l = true; press.fire = true; } if (e.button === 2) mouse.r = true; });
document.addEventListener('mouseup', (e) => { if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; });
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('wheel', (e) => choose(gi + Math.sign(e.deltaY)), { passive: true });
document.addEventListener('keydown', (e) => { if (!playing) return; if (e.code === 'Space') e.preventDefault(); if (e.repeat) return; keys[e.code] = true; if (e.code === 'Space') press.jump = true; if (e.code === 'KeyR') startReload(); if (e.code === 'KeyF' && !dead) punch(); if (/^Digit[1-6]$/.test(e.code)) choose(e.code[5] - 1); });
document.addEventListener('keyup', (e) => { keys[e.code] = false; });
for (const k of ['sens', 'fov', 'vol']) { const i = $('#' + k); i.value = opt[k]; i.addEventListener('input', () => { opt[k] = +i.value; store.set('opt', opt); if (master) master.gain.value = opt.vol; }); }
$('#go').addEventListener('click', () => { startAudio(); renderer.domElement.requestPointerLock(); });
$('#reset').addEventListener('click', () => { clean.clear(); store.set('clean', []); won = false; kills = 0; stopFight(); clearFoes(); respawn(); $('#sub').textContent = 'Partida nueva lista.'; });

THREE.DefaultLoadingManager.onProgress = (_, n, m) => { if (!ready) $('#go').textContent = `CARGANDO ${n} / ${m}`; };
size(); requestAnimationFrame(frame);
try {
  const [guns] = await Promise.all([Promise.all(Object.keys(FIT).map(async (k) => [k, await loadGun(k)])), loadClips(['Jog_Fwd_Loop', 'Sprint_Loop', 'Pistol_Aim_Neutral', 'Jump_Loop', 'Jump_Land', 'Melee_Hook', 'Hit_Chest', 'Death01'])]);
  for (const [k, g] of guns) { holder[k] = g; vm.add(g); }
  const [gm, gf, bm, bf, drone, ship] = await Promise.all([loadRobot('robot-gunner-m', 1.85, holder.rifle_futur), loadRobot('robot-gunner-f', 1.85, holder.rifle_futur), loadRobot('robot-brawler-m', 1.95), loadRobot('robot-brawler-f', 1.95), loadDrone(1.3), loadShip(110)]);
  make.gunner = [gm, gf]; make.brawler = [bm, bf]; make.drone = drone; ship.position.set(-40, 120, -120); ship.rotation.y = 0.6; scene.add(ship);
  // warm up: shaders and textures go to the GPU now, not when the first robot lands
  for (const mk of [...make.gunner, ...make.brawler, () => ({ o: drone.clone() })]) { const { o } = mk(); scene.add(o); renderer.compile(scene, cam); o.traverse((k) => { if (k.material?.map) renderer.initTexture(k.material.map); k.skeleton?.dispose(); }); scene.remove(o); }
  gunScene.traverse((k) => { for (const t of [k.material?.map, k.material?.normalMap]) if (t) renderer.initTexture(t); }); renderer.compile(gunScene, gunCam);
  showGun(); ready = true; won = clean.size === outposts.length; $('#go').disabled = false; $('#go').textContent = clean.size ? 'CONTINUAR' : 'JUGAR';
} catch (err) { console.error(err); $('#go').textContent = 'NO CARGÓ'; $('#sub').textContent = 'Falló un archivo: ' + err.message; }
