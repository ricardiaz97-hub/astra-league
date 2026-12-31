// The user's models: painted light, weapons fitted to the hand, and robots that move with the Universal Animation Library clips.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0);
const gltf = new GLTFLoader();

// two rim lights: warm on the sun side, teal on the other
export function paint(o) {
  const m = new THREE.MeshLambertMaterial(o);
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{
    float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
    outgoingLight += rim * (vec3(1.0, 0.5, 0.18) * smoothstep(-0.1, 0.7, -normal.x) + vec3(0.1, 0.75, 0.68) * smoothstep(-0.1, 0.7, normal.x)) * 0.9;
  }
  #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'rims';
  return m;
}
const repaint = (root) => root.traverse((o) => { if (o.isMesh) { const k = o.material; o.material = paint({ map: k.map, normalMap: o.isSkinnedMesh ? null : k.normalMap }); } });

// ---------- weapons: name -> [length in metres, barrel flipped, grip position]. Same sizes as the old game.
export const FIT = { assault: [0.8, true], rifle_futur: [0.9, true], blaster: [0.95, true], revolver: [0.3, true], launcher: [1.1, true], tefa_sniper_riffke: [1.4, false, 0.24] };
export async function loadGun(k) {
  const { scene } = await gltf.loadAsync(`../models/weapons/${k}.glb`), [len, flip, grip] = FIT[k]; repaint(scene); return fit(scene, len, flip, grip);
}
// long axis = barrel (-Z), thinner end = muzzle, the side the handle sticks out of = down, origin = palm on the handle
function fit(scene, len, flip, gripF) {
  scene.updateMatrixWorld(true); const pts = [];
  scene.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position, st = Math.max(1, (p.count / 4000) | 0); for (let i = 0; i < p.count; i += st) pts.push(V().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); });
  const mean = (a) => a.reduce((s, p) => s.add(p), V()).divideScalar(Math.max(1, a.length));
  const axis = (a, c, v, skip) => { for (let i = 0; i < 60; i++) { const r = V(); for (const p of a) { const q = p.clone().sub(c); r.addScaledVector(q, q.dot(v)); } if (skip) r.addScaledVector(skip, -r.dot(skip)); v = r.normalize(); } return v; };
  const c = mean(pts); let a1 = axis(pts, c, V(0.3, 0.5, 1).normalize()); const a2 = axis(pts, c, V(1, 0.2, 0.1), a1);
  let ts, lo, hi; const span = () => { ts = pts.map((p) => p.clone().sub(c).dot(a1)); lo = Infinity; hi = -Infinity; for (const t of ts) { lo = Math.min(lo, t); hi = Math.max(hi, t); } }; span();
  const L0 = hi - lo, rad = (f) => { let s = 0, n = 0; pts.forEach((p, i) => { if (f(ts[i])) { s += p.clone().sub(c).addScaledVector(a1, -ts[i]).length(); n++; } }); return n ? s / n : 0; };
  const atLo = (rad((t) => t < lo + 0.2 * L0) < rad((t) => t > hi - 0.2 * L0)) !== !!flip;
  const up = a2.clone().multiplyScalar(pts.reduce((s, p) => s + p.clone().sub(c).dot(a2) ** 3, 0) > 0 ? -1 : 1);
  const top = pts.filter((p) => p.clone().sub(c).dot(up) > 0);
  if (top.length > 10) { const b = axis(top, mean(top), a1.clone()); if (b.dot(a1) < 0) b.negate(); a1 = b; up.addScaledVector(a1, -up.dot(a1)).normalize(); span(); }
  const L = Math.max(1e-4, hi - lo), mz = atLo ? lo : hi, rz = atLo ? hi : lo, sg = Math.sign(mz - rz), fwd = a1.clone().multiplyScalar(sg), dn = up.clone().negate();
  const hs = pts.map((p) => p.clone().sub(c).dot(dn)), hMax = Math.max(0, ...hs), rear = (t) => (t - rz) * sg;
  const hand = pts.map((_, i) => i).filter((i) => hs[i] > 0.5 * hMax && rear(ts[i]) < 0.8 * L).sort((i, j) => rear(ts[i]) - rear(ts[j]));
  const cl = gripF != null ? hand.filter((i) => Math.abs(rear(ts[i]) / L - gripF) < 0.08) : hand.slice(0, Math.max(1, Math.ceil(hand.length * 0.4)));
  const tg = gripF != null || !cl.length ? rz + (mz - rz) * (gripF ?? 0.3) : cl.reduce((a, i) => a + ts[i], 0) / cl.length, hg = cl.length ? 0.75 * cl.reduce((a, i) => a + hs[i], 0) / cl.length : 0;
  const grip = c.clone().addScaledVector(a1, tg).addScaledVector(dn, hg), back = fwd.clone().negate(), right = V().crossVectors(up, back).normalize(), u = V().crossVectors(back, right).normalize();
  const q = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, u, back)).invert(), inner = new THREE.Group(), outer = new THREE.Group();
  inner.add(scene); inner.quaternion.copy(q); inner.position.copy(grip.applyQuaternion(q).negate()); outer.add(inner); outer.scale.setScalar(len / L); outer.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(outer, true); outer.userData = { muzzle: V((box.min.x + box.max.x) / 2, box.max.y * 0.6, box.min.z), top: box.max.y, len };
  return outer;
}

