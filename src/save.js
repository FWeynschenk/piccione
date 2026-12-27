// Progress: coins, stars, upgrades, hats.
import { LEVELS, REGIONS, UPS, HATS, price } from './data.js';
import { store } from './util.js';
export class Save {
  constructor(d) { Object.assign(this, { v: 1, coins: 0, up: {}, hat: 'none', hats: ['none'], lv: {}, end: [0, 0, 0, 0], hp: {}, shots: 0, sound: true, music: true, tut: {} }, d); }
  keep() { store.set({ ...this }); }
  star(i) { return this.lv[i]?.s || 0; } count(i) { const s = this.star(i); return (s & 1) + (s >> 1 & 1) + (s >> 2 & 1); }
  get stars() { return LEVELS.reduce((a, l) => a + this.count(l.i), 0); } get done() { return LEVELS.filter(l => this.star(l.i) & 1).length; } get far() { return Math.max(...this.end); } boss(r) { return !!(this.star(r * 8 + 7) & 1); }
  // open: the one before is finished; a boss also wants stars
  open(i) { return i === 0 || !!(this.star(i - 1) & 1) && (i % 8 !== 7 || this.stars >= REGIONS[i >> 3].stars); }
  endless(r) { return this.boss(r); }
  get at() { for (const l of LEVELS) if (!(this.star(l.i) & 1)) return l.i; return LEVELS.length - 1; }
  can(u) { const l = this.up[u.id] || 0; return this.done >= u.at && l < u.max && this.coins >= price(u, l); }
  buy(u) { if (!this.can(u)) return false; const l = this.up[u.id] || 0; this.coins -= price(u, l); this.up[u.id] = l + 1; this.keep(); return true; }
  newHats() { const n = HATS.filter(h => !this.hats.includes(h.id) && h.ok?.(this)); n.forEach(h => this.hats.push(h.id)); return n; }
  // a tailwind for whoever keeps missing: 3% per miss after the third, up to 45%
  wind(L) { return L.endless ? 0 : Math.min(0.45, Math.max(0, (this.lv[L.i]?.f || 0) - 2) * 0.03); }
  // books a finished flight, returns what changed
  book(L, f) {
    this.shots++; const pay = Math.round(f.pay), far = Math.floor(f.far); this.coins += pay; let r = { pay, far, stars: 0, was: 0, best: false };
    if (L.endless) { r.best = far > this.end[L.r]; r.prev = this.end[L.r]; this.end[L.r] = Math.max(this.end[L.r], far); }
    else { const e = this.lv[L.i] ||= { s: 0, b: 0 }; r.was = e.s; r.goals = [L.goal, ...L.extra].map((g, j) => { const ok = f.met(g) && (j === 0 || L.goal.t !== 'boss' || true); if (ok) e.s |= 1 << j; return { g, ok, had: !!(r.was >> j & 1), has: f.has(g) }; }); e.f = e.s & 1 ? 0 : (e.f || 0) + 1; r.wind = this.wind(L); r.stars = e.s; r.best = far > e.b; e.b = Math.max(e.b, far); r.first = !(r.was & 1) && !!(e.s & 1); let gain = 0; for (let j = 0; j < 3; j++) if (!(r.was >> j & 1) && e.s >> j & 1) gain += (j ? 20 : 40) * (1 + L.i * 0.45); r.gain = Math.round(gain / 5) * 5; this.coins += r.gain;
      if (L.goal.t === 'boss') { const h = this.hp[L.i] || { hp: REGIONS[L.r].hp, shot: 0 }; h.hp = Math.max(0, f.boss.hp); h.shot++; if (h.hp <= 0 || h.shot >= 3) { r.reset = h.hp > 0; delete this.hp[L.i]; } else this.hp[L.i] = h; r.boss = { ...h }; } }
    r.hats = this.newHats(); this.keep(); return r;
  }
  bossHp(L) { return this.hp[L.i]?.hp ?? REGIONS[L.r].hp; }
}
