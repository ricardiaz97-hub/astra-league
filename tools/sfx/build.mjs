// node tools/sfx/build.mjs <folder with raw clips named name_n.mp3 / .wav> [more folders]
// Cuts the lead-in, levels by loudness (not by peak), writes snd/swarm/<category>/<name>_<n>.ogg and rebuilds snd/swarm/index.json from what is on disk.
import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process';
const list = JSON.parse(fs.readFileSync(new URL('./swarm.json', import.meta.url))), cat = Object.fromEntries(list.map(([c, n]) => [n, c])), out = 'snd/swarm', R = 44100, H = 220;
// loudest 25 ms, dB: guns on top, then blows and blasts, then the rest
const LEVEL = { weapons: -15, ballistics: -14, melee: -11, movement: -16, enemies: -13, interface: -18 }, level = (n, c) => (/_fire$|^explosion/.test(n) ? -8 : LEVEL[c]);
const LONGEST = { rifle_fire: 0.55, smg_fire: 0.38, battle_fire: 0.7, foe_fire: 0.6 }; // automatic fire: the room in the game gives the tail
for (const raw of process.argv.slice(2)) for (const f of fs.readdirSync(raw).filter((f) => /_\d+\.(mp3|wav)$/.test(f) && !f.startsWith('ser_'))) {
  const base = f.replace(/\.\w+$/, ''), n = base.replace(/_\d+$/, ''), c = cat[n]; if (!c) { console.log('not in the list:', f); continue; }
  const o = spawnSync('ffmpeg', ['-v', 'error', '-i', path.join(raw, f), '-ac', '1', '-ar', R, '-af', 'highpass=f=35', '-f', 'f32le', '-'], { maxBuffer: 1e8 }).stdout, x = new Float32Array(o.buffer.slice(o.byteOffset, o.byteOffset + (o.length & ~3)));
  const e = []; for (let i = 0; i + H <= x.length; i += H) { let s = 0; for (let j = 0; j < H; j++) s += x[i + j] ** 2; e.push(Math.sqrt(s / H)); }
  const m = Math.max(...e), pk = 20 * Math.log10(x.reduce((a, v) => Math.max(a, Math.abs(v)), 1e-6)); if (pk < -22) { console.log('too quiet, make it again:', f, pk.toFixed(0) + ' dB'); continue; }
  let l5 = 0; for (let i = 0; i + 5 <= e.length; i++) l5 = Math.max(l5, Math.sqrt(e.slice(i, i + 5).reduce((a, v) => a + v * v, 0) / 5));
  const s = Math.max(0, e.findIndex((v) => v > m * (c === 'enemies' || n === 'ult' || n === 'charge' ? 0.04 : 0.15)) - 1) * H, z = Math.min(x.length, (e.findLastIndex((v) => v > m * 0.012) + 1) * H, s + (LONGEST[n] ?? 9) * R);
  const w = x.slice(s, z), g = 10 ** (level(n, c) / 20) / l5, F = Math.min(w.length >> 1, R * 0.06); for (let i = 0; i < w.length; i++) w[i] *= g * Math.min(1, i / 44, (w.length - i) / F);
  fs.mkdirSync(`${out}/${c}`, { recursive: true });
  spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', R, '-ac', '1', '-i', '-', '-af', 'alimiter=limit=0.9:attack=0.5:release=40:level=false', '-c:a', 'libvorbis', '-q:a', '5', `${out}/${c}/${base}.ogg`], { input: Buffer.from(w.buffer) });
}
const idx = [], none = [];
for (const [c, n] of list) {
  const d = `${out}/${c}`, h = fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.replace(/_\d+\.ogg$/, '') === n) : [];
  if (h.length) h.forEach((f) => idx.push([n, `${c}/${f}`])); else none.push(n);
}
fs.writeFileSync(`${out}/index.json`, JSON.stringify(idx)); console.log(`${idx.length} clips for ${list.length - none.length} sounds, ${none.length} silent: ${none.join(' ')}`);
