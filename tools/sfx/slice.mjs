// node tools/sfx/slice.mjs <folder>: cuts every ser_<name>.mp3 (one recording with several separate hits or steps) into <name>_11.wav, _12 ... next to it, the cleanest first
import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process';
const dir = process.argv[2], R = 44100, H = 220;
for (const f of fs.readdirSync(dir).filter((f) => f.startsWith('ser_'))) {
  const o = spawnSync('ffmpeg', ['-v', 'error', '-i', path.join(dir, f), '-ac', '1', '-ar', R, '-f', 'f32le', '-'], { maxBuffer: 1e8 }).stdout, x = new Float32Array(o.buffer.slice(o.byteOffset, o.byteOffset + (o.length & ~3)));
  const e = []; for (let i = 0; i + H <= x.length; i += H) { let s = 0; for (let j = 0; j < H; j++) s += x[i + j] ** 2; e.push(Math.sqrt(s / H)); }
  const m = Math.max(...e), on = []; let quiet = 0;
  e.forEach((v, i) => { if (v > m * 0.22 && (!on.length || (quiet > 12 && i - on.at(-1) > 34))) { on.push(i); quiet = 0; } else if (v < m * 0.12) quiet++; });
  const cut = on.map((a, k) => { const s = Math.max(0, a - 2), z = Math.min(s + 90, (on[k + 1] ?? e.length + 4) - 4); return { s, z, pk: Math.max(...e.slice(s, z)) }; }).filter((c) => c.z - c.s > 14).sort((a, b) => b.pk - a.pk).slice(0, 5);
  const name = f.slice(4).replace(/\.\w+$/, ''); console.log(name, on.length, 'found', cut.length, 'kept, loudest', (20 * Math.log10(m)).toFixed(0), 'dB');
  cut.forEach((c, k) => spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', (c.s * H) / R, '-i', path.join(dir, f), '-t', ((c.z - c.s) * H) / R, '-ac', '1', '-af', 'afade=t=in:d=0.002', path.join(dir, `${name}_${11 + k}.wav`)]));
}
