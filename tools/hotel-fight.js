// Measures the courtyard fight without hands: how often the shooters are behind cover, how much damage they do to somebody who only stands or only strafes, and never shoots. Eval in the page on #nivel3, then hotelFight('stand' | 'move')
window.hotelFight = (how = 'stand', secs = 20, at = [-2.5, -55.5]) => {
  const D = window.arenaDebug, P = D.P, E = D.HOTEL.S.G.patio, n = {}, r = { how, hurt: 0, dash: 0, nades: 0, most: 0 }; P.pos.set(at[0], 24.1, at[1]); P.vel.set(0, 0, 0); P.hp = P.maxHp; D.view(0, 'gun');
  for (const e of E.foes) if (!e.dead) { e.alert = true; e.hp = e.maxHp; }
  for (let k = 0; k < secs * 4; k++) { if (how === 'move') { const a = Math.floor(k / 5) % 2; D.keys.KeyA = !a; D.keys.KeyD = !!a; } const h = P.hp; for (let i = 0; i < 3; i++) D.step(5); if (D.CINE.on) D.cineSkip(); r.hurt += Math.max(0, h - P.hp); if (P.hp < P.maxHp * 0.5) P.hp = P.maxHp; let b = 0;
    for (const e of E.foes) { if (e.dead) continue; if (e.burst || e.atk?.type === 'shot') b++; for (const [w, on] of [['dash', e.evT > 0], ['nades', e.atk?.type === 'nade']]) { if (on && !e['_' + w]) r[w]++; e['_' + w] = on; } if (e.type === 'gunner' && !e.sniper) n[e.g?.st] = (n[e.g?.st] || 0) + 1; } r.most = Math.max(r.most, b); }
  D.keys.KeyA = D.keys.KeyD = false; const all = Object.values(n).reduce((a, b) => a + b, 0) || 1; r.perSecond = +(r.hurt / secs).toFixed(1); r.states = Object.fromEntries(Object.entries(n).map(([k, v]) => [k, Math.round(v / all * 100) + '%'])); r.alive = E.foes.filter((e) => !e.dead).length; return r;
};
