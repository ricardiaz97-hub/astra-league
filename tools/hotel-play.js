// Plays level 3 from the sewer mouth to the end without hands: jumps from trigger to trigger, holds T, knocks the robots down. Paste in the page on #nivel3 (or eval), then: await hotelPlay()
// It proves the mission can be finished and nothing throws; it says nothing about how hard it is or whether you can walk there (tools/hotel-check.mjs does that).
window.hotelPlay = async () => {
  const D = window.arenaDebug, S = D.HOTEL.S, P = D.P, log = [], errs = []; window.addEventListener('error', (e) => errs.push(e.message)); const ce = console.error; console.error = (...a) => { errs.push(a.join(' ').slice(0, 200)); ce(...a); };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), alive = () => D.enemies.filter((e) => !e.dead), lost = new Set();
  const run = async (s) => { for (let i = 0; i < s * 4; i++) { P.hp = P.maxHp; if (D.CINE.on) D.cineSkip(); D.step(15); if (i % 8 === 7) await wait(0); } };
  const kill = () => { for (const e of alive()) { if (e.pos.y < 1) lost.add(e.type); D.damageEnemy(e, 99999, { dir: P.pos.clone().sub(e.pos).normalize(), power: 3 }); } };
  const go = async (x, z, y, s = 1) => { P.pos.set(x, y + 0.1, z); P.vel.set(0, 0, 0); await run(s); };
  const fight = async (name, until, max = 40) => { let n = 0, seen = 0; while (!until() && n++ < max) { await run(2); seen += alive().length; kill(); kill(); await run(0.5); } log.push(`${name}: ${until() ? 'ok' : 'STUCK'}, ${seen} robots`); };
  const hold = async (label) => { const h = S.holds.find((h) => h.label.includes(label) && !h.done); if (!h) return log.push('no hold: ' + label); P.pos.copy(h.p); P.vel.set(0, 0, 0); D.keys.KeyT = true; for (let i = 0; i < 20 && !h.done; i++) { P.pos.copy(h.p); await run(0.5); } D.keys.KeyT = false; log.push(`${label}: ${h.done ? 'ok' : 'STUCK'}`); await run(1); };
  const road = (s) => S.T.reduce((b, p) => (Math.abs(p.s - s) < Math.abs(b.s - s) ? p : b)), enc = (n) => D.STORY.enc.find((e) => e.name === n);
  const names = new Set(), note = () => D.STORY.enc.forEach((e) => names.add(e.name + ' x' + e.foes.length));
  const rest = () => D.STORY.enc.every((e) => e.finished); D.closeMenu(); await run(3); await go(0, 145, 1.5, 1); await fight('street', rest);
  for (let s = 0; s < 160; s += 6) { const p = road(s); await go(p.x, p.z, p.y, 0.4); } await fight('bus', () => enc('B bus')?.finished);
  for (let s = 180; s < 326; s += 12) { const p = road(s); await go(p.x, p.z, p.y, 0.4); } await fight('curve', rest); log.push('sign: ' + S.sign.state);
  await go(0, -60, 24); await fight('courtyard garrison', () => S.G.patio?.finished); await go(0, -100, 24); await go(0, -112, 24, 2); await go(0, -125, 24, 2); await fight('radio ambush', () => S.G.vestibulo?.finished);
  for (const h of S.holds.filter((h) => !/transmisor/.test(h.label)).map((h) => `${h.zone} ${h.label}`)) log.push('hold ' + h);
  await go(-37.2, -92, 24); await fight('ballroom', rest); await go(38, -70, 24); await fight('laundry', rest);
  for (const z of ['D', 'E', 'F']) { if (z === 'F') { await go(0, -112, 24); await fight('lobby', rest); } for (const h of S.holds.filter((h) => h.zone === z && (!h.when || h.when()) && !h.done && h.p.y < 34)) { await go(h.p.x, h.p.z, h.p.y); await fight(z + ' patrol', rest); await hold(h.label); await run(6); await fight(z + ' after', rest); } }
  log.push('gate S open: ' + S.isOpen('S')); await go(-34.2, -97, 35.5, 1); await go(-34.2, -75, 35.5, 2); await fight('corridor', rest);
  for (const h of S.holds.filter((h) => h.zone === 'F' && !h.done)) await hold(h.label); await run(4); log.push('power: ' + S.power);
  await go(-24.5, -46, 30, 1); await fight('balconies+court', () => S.copyOn); await hold('transmisor'); await fight('pool+heavy', () => S.escape, 80);
  await go(22, -92.5, 20.5); await fight('tunnel', rest); await go(38, -92.5, 20.5); await go(38, -104, 24); await go(40, -118, 24); await fight('kitchen run', rest); await go(48, -118, 24, 2); await go(66, -112, 24, 3); await fight('yard', rest); await go(84, -105, D.groundAt(84, -105, 24.5), 3); for (let i = 0; i < 20 && !S.ended; i++) { await run(1); await wait(300); }
  note(); log.push('fights: ' + [...names].join(', ')); log.push('ended: ' + !!S.ended, 'robots under the map: ' + ([...lost].join() || 'none'), 'errors: ' + (errs.join(' | ') || 'none')); console.error = ce; return log;
};
