// Keeps hands and forearms out of a hero's own clothes. The moves are posed on a slim mannequin; each hero is measured once (T-pose), and an arm that ends up inside the body is bent out to its surface.
import * as THREE from 'three';

const PARTS = /^(Hips|Spine|Spine1|Spine2|LeftUpLeg|RightUpLeg|LeftLeg|RightLeg)$/, plain = (b) => b.name.replace(/^mixamorig:?/, '');
const v = new THREE.Vector3(), hand = new THREE.Vector3(), fore = new THREE.Vector3(), knuckles = new THREE.Vector3(), push = new THREE.Vector3(), pole = new THREE.Vector3(), was = new THREE.Vector3();

// one upright oval per body bone, in T-pose space: centre, half width, depth toward +z and -z, bottom and top
export function measureBody(root) {
  root.updateWorldMatrix(true, true); const got = new Map();
  root.traverse((o) => {
    if (!o.isSkinnedMesh || o.userData.ol) return;
    const { skinIndex: ix, skinWeight: w, position } = o.geometry.attributes, step = Math.max(1, Math.floor(position.count / 6000));
    for (let i = 0; i < position.count; i += step) {
      let k = 0; for (let j = 1; j < 4; j++) if (w.getComponent(i, j) > w.getComponent(i, k)) k = j;
      const b = o.skeleton.bones[ix.getComponent(i, k)]; if (!b || !PARTS.test(plain(b))) continue;
      o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); let g = got.get(b); if (!g) got.set(b, g = [[], [], []]); g[0].push(v.x); g[1].push(v.y); g[2].push(v.z);
    }
  });
  const out = [];
  for (const [bone, g] of got) {
    if (g[0].length < 12) continue; g.forEach((a) => a.sort((p, q) => p - q)); const at = (a, f) => a[Math.round((a.length - 1) * f)], x0 = at(g[0], 0.05), x1 = at(g[0], 0.95), z = bone.getWorldPosition(v).z;
    out.push({ bone, x: (x0 + x1) / 2, z, hx: (x1 - x0) * 0.46, front: Math.max(0.03, (at(g[2], 0.95) - z) * 0.92), back: Math.max(0.03, (z - at(g[2], 0.05)) * 0.92), y0: at(g[1], 0.03), y1: at(g[1], 0.97), rest: bone.matrixWorld.clone().invert(), m: new THREE.Matrix4(), inv: new THREE.Matrix4() });
  }
  // hanging belts and collars give a few bones a thin, deep shape: the trunk is one width, and never deeper than it is wide
  const trunk = out.filter((p) => !/Leg/.test(p.bone.name)), wide = Math.max(...trunk.map((p) => p.hx)) * 0.9;
  for (const p of trunk) { p.hx = Math.max(p.hx, wide); p.front = Math.min(p.front, p.hx * 1.1); p.back = Math.min(p.back, p.hx * 1.1); }
  return out;
}
// how far a ball at p (world) has to move to leave the oval; false if it is outside already. Past either end the oval shrinks away, so nothing snaps
export function pushOut(part, p, r, out) {
  v.copy(p).applyMatrix4(part.inv); const over = Math.max(0, part.y0 - v.y, v.y - part.y1), f = 1 - over / 0.1; if (f <= 0) return false;
  const dx = v.x - part.x, dz = v.z - part.z, hx = (part.hx + r) * f, hz = ((dz > 0 ? part.front : part.back) + r) * f, q = Math.hypot(dx / hx, dz / hz); if (q >= 1) return false;
  const edge = hx * Math.sqrt(1 - (dz / hz) ** 2), side = edge - Math.abs(dx); // hands at the sides go straight out, hands in front go forward: whichever is nearer, blended
  const out1 = Math.hypot(dx, dz) * (1 / Math.max(q, 1e-3) - 1), k = Math.max(0, Math.min(1, 1.5 - side / Math.max(out1, 1e-3)));
  const rx = q < 1e-3 ? 0 : dx / q, rz = q < 1e-3 ? hz : dz / q; const bx = rx + ((dx < 0 ? -edge : edge) - rx) * k, bz = rz + (dz - rz) * k, on = Math.hypot(bx / hx, bz / hz); v.x = part.x + bx / on; v.z = part.z + bz / on;
  out.copy(v.applyMatrix4(part.m)).sub(p); return true;
}
export function clearHands(S, ik2) {
  for (const p of S.body) { p.m.multiplyMatrices(p.bone.matrixWorld, p.rest); p.inv.copy(p.m).invert(); }
  for (const [a, b, c] of [S.armL3, S.armR3]) {
    hand.setFromMatrixPosition(c.matrixWorld); fore.setFromMatrixPosition(b.matrixWorld); was.copy(hand); const len = fore.distanceTo(hand);
    for (let n = 0; n < 2; n++) for (const p of S.body) {
      knuckles.copy(hand).sub(fore).setLength(len * 0.3).add(hand); if (pushOut(p, knuckles, 0.025, push)) hand.add(push);
      knuckles.copy(hand).lerp(fore, 0.45); if (pushOut(p, knuckles, 0.01, push)) hand.add(push);
    }
    if (hand.distanceToSquared(was) < 4e-6) continue;
    pole.copy(fore).sub(v.setFromMatrixPosition(a.matrixWorld)).addScaledVector(push.copy(hand).sub(was), 0.5); ik2(a, b, c, hand, pole, 1);
  }
}
