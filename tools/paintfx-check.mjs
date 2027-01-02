// Painted 3D effects without a GPU: node tools/paintfx-check.mjs (fetches three r160 once, into the temp folder)
// Part 1 plays every effect; part 2 fails if the game calls an effect that does not exist, or anything flat again: sprites, sprite sheets, picture-mapped points.
import assert from 'node:assert'; import { spawnSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { existsSync, writeFileSync, readFileSync, readdirSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
const T = join(tmpdir(), 'three-0.160.0.module.mjs'); if (!existsSync(T)) writeFileSync(T, await (await fetch('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js')).text());
const at = pathToFileURL(T).href, read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), src = read('paintfx.js');
const copy = join(tmpdir(), 'paintfx-check.mjs'); writeFileSync(copy, src.replace("from 'three'", `from '${at}'`));
const { makePaintFx } = await import(pathToFileURL(copy).href);
const THREE = await import(at), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); cam.position.set(0, 2, 5);
const fx = makePaintFx({ scene, paper: null, paint: { uLampN: { value: 1 }, uLampP: { value: [new THREE.Vector4(0, 0, 0, 9)] }, uLampC: { value: [new THREE.Color(1, 1, 1)] }, uLampW: { value: [new THREE.Vector4(1, 4, 2, -1)] } } }), geo = scene.children[0].geometry, P = new THREE.Vector3(3, 1, -2), v = new THREE.Vector3();
const run = (dt) => { fx.tick(dt, cam); fx.flush(); }, solids = () => Object.values(fx.solids).reduce((n, s) => n + s.m.count, 0);
for (const kind of fx.kinds) {
  const of = new THREE.Object3D(); of.position.copy(P); scene.add(of); of.updateMatrixWorld();
  const far = { column: 16, embers: 24, motes: 12, comet: 8 }[kind] || 5.5; let shown = 0, lit = 0;
  fx.play(kind, P, { dur: 1, to: new THREE.Vector3(5, 1, -2), of, len: 5, k: 1 });
  for (let i = 0; i < 9; i++) {
    run(0.1); const n = geo.drawRange.count, xyz = geo.attributes.position; shown = Math.max(shown, solids()); lit += fx.spill(cam.position, 4).length;
    for (let j = 0; j < n; j++) { v.fromBufferAttribute(xyz, geo.index.array[j]); assert(v.distanceTo(P) < far, `${kind}: a stroke strays to ${v.toArray()}`); }
    for (const s of Object.values(fx.solids)) for (let j = 0; j < s.m.count; j++) { v.fromArray(s.m.instanceMatrix.array, j * 16 + 12); assert(v.distanceTo(P) < far, `${kind}: a solid strays to ${v.toArray()}`); }
  }
  if (kind !== 'tuck') assert(shown > 0, kind + ' is made of solids'); // tuck: two brush marks at the hand, nothing else
  if (!['lines', 'embers', 'puff', 'column', 'step', 'land', 'roll', 'rise', 'leap', 'tuck', 'curl', 'motes', 'flip', 'dive', 'claw'].includes(kind)) assert(lit, kind + ' throws light');
  run(0); assert.equal(fx.live, 1, kind + ' waits while paused'); run(1); assert.equal(fx.live, 0); assert.equal(geo.drawRange.count + solids(), 0, kind + ' ends clean'); scene.remove(of);
}
{ const f = fx.play('fire', P, { dur: Infinity }); run(50); assert(f.exists); f.stop(); run(0.1); assert(!f.exists && !fx.live, 'a loop stops when told'); }
for (let i = 0; i < 90; i++) fx.play('boom', P); run(0.1); // far more than fit: the extra paint is dropped, the batches never overrun
assert(geo.drawRange.count <= geo.index.count && Math.max(...geo.index.array) < geo.attributes.position.count); for (const s of Object.values(fx.solids)) assert(s.m.count <= s.most);

const files = ['index.html', 'paintfx.js', ...readdirSync(new URL('../sewer/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => 'sewer/' + f)], html = read('index.html');
for (const f of files) for (const bad of [/THREE\.Sprite|new Sprite|SpriteMaterial/, /\bsheet\(/, /flipbook/i, /fx\/sprites|fx\/efk|effekseer/i, /PointsMaterial\(\{[^}]*\bmap:/, /emberset\.js|herofx\.js|fxsolid\.js/, /KanaWorks/]) { const m = read(f).match(bad); assert(!m, `${f} is back to flat effects: ${m}`); }
assert(!/fillText/.test(src), 'no text in the effects');
{ const page = join(tmpdir(), 'paintfx-page.mjs'); writeFileSync(page, html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]); const r = spawnSync(process.execPath, ['--check', page], { encoding: 'utf8' }); assert.equal(r.status, 0, 'the page has a syntax error: ' + r.stderr); }
const table = html.match(/\nconst vfx = \{([\s\S]*?)\n\};/)[1], names = new Set([...table.matchAll(/(?:^|[,{]\s*|\n\s*)(\w+): (?=fx\(|cloudFx\(|paintHit|groundWave|\()/g)].map((m) => m[1]));
for (const f of files) for (const [, n] of read(f).matchAll(/\bvfx\.(\w+)\(/g)) assert(names.has(n), `${f} calls vfx.${n}, which does not exist`);
for (const [, k] of html.matchAll(/(?:paintFx\.play\(|= fx\(|: fx\(|: cloudFx\()'(\w+)'/g)) assert(fx.kinds.includes(k), 'unknown effect ' + k);
const used = new Set([...html.matchAll(/(?:paintFx\.play\(|fx\(|cloudFx\()'(\w+)'/g)].map((m) => m[1])); for (const k of fx.kinds) assert(used.has(k), k + ' is drawn but never used');
{ const far = [], S = fx.solids.smoke; fx.play('puff', P, { dur: 9 }); run(0.9); for (let i = 0; i < S.m.count; i++) far.push(v.fromArray(S.m.instanceMatrix.array, i * 16 + 12).distanceTo(cam.position)); assert(far.length > 3 && far.every((d, i) => !i || d <= far[i - 1] + 1e-4), 'smoke is drawn far to near'); }
console.log(`all good: ${fx.kinds.length} effects`);