// ---------- robots ----------
const MAP = { Hips: 'pelvis', Spine: 'spine_01', Spine1: 'spine_02', Spine2: 'spine_03', Neck: 'neck_01', Head: 'Head' };
for (const [S, s] of [['Left', 'l'], ['Right', 'r']]) {
  Object.assign(MAP, { [S + 'Shoulder']: 'clavicle_' + s, [S + 'Arm']: 'upperarm_' + s, [S + 'ForeArm']: 'lowerarm_' + s, [S + 'Hand']: 'hand_' + s, [S + 'UpLeg']: 'thigh_' + s, [S + 'Leg']: 'calf_' + s, [S + 'Foot']: 'foot_' + s, [S + 'ToeBase']: 'ball_' + s });
  for (const f of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) for (let i = 1; i <= 3; i++) MAP[`${S}Hand${f}${i}`] = `${f.toLowerCase()}_0${i}_${s}`;
}
const mix = (b) => MAP[b.name.replace(/^mixamorig:?/, '')], faces = (foot, toe) => (toe.getWorldPosition(V()).z - foot.getWorldPosition(V()).z > 0 ? 1 : -1);
let LIB = null;
// sample the library once: for every clip, how far each bone turned away from the T-pose
export async function loadClips(names) {
  const [a, b] = await Promise.all(['UAL1_Standard', 'UAL2_Standard'].map((f) => gltf.loadAsync(`../anim/${f}.glb`)));
  const root = a.scene, all = Object.fromEntries([...b.animations, ...a.animations].map((c) => [c.name, c])), used = [...new Set(Object.values(MAP))].map((n) => root.getObjectByName(n)).filter(Boolean);
  const pose = (clip, t) => { const m = new THREE.AnimationMixer(root); m.clipAction(clip).play(); m.setTime(t); root.updateMatrixWorld(true); return m; };
  const tpose = pose(all.A_TPose, 0); const g = (n) => root.getObjectByName(n), ref = new Map(used.map((o) => [o.name, o.getWorldQuaternion(Q()).invert()])), p0 = g('pelvis').getWorldPosition(V()), face = faces(g('foot_l'), g('ball_l'));
  tpose.stopAllAction(); // only now: stopping puts the bones back where they were
  LIB = { face, hip: p0.y, clips: {} };
  for (const n of names) {
    const c = all[n]; if (!c) throw Error('clip ' + n); const N = Math.max(2, Math.ceil(c.duration * 20) + 1), C = (LIB.clips[n] = { dur: c.duration, times: [], turn: [], hip: [] });
    const m = new THREE.AnimationMixer(root), act = m.clipAction(c); act.setLoop(THREE.LoopOnce); act.clampWhenFinished = true; act.play();
    for (let i = 0; i < N; i++) { const t = (c.duration * i) / (N - 1); m.setTime(t); root.updateMatrixWorld(true); C.times.push(t); C.turn.push(new Map(used.map((o) => [o.name, o.getWorldQuaternion(Q()).multiply(ref.get(o.name))]))); C.hip.push(g('pelvis').getWorldPosition(V()).sub(p0)); }
    m.stopAllAction();
  }
}
// one robot model: returns a function that makes ready-to-move copies
export async function loadRobot(file, height, gun) {
  const root = (await gltf.loadAsync(`../chars/${file}.glb`)).scene; repaint(root); root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root); root.scale.multiplyScalar(height / (box.max.y - box.min.y)); root.position.y = -box.min.y * height / (box.max.y - box.min.y); root.updateMatrixWorld(true);
  const bone = (k) => root.getObjectByName('mixamorig' + k) || root.getObjectByName('mixamorig:' + k), bones = []; root.traverse((o) => { if (o.isBone) bones.push(o); });
  const face = faces(bone('LeftFoot'), bone('LeftToeBase')), R = Q().setFromAxisAngle(UP, face === LIB.face ? 0 : Math.PI), Ri = R.clone().invert();
  const rest = new Map(); root.traverse((o) => rest.set(o, o.getWorldQuaternion(Q()))); const hips = bone('Hips'), hip0 = hips.getWorldPosition(V()), clips = {};
  for (const [name, C] of Object.entries(LIB.clips)) {
    const out = new Map(), pos = [];
    C.times.forEach((_, i) => {
      const now = new Map();
      for (const b of bones) { // parents come first in traverse order
        const pw = now.get(b.parent) || rest.get(b.parent), turn = C.turn[i].get(mix(b)), w = turn ? R.clone().multiply(turn).multiply(Ri).multiply(rest.get(b)) : pw.clone().multiply(b.quaternion);
        now.set(b, w); if (turn) { const l = pw.clone().invert().multiply(w); (out.get(b) || out.set(b, []).get(b)).push(l.x, l.y, l.z, l.w); }
      }
      const h = hips.parent.worldToLocal(C.hip[i].clone().applyQuaternion(R).multiplyScalar(hip0.y / LIB.hip).add(hip0)); pos.push(h.x, h.y, h.z);
    });
    clips[name] = new THREE.AnimationClip(name, C.dur, [...out].map(([b, v]) => new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', C.times, v)).concat(new THREE.VectorKeyframeTrack(hips.name + '.position', C.times, pos)));
  }
  if (gun) { // point the gun straight ahead in the aiming pose, then it stays glued to the hand
    const m = new THREE.AnimationMixer(root); m.clipAction(clips.Pistol_Aim_Neutral).play(); m.setTime(0.01); root.updateMatrixWorld(true);
    const hand = bone('RightHand'), h = new THREE.Group(), s = hand.getWorldScale(V()), knuckle = bone('RightHandMiddle1'), want = Q().setFromAxisAngle(UP, face > 0 ? Math.PI : 0);
    h.quaternion.copy(hand.getWorldQuaternion(Q()).invert().multiply(want)); h.scale.set(1 / s.x, 1 / s.y, 1 / s.z); if (knuckle) h.position.copy(knuckle.position).multiplyScalar(0.6);
    h.add(gun.clone()); hand.add(h); m.stopAllAction();
  }
  const wrap = new THREE.Group(); root.rotation.y = face > 0 ? 0 : Math.PI; wrap.add(root); // the wrapper always looks along +Z
  return () => {
    const o = cloneSkinned(wrap), mixer = new THREE.AnimationMixer(o), acts = {}; let cur = null;
    o.traverse((k) => { if (k.isMesh) k.frustumCulled = false; });
    const play = (n, { once = false, fade = 0.15, speed = 1 } = {}) => {
      if (cur === n && !once) return; const a = (acts[n] ||= mixer.clipAction(clips[n])); a.reset(); a.timeScale = speed; a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = once;
      if (cur && cur !== n) acts[cur].fadeOut(fade); a.fadeIn(fade).play(); cur = n;
    };
    return { o, mixer, play };
  };
}
export async function loadDrone(size) {
  const j = await (await fetch('../props/drone.json')).json(), raw = Uint8Array.from(atob(j.data), (c) => c.charCodeAt(0)), root = (await gltf.parseAsync(raw.buffer, '')).scene; repaint(root);
  const box = new THREE.Box3().setFromObject(root), s = box.getSize(V()), k = size / Math.max(s.x, s.y, s.z), w = new THREE.Group(); root.position.copy(box.getCenter(V())).multiplyScalar(-k); root.scale.multiplyScalar(k); w.add(root); return w;
}
export async function loadShip(size) {
  const root = (await gltf.loadAsync('../models/ships/mothership.glb')).scene; repaint(root); root.scale.setScalar(size); root.traverse((o) => { if (o.isMesh) o.material.fog = false; }); return root;
}
