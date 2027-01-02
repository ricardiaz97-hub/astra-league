// The 18-a-second clock, run outside the browser on the real code cut out of index.html: node tools/beat-check.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const src = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert(i > 0 && j > i, 'not found: ' + a); return src.slice(i, j); };
const code = cut('const ANIM_FPS', '// what is drawn between beats') + cut('const PX_N', '// o: v velocity') + cut('let fxK = 1;', 'const fxAt') + cut('function px(pos', 'const rv =');
const make = () => new Function(`let pt = 0; const drawn = [], V = () => ({ copy() { return this; }, set() { return this; }, sub() { return this; }, normalize() { return this; } }), _ds = V(), camera = { position: { distanceTo: () => 5 } }, THREE = { Color: class {} }, paintFx = { speck: (n, x) => drawn.push(x), flush() {} };
${code}; return { ANIM_FPS, BEAT, PX, drawn, px, beatDue, onBeat, frame(dt, pdt = dt, born) { pt += pdt; beat(dt, pdt); born?.(); drawn.length = 0; updatePx(BEAT.dt, pdt); } };`)();
for (const fps of [24, 30, 60, 75, 144]) {
  const g = make(), e = { actor: {} }; let beats = 0, poses = 0, owed = 0, task = 0; const t = g.onBeat((d) => (task += d, true));
  for (let i = 0; i < fps * 10; i++) { g.frame(1 / fps); t(1 / fps); beats += g.BEAT.on; owed += g.BEAT.dt; poses += g.beatDue(e, 1 / fps); }
  const want = g.ANIM_FPS * 10; assert(Math.abs(beats - want) <= 1 && Math.abs(poses - want) <= 1, `${fps} fps: ${beats} beats, ${poses} poses`); for (const s of [owed, task]) assert(Math.abs(s - 10) < 0.06, `${fps} fps: ${s} s of game time in 10 s`);
}
const at = { x: 0, y: 1, z: 0 };
for (let skip = 0; skip < 4; skip++) { // born at any point between two beats
  const g = make(); for (let i = 0; i < skip; i++) g.frame(1 / 60);
  g.frame(1 / 60, 1 / 60, () => { g.px(at, { l: 1e-5, cell: 0 }); g.px(at, { l: 0.026, cell: 0 }); g.px(at, { l: 1, v: { x: 6, y: 0, z: 0 }, cell: 0 }); }); assert.equal(g.drawn.length, 3, 'all seen at once');
  g.frame(1 / 60, 0); assert.equal(g.PX.length, 3, 'a hit-stop keeps the picture'); g.frame(1 / 60); assert(!g.PX.some((q) => q.m < 0.001), 'a tracer lives one frame');
  for (let i = 0; i < 40; i++) g.frame(1 / 60); const q = g.PX[0]; assert.equal(g.PX.length, 1, 'the flash is over'); assert(Math.abs(q.x - 6 * (42 / 60 - g.BEAT.d)) < 0.02, `spark at ${q.x}`); for (let i = 0; i < 40; i++) g.frame(1 / 60); assert.equal(g.PX.length, 0, 'nothing piles up');
}
console.log('all good');
