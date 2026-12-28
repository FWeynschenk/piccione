// Lays out a canal: a list of things sorted by distance. Same seed, same canal.
import { rng, lerp } from './util.js';
export const HALF = 13, QUAY = 9.6; // canal: walls at 13 m, quays from 9.6 m
const MIX = { pad: 3.2, sing: 1, line: 0.9, prop: 1.5, gull: 1, crumb: 1.5, pal: 1, boat: 0.9 };
export function gen({ r, i, mix = {}, goal }, len, seed = 7) {
  const R = rng(seed * 977 + i * 131 + r * 17 + 5), out = [], w = { ...MIX, ...mix }, hungry = goal?.t === 'eat', add = (k, x, y, d, o = {}) => (out.push({ k, x, y, d, ...o }), out.at(-1)), cake = goal?.t === 'land' ? goal.n : -1e3, free = d => Math.abs(d - cake) > 16;
  const arc = (x, y, d, k, n = 6, x2 = x) => { for (let j = 0; j < n; j++) { const t = (j + 1) / (n + 1); add(k, lerp(x, x2, t), y + 2 + Math.sin(t * Math.PI) * (5 + r), d + 4 + t * (22 + r * 5)); } };
  const row = (k, n = 6) => { const x = (R() - 0.5) * 13, y = 3 + R() * 8, s = (R() - 0.5) * 7; return d => { for (let j = 0; j < n; j++) add(k, x + s * j / n, y + Math.sin(j / (n - 1) * Math.PI) * 1.6, d + j * 2.6); }; };
  // a bread level: every parasol throws him through bread, and rows hang between the other things
  let d = 30, lx = 0, nb = 120 + R() * 40; const keys = Object.keys(w), sum = keys.reduce((a, k) => a + w[k], 0);
  while (d < len) {
    if (d > nb) { if (free(d)) { add('bridge', 0, 0, d + 6); if (R() < 0.75) add('stack', (R() - 0.5) * 6, 7.25, d + 6, { on: 1, v: Math.floor(R() * 3) }); if (R() < 0.6) for (let j = 0; j < 4; j++) add('coin', (j - 1.5) * 1.5, 3, d + 6); } nb = d + 130 + R() * 90; d += 24; continue; }
    let q = R() * sum, k = keys[0]; for (k of keys) if ((q -= w[k]) < 0) break;
    let x = (R() - 0.5) * 14; if (Math.abs(x - lx) < 3.5) x = x > 0 ? x - 7 : x + 7; lx = x; const gap = 11 + R() * 6 + r;
    if (!free(d)) { d += 8; continue; }
    if (k === 'pad') { add('pad', x, 3, d, { v: Math.floor(R() * 2) }); if (R() < 0.6 || hungry) arc(x, 3, d, R() < 0.65 && !hungry ? 'coin' : 'crumb', 6, x + (R() - 0.5) * 8); }
    else if (k === 'sing') { add('sing', x, 1, d); if (R() < 0.5 || hungry) arc(x, 7, d, hungry ? 'crumb' : 'coin', 7); }
    else if (k === 'line') { const s = R() < 0.5 ? -1 : 1; add('line', s * (HALF / 2), 7 + R() * 5, d, { w: HALF / 2, s }); row(hungry ? 'crumb' : 'coin', 5)(d + 8); }
    else if (k === 'prop') { const n = R() < 0.35 ? 2 : 1; for (let j = 0; j < n; j++) add('stack', n > 1 ? (j ? 5.2 : -5.2) : x, 0.9, d, { v: Math.floor(R() * 3) }); }
    else if (k === 'gull') { const n = 1 + Math.floor(R() * (1.4 + r * 0.5)); for (let j = 0; j < n; j++) add('gull', (R() - 0.5) * 15, 4 + R() * 8, d + j * 5, { ph: R() * 6 }); }
    else if (k === 'crumb') { const s = R() < 0.5 ? -1 : 1; add('tour', s * 10.9, 1.2, d, { s, v: Math.floor(R() * 4) }); row('crumb', 7)(d); }
    else if (k === 'pal') add('pal', (R() < 0.5 ? -1 : 1) * (4 + R() * 4), 6 + R() * 3, d);
    else if (k === 'boat') add('boat', x, 1.5, d, { v: R() });
    d += gap;
  }
  if (cake > 0) add('cake', 0, 2.4, cake); if (goal?.t === 'far') add('gate', 0, 0, goal.n);
  return out.sort((a, b) => a.d - b.d).map((o, id) => ((o.id = id), o));
}
