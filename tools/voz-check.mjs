// every squad line in the story has a recording for each voiced hero, and no recording is left over: node tools/voz-check.mjs
import { readFileSync, readdirSync } from 'node:fs';
const html = readFileSync('index.html', 'utf8');
const slug = new Function(`${html.match(/const vozSlug = .*;/)[0]} return vozSlug;`)(), heroes = [...html.match(/const VOZ = new Set\(\[(.*?)\]\)/)[1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
const src = [html, ...['hotel', 'sewer'].flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.js')).map((f) => readFileSync(`${d}/${f}`, 'utf8')))].join('\n');
const lines = [...src.matchAll(/\bline\(\s*\d,\s*(['"`])((?:\\.|(?!\1).)*)\1/g)].map((m) => m[2]), want = new Set(lines.map(slug));
let bad = lines.length ? 0 : 1;
for (const h of heroes) {
  const have = new Set(readdirSync(`snd/voz/${h}`).map((f) => f.replace('.mp3', '')));
  for (const t of new Set(lines)) if (!have.has(slug(t))) { bad++; console.log(`${h}: no recording for "${t}"`); }
  for (const f of have) if (!want.has(f)) { bad++; console.log(`${h}: unused recording ${f}.mp3`); }
}
console.log(bad ? `${bad} to fix` : `ok: ${want.size} lines, ${heroes.join(', ')}`); process.exit(bad ? 1 : 0);
