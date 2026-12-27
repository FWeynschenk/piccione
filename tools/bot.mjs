// node tools/bot.mjs [skill 0..1]: plays all levels and buys upgrades. Prints how many shots each level takes.
import { Flight, ready, stats, DT } from '../src/sim.js'; import { LEVELS, REGIONS, UPS, price } from '../src/data.js'; import { Save } from '../src/save.js'; import { rng } from '../src/util.js';
await ready(); const skill = +(process.argv[2] ?? 0.6), R = rng(Math.round(skill * 100) + 3), S = new Save(); let time = 0, bad = 0;
export function fly(L, S, R, skill) {
  const st = stats(S.up, S.hat, S.wind(L)), f = new Flight(L, st, L.goal?.t === 'boss' ? { hp: S.bossHp(L), maxHp: REGIONS[L.r].hp } : {}); f.stream(); const perfect = R() < 0.2 + skill * 0.4 + st.win; f.launch(0.72, (R() - 0.5) * 0.1, perfect ? 1 : 0.85 + R() * 0.12, perfect); let tx = 0, wait = 0, n = 0;
  while (!f.done && n++ < 60 * 240) {
    if (--wait <= 0) { wait = 6 + (1 - skill) * 14; const { p, v } = f, near = f.live.filter(o => !o.used && o.d > p.d + 4), land = f.fall(0) || { d: p.d, x: p.x }; let best = null, bs = 1e9;
      const want = { smash: 'stack', eat: 'crumb', gull: 'gull', sing: 'sing', pal: 'pal', line: 'line', coins: 'coin' }, goal = [L.goal, ...(L.extra || [])].filter((g, j) => g && !f.met(g) && !(S.star(L.i) >> j & 1)).map(g => want[g.t]);
      const want2 = goal.includes(undefined); for (const o of near) { const t = (o.d - p.d) / Math.max(v.d, 5), y = p.y + v.y * t - 9 * t * t; if (Math.abs(o.x - p.x) > 13 * t + 2 || t > 3) continue; let s;
        if (['pad', 'boat', 'cake'].includes(o.k) || o.k === 'stack' && !o.on) s = Math.min(Math.abs(o.d - land.d) * 0.6, v.y < 6 ? Math.abs(o.d - p.d - v.d * Math.max(0, p.y - o.y) / 37) * 0.5 + 3 : 99) + Math.abs(o.x - p.x) * 0.3 - (o.k === 'cake' ? 60 : 0) + (o.k === 'stack' ? 4 : 0);
        else if (o.k === 'sing') s = y < 13 ? 3 + t * 3 : 1e9; else if (['line', 'pal', 'crumb', 'gull', 'coin'].includes(o.k)) s = Math.abs(y - o.y) * 2 + t * 4 + (goal.includes(o.k) ? 0 : o.k === 'gull' ? 99 : 7); else continue; if (goal.includes(o.k)) s -= 7; if (s < bs) { bs = s; best = o; } }
      if (f.boss && f.boss.hp > 0 && f.boss.d - p.d < 26 && f.boss.d > p.d) best = f.boss; if (best) tx = best.x + (R() - 0.5) * (1 - skill) * 6;
      const dv = f.padAt(true), wantLow = goal.includes('stack') && near.find(o => o.k === 'stack' && Math.abs(o.x - p.x) < 3 && Math.abs(p.d + v.d * (p.y - 1.8) / 37 - o.d) < 3); if (dv && v.y < 4 && !(f.padAt(false)) && R() < 0.3 + skill * 0.6 || dv?.k === 'cake' || wantLow) f.drop(); if (f.boss && f.boss.hp > 0 && p.y > f.boss.y + 2 && f.boss.d - p.d < (p.y - f.boss.y) / 37 * v.d * 0.4 + 3 && Math.abs(p.x - f.boss.x) < 2.5) f.drop();
      const cake = L.goal?.t === 'land' ? L.goal.n - p.d : 1e9; if (v.y < -4 && p.y < 4 && !f.padAt(false) && !f.slam && cake > 40 && R() < 0.4 + skill * 0.6) f.flap(); if (f.cups && v.d < 26 && cake > 90 && R() < 0.4) f.boost(); }
    f.step(tx); f.ev.length = 0;
  } time += 6 + n * DT + 4; if (n > 60 * 239) { bad++; console.log('FAIL never ends', L.i); } if (![f.p.x, f.p.y, f.p.d].every(Number.isFinite)) { bad++; console.log('FAIL not a number'); } return f;
}
const shop = () => { for (let k = 0; k < 40; k++) { const c = UPS.filter(u => S.can(u)).sort((a, b) => price(a, S.up[a.id] || 0) - price(b, S.up[b.id] || 0)); if (!c.length) break; S.buy(c[0]); time += 1.5; } };
if (process.argv[1].endsWith('bot.mjs')) {
  const row = []; for (const L of LEVELS) { let n = 0; const d = [];
    while (!(S.star(L.i) & 1) && n < 60) { let X = L; if (!S.open(L.i)) { const c = LEVELS.filter(l => l.i < L.i && S.count(l.i) < 3).sort((a, b) => (S.lv[a.i].n || 0) - (S.lv[b.i].n || 0)); X = c[0]; } const f = fly(X, S, R, skill); S.book(X, f); S.lv[X.i].n = (S.lv[X.i].n || 0) + 1; d.push(Math.round(f.far)); f.free(); shop(); n++; }
    if (n >= 60) { bad++; console.log('FAIL stuck at', L.i); } row.push(`${REGIONS[L.r].id} ${L.n} ${L.goal.t} ${L.goal.n || ''}  shots ${n}  far ${d.slice(-4).join(',')}  ${(time / 60).toFixed(0)} min  stars ${S.stars} coins ${S.coins} ${Object.entries(S.up).map(([k, v]) => k + v).join(' ')}`); if (n >= 60) break; }
  console.log(row.join('\n')); console.log(bad ? `${bad} problems` : `all good, skill ${skill}: ${S.shots} shots, ${(time / 60).toFixed(0)} min`); process.exit(bad ? 1 : 0);
}
