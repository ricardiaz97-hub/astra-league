// The pose-sheet moves and the hand clearance, without a GPU: node tools/moves-check.mjs (fetches three r160 once, into the temp folder)
import assert from 'node:assert'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { existsSync, writeFileSync, readFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
const T = join(tmpdir(), 'three-0.160.0.module.mjs'); if (!existsSync(T)) writeFileSync(T, await (await fetch('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js')).text());
const at = pathToFileURL(T).href, read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const load = (f) => { const c = join(tmpdir(), 'check-' + f.replace('.js', '.mjs')); writeFileSync(c, read(f).replace("from 'three'", `from '${at}'`)); return import(pathToFileURL(c).href); };
const THREE = await import(at), { MOVESHEET } = await load('moves.js'), { pushOut } = await load('hands.js'), game = read('index.html');
for (const [name, keys] of Object.entries(MOVESHEET)) {
  assert(keys[0].t === 0, name + ' starts at 0'); keys.forEach((k, i) => {
    assert(!i || k.t > keys[i - 1].t, name + ': times go up');
    for (const l of ['la', 'ra', 'll', 'rl']) assert(k[l]?.length === 6 && k[l].every(Number.isFinite), `${name} key ${i}: ${l}`);
    if (i) for (const a of ['p', 'y', 's']) assert(Math.abs((k[a] || 0) - (keys[i - 1][a] || 0)) < 180, `${name} key ${i}: ${a} turns too far for one step`);
  });
  if (name.endsWith('_Loop')) assert.deepEqual({ ...keys[0], t: 0 }, { ...keys.at(-1), t: 0 }, name + ' closes');
}
for (const m of game.matchAll(/'SB_(\w+)'/g)) assert(MOVESHEET[m[1]] || /^(GetUp|WallKick)$/.test(m[1]), 'the game asks for a move that does not exist: ' + m[1]);
const part = { x: 0, z: 0, hx: 0.2, front: 0.15, back: 0.1, y0: 0, y1: 1, m: new THREE.Matrix4(), inv: new THREE.Matrix4() }, o = new THREE.Vector3();
let n = 0; for (let x = -0.3; x <= 0.3; x += 0.03) for (let z = -0.25; z <= 0.25; z += 0.03) { const p = new THREE.Vector3(x, 0.5, z); if (!pushOut(part, p, 0.02, o)) continue; n++; assert(o.length() < 0.24, 'pushed too far'); p.add(o); assert(!pushOut(part, p, 0.019, o), `still inside from ${x.toFixed(2)}, ${z.toFixed(2)}`); }
assert(n > 20 && !pushOut(part, new THREE.Vector3(0, 1.2, 0), 0.02, o)); console.log(Object.keys(MOVESHEET).length, 'moves and the hand clearance are fine');
