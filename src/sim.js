// The flight, without graphics. Rapier moves the pigeon, walls, bridges and everything that can be smashed.
import R from '../vendor/rapier.js';
import { clamp, damp, lerp } from './util.js';
import { gen, HALF, QUAY } from './level.js';
export const ready = () => R.init({});
export const RAD = 0.95, G = 18, DT = 1 / 60, BREAD = 0.9; // BREAD: he reaches this much farther for bread than for coins
const PAD = { pad: { up: 15, e: 0.72, keep: 0.98, push: 2.5, rx: 2.4, rd: 2.4 }, boat: { up: 8.5, e: 0.55, keep: 0.94, push: 0, rx: 1.7, rd: 5 }, stack: { up: 11, e: 0.5, keep: 0.95, push: 1, rx: 2.4, rd: 1.8 } };
// what can be smashed, per region: [name, shape, size, density]
export const PROPS = [[['crate', 'b', 0.62], ['melon', 's', 0.52]], [['vase', 'c', 0.42, 0.66], ['orb', 's', 0.55]], [['barrel', 'c', 0.55, 0.7], ['cheese', 'c', 0.66, 0.36]], [['drum', 'c', 0.62, 0.55], ['amphora', 'c', 0.4, 0.7]]];
export function stats(up = {}, hat = 'none', wind = 0) {
  const u = k => up[k] || 0; return {
    v0: (26 + 3.3 * u('oar')) * (1 + wind),  perfect: (hat === 'laurel' ? 1.24 : 1.12), win: 0.075 * (1 + 0.25 * u('swing')), belly: 1 + 0.08 * u('belly'), flaps: 1 + u('wings') + (hat === 'prop' ? 2 : 0), drag: 0.0021 * 0.88 ** u('oil') * (1 - wind), cups: Math.ceil(u('coffee') / 2) + (hat === 'moka' ? 1 : 0), kick: 14 + 3 * Math.max(1, u('coffee')),
    mag: 1.8 + 0.7 * u('beak'), pal: u('gang') ? 8 + 2.5 * u('gang') : 0, bread: (2 + u('bread')) / 100, coin: (1 + 0.15 * u('purse')) * (hat === 'straw' ? 1.1 : 1), crumb: hat === 'chef' ? 2 : 1, tough: hat === 'mask', diva: hat === 'diva' ? 1.3 : 1, smash: hat === 'glass' ? 2 : 1, save: hat === 'crown' ? 2 : 0,
  };
}
export class Flight {
  // level: from LEVELS or { r, endless: 1 }; hp: what the boss has left
  constructor(level, st, { hp, maxHp, seed = 7 } = {}) {
    this.L = level; this.st = st; this.w = new R.World({ x: 0, y: -G, z: 0 }); this.w.timestep = DT; this.ev = []; this.t = 0; this.items = gen(level, level.endless ? 9000 : Math.max(900, (level.goal.t === 'boss' ? 2600 : level.goal.t === 'far' || level.goal.t === 'land' ? level.goal.n * 1.5 : 1800 + level.r * 500)) + 300, seed); this.a = 0; this.live = []; this.props = [];
    this.n = { coins: 0, smash: 0, eat: 0, sing: 0, skip: 0, gull: 0, line: 0, under: 0, pal: 0, perfect: 0, dmg: 0 }; this.p = { x: 0, y: 3, d: 0 }; this.v = { x: 0, y: 0, d: 0 }; this.flying = false; this.done = null; this.far = 0; this.flaps = st.flaps; this.cups = st.cups; this.save = st.save; this.hot = 0; this.slam = false; this.weight = 1; this.pay = 0; this.landed = false; this.still = 0;
    for (const s of [-1, 1]) this.w.createCollider(R.ColliderDesc.cuboid(1, 60, 6000).setTranslation(s * (HALF + 1), 60, -5900).setRestitution(0.6).setFriction(0));
    this.b = this.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, 3, 0).setCcdEnabled(true).setGravityScale(0).lockRotations()); this.c = this.w.createCollider(R.ColliderDesc.ball(RAD).setDensity(1.6).setCollisionGroups(0x00020001).setRestitution(0.35).setFriction(0.1), this.b);
    if (level.goal?.t === 'boss') this.boss = { x: 0, y: 5, d: 70, hp, max: maxHp, cool: 0, run: 0, thr: 2.5, t: 0, hurt: 0, k: level.r }; this.junk = [];
  }
  emit(t, o = {}) { this.ev.push({ t, x: this.p.x, y: this.p.y, d: this.p.d, ...o }); }
  launch(pitch, yaw, power, perfect) { const s = this.st.v0 * power * (perfect ? this.st.perfect : 1); this.v = { x: Math.sin(yaw) * s * Math.cos(pitch), y: Math.sin(pitch) * s, d: Math.cos(yaw) * Math.cos(pitch) * s }; this.flying = true; this.tx = null; if (perfect) this.n.perfect++; this.put(); }
  put() { this.b.setTranslation({ x: this.p.x, y: this.p.y, z: -this.p.d }, true); this.b.setLinvel({ x: this.v.x, y: this.v.y, z: -this.v.d }, true); }
  flap() { if (!this.flying || this.done || this.flaps < 1) return false; this.flaps--; this.slam = false; this.v.y = Math.max(this.v.y, 0) * 0.5 + 10.5 / (0.6 + 0.4 * this.weight); this.v.d += 2; this.emit('flap'); return true; }
  drop() { if (!this.flying || this.done || this.slam || this.p.y < RAD + 0.6) return false; this.slam = true; this.v.y = -36; this.emit('drop'); return true; }
  boost() { if (!this.flying || this.done || this.cups < 1) return false; this.cups--; this.slam = false; this.hot = 0.9; this.v.d += this.st.kick; this.v.y = Math.max(this.v.y, 0) + 7; this.emit('boost'); return true; }
  earn(c) { this.pay += c * this.st.coin; }
  // where he comes down: on his own, or if he dives now
  fall(top, dive) { const { p, v } = this, h = p.y - RAD - top; if (h < 0) return null; const t = dive ? h / 37 : (v.y + Math.sqrt(v.y * v.y + 2 * G * h)) / G; return { t, d: p.d + v.d * t * 0.97, x: this.tx != null ? p.x + clamp(this.tx - p.x, -26 * t, 26 * t) : p.x + v.x * t * 0.5 }; }
  padAt(dive) { let best = null; for (const o of this.live) { const P = (!o.on && PAD[o.k]) || (o.k === 'cake' ? { rx: 6, rd: 6 } : null); if (!P || o.used) continue; const f = this.fall(o.y, dive); if (f && Math.abs(f.x - o.x) < P.rx + 1 && Math.abs(f.d - o.d) < P.rd + 0.5 + this.v.d * 0.045 && (!best || o.d < best.d)) best = o; } return best; }
  step(tx) {
    const { p, v, st } = this, w = this.w; this.t += DT; this.tx = tx; this.stream();
    if (this.flying && !this.done) {
      this.hot = Math.max(0, this.hot - DT); const s = Math.hypot(v.x, v.y, v.d), dr = st.drag / this.weight * (this.hot > 0 ? 0.3 : 1) * s; v.x -= v.x * dr * DT; v.y -= v.y * dr * DT * 0.5; v.d -= v.d * dr * DT; v.y -= G * (this.slam ? 1.6 : 1) * DT;
      if (tx != null) { const want = clamp((clamp(tx, -11.5, 11.5) - p.x) * 11, -30, 30); v.x += clamp(want - v.x, -260 * DT, 260 * DT); } else v.x *= 1 - 1.5 * DT;
      v.y = Math.min(v.y, 30); this.b.setLinvel({ x: v.x, y: v.y, z: -v.d }, true); this.b.setTranslation({ x: p.x, y: p.y, z: -p.d }, true);
    }
    const px = p.x, py = p.y, pd = p.d; w.step(); const T = this.b.translation(), V = this.b.linvel();
    if (this.flying && !this.done) {
      const hit = Math.abs(-V.z - v.d) > 3 || Math.abs(V.y - v.y) > 4; if (hit) { this.emit('bump', { f: Math.hypot(V.z + v.d, V.y - v.y, V.x - v.x) }); if (-V.z < v.d * 0.4 && V.y < 3) V.y = 5; } // never stick to a wall
      p.x = T.x; p.y = T.y; p.d = -T.z; v.x = V.x; v.y = V.y; v.d = Math.max(-V.z, 0); this.touch(px, py, pd); this.far = Math.max(this.far, p.d);
      if (v.d < 1.5) { this.still += DT; if (this.still > 1.2) this.end('stuck'); } else this.still = 0; if (this.boss) this.fight();
    } else if (this.done) { p.y = damp(p.y, this.done === 'cake' ? this.cy : this.done === 'quay' ? 1.2 + RAD : RAD * 0.35, 5, DT); this.b.setTranslation({ x: p.x, y: p.y, z: -p.d }, true); this.b.setLinvel({ x: 0, y: 0, z: 0 }, true); }
    for (const q of this.props) { const a = q.b.linvel(), m = Math.hypot(a.x, a.y, a.z); if (!q.hit && m > 3.2) { q.hit = true; this.n.smash++; this.earn(2 * st.smash); const c = q.b.translation(); this.ev.push({ t: 'smash', x: c.x, y: c.y, d: -c.z, k: q.k, m }); } if (q.b.translation().y < 0.2 && !q.wet) { q.wet = true; q.b.setLinearDamping(4); q.b.setGravityScale(0.12, true); const c = q.b.translation(); this.ev.push({ t: 'plip', x: c.x, y: 0, d: -c.z }); } }
  }
  stream() {
    const { p, items, w } = this; while (this.a < items.length && items[this.a].d < p.d + 230) { const o = { ...items[this.a++] }; this.live.push(o); if (o.k === 'bridge') this.bridge(o); if (o.k === 'stack') this.stack(o); }
    this.live = this.live.filter(o => { if (o.d > p.d - 22 && !o.gone) return true; o.cols?.forEach(c => w.removeCollider(c, false)); return false; }); this.props = this.props.filter(q => { if (-q.b.translation().z > p.d - 22 && q.b.translation().y > -4) return true; w.removeRigidBody(q.b); return false; });
  }
  bridge(o) {
    const pts = []; for (const x of [-HALF, HALF]) for (const [a, y] of [[-3, 5.6], [-1.6, 7.2], [1.6, 7.2], [3, 5.6], [2, 5], [-2, 5]]) pts.push(x, y, a); o.cols = [this.w.createCollider(R.ColliderDesc.convexHull(new Float32Array(pts)).setTranslation(0, 0, -o.d).setRestitution(0.5).setFriction(0.1))];
    for (const s of [-1, 1]) o.cols.push(this.w.createCollider(R.ColliderDesc.cuboid(1.7, 3, 1.9).setTranslation(s * 9.2, 3, -o.d).setRestitution(0.5)));
  }
  stack(o) {
    const [A, B] = PROPS[this.L.r], put = (T, x, y, z) => { const [k, s, a, h = a] = T, H = s === 's' ? a : h, b = this.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(o.x + x, o.y + y + H, -o.d + z).setAdditionalMass(0.01)); this.w.createCollider((s === 'b' ? R.ColliderDesc.cuboid(a, a, a) : s === 's' ? R.ColliderDesc.ball(a) : R.ColliderDesc.cylinder(h, a)).setDensity(0.07).setFriction(0.7).setRestitution(0.2), b); b.sleep(); this.props.push({ b, k, s: a, h: H, hit: false }); return H * 2; };
    if (!o.on) o.cols = [this.w.createCollider(R.ColliderDesc.cuboid(2.3, 0.45, 1.7).setTranslation(o.x, o.y - 0.45, -o.d).setFriction(0.9).setCollisionGroups(0x00040001))];
    const a = A[2] * 2 + 0.04, h = (A[3] || A[2]) * 2, bh = (B[3] || B[2]) * 2, bw = B[2] * 2 + 0.08;
    if (o.v === 0) { for (let l = 0; l < 3; l++) for (let j = 0; j < 3 - l; j++) put(A, (j - (2 - l) / 2) * a, l * h, 0.3); for (const x of [-1.2, 0, 1.2]) put(B, x, 0, -1); }
    else if (o.v === 1) { for (const x of [-1.5, 0, 1.5]) { let y = 0; for (let l = 0; l < 2; l++) y += put(A, x, y, 0); put(B, x, y, 0); } }
    else { for (const x of [-1.5, -0.5, 0.5, 1.5]) for (const z of [-0.6, 0.6]) put(B, x * bw, 0, z); put(A, -bw / 2, bh + 0.01, 0); put(A, a * 0.75, bh + 0.01, 0); }
  }
  touch(px, py, pd) {
    const { p, v, st, n } = this, f = (top) => (py - RAD - top) / ((py - p.y) || 1e-6), B = st.belly;
    for (const o of this.live) {
      const dd = o.d - p.d; if (dd > 14) break; const P = !o.on && PAD[o.k];
      if (P && !o.used && v.y < 0 && py - RAD >= o.y - 0.5 && p.y - RAD <= o.y) { const t = clamp(f(o.y)), cx = lerp(px, p.x, t), cd = lerp(pd, p.d, t); if (Math.abs(cx - o.x) < P.rx + 0.7 && Math.abs(cd - o.d) < P.rd + 0.5 + v.d * 0.045) { const sl = this.slam; o.used = true; o.hit = this.t; p.y = o.y + RAD; v.y = Math.max(P.up * (sl ? 1.32 : 1), -v.y * P.e) * Math.sqrt(B); v.d = v.d * P.keep + P.push * (sl ? 2.2 : 1); this.slam = false; if (o.k === 'pad') this.flaps = Math.min(st.flaps, this.flaps + 1); this.emit('bounce', { k: o.k, slam: sl, id: o.id }); } }
      else if (o.k === 'sing' && !o.used && Math.abs(p.x - o.x) < 2.6 && p.y < 12 && o.d < p.d + 1.2 && o.d > pd - 2.2) { o.used = true; o.hit = this.t; n.sing++; v.y = Math.max(v.y, 0) * 0.3 + 19 * st.diva; v.d += 5 * st.diva; this.slam = false; this.emit('sing'); }
      else if (o.k === 'line' && !o.used && o.d < p.d && o.d >= pd && Math.abs(p.x - o.x) < o.w + 0.3 && Math.abs(p.y - o.y) < 2.1) { o.used = true; o.hit = this.t; n.line++; v.d += 13; v.y = Math.max(v.y, 0) * 0.3 + 10; this.slam = false; this.emit('line'); }
      else if (o.k === 'pal' && st.pal && !o.used && Math.abs(p.x - o.x) < 2.4 && Math.abs(p.y - o.y) < 2.8 && Math.abs(dd) < 1.5 + v.d * 0.03) { o.used = true; o.hit = this.t; n.pal++; v.d += st.pal; v.y = 13; this.slam = false; this.emit('pal'); }
      else if (o.k === 'coin' || o.k === 'crumb') { const q = Math.hypot(p.x - o.x, p.y - o.y, dd > 0 ? Math.max(0, dd - 0.5) : Math.min(0, o.d - pd)); if (q < st.mag + (o.k === 'crumb' ? BREAD : 0)) { o.gone = true; if (o.k === 'coin') { n.coins++; this.earn(1 + this.L.r); } else { n.eat += st.crumb; this.earn(1 + this.L.r); this.weight = Math.min(2.4, this.weight + st.bread * st.crumb); } this.ev.push({ t: o.k, x: o.x, y: o.y, d: o.d }); } }
      else if (o.k === 'gull' && !o.used) { const gx = o.x + Math.sin(this.t * 1.3 + o.ph) * 2, gy = o.y + Math.sin(this.t * 2.1 + o.ph) * 0.8; if (Math.hypot(p.x - gx, p.y - gy) < 1.9 && o.d < p.d + 1 && o.d > pd - 1) this.gull(o); }
      else if (o.k === 'bridge' && !o.used && p.d > o.d) { o.used = true; o.low = p.y < 5; if (o.low && v.d > 3) { n.under++; this.earn(8 + 4 * this.L.r); this.emit('under'); } }
      else if (o.k === 'gate' && !o.used && p.d > o.d) { o.used = true; o.hit = this.t; this.emit('gate'); }
      else if (o.k === 'cake' && !o.used && p.y - RAD < o.y && p.y > 0 && Math.hypot(p.x - o.x, p.d - o.d) < 6.2 + v.d * 0.02) { o.used = true; o.hit = this.t; this.landed = true; p.d = Math.min(p.d, o.d + 5); this.cy = o.y + RAD * 0.5; this.end('cake'); }
    }
    for (const j of this.junk) if (!j.used && Math.hypot(p.x - j.x, p.y - j.y, clamp(j.d - p.d, -1, 1) * 0 + (j.d > p.d ? j.d - p.d : j.d < pd ? pd - j.d : 0)) < 1.9) this.gull(j);
    // stone quays and water
    const q = Math.abs(p.x) > QUAY && p.y > 0.4, top = q ? 1.2 : 0; if (p.y - RAD <= top && v.y <= 0 && !this.done) {
      p.y = top + RAD; const im = -v.y; if (!q && this.save > 0) { this.save--; v.y = 17; v.d += 4; this.slam = false; this.emit('save'); this.put(); return; }
      if (v.d > (q ? 4 : 11)) { v.y = clamp(im * (q ? 0.42 : 0.4) * B, 4, 12); v.d *= (q ? 0.72 : 0.7 + 0.02 * (B - 1) * 12) * (this.slam ? 0.7 : 1); if (!q) n.skip++; this.emit(q ? 'thud' : 'skip', { f: im }); this.slam = false; } else this.end(q ? 'quay' : 'splash');
    }
    this.put();
  }
  gull(o) { const { v, st } = this, win = this.slam || this.hot > 0 || st.tough; o.used = true; o.hit = this.t; if (win) { this.n.gull++; this.earn(6 + 4 * this.L.r); v.y = Math.max(v.y, 0) + 11; this.slam = false; this.emit('gull', { win }); } else { v.d *= 0.78; v.y = Math.min(v.y, -3); this.emit('gull', { win }); } }
  fight() {
    const b = this.boss, { p, v } = this; if (b.hp <= 0) { b.y -= b.t * DT * 14; b.t += DT; b.d += 10 * DT; return; } b.t += DT; b.cool -= DT; b.hurt = Math.max(0, b.hurt - DT);
    const gap = b.d - p.d; if (b.d - p.d < 60) b.run = 1; const sp = b.run ? b.cool > 0 ? v.d + 34 : gap < 45 ? v.d * 0.62 + 4 : v.d * 0.4 : 0; b.d = Math.max(b.d + sp * DT, p.d - 6); if (gap < -3) { b.d = p.d + 55; b.cool = 0; }
    b.x = Math.sin(b.t * (0.9 + b.k * 0.12)) * 6.5; b.y = 5.2 + Math.sin(b.t * 1.9) * 2; b.thr -= DT; if (b.run && b.thr < 0 && gap > 14) { b.thr = 2.4 - b.k * 0.25; this.junk.push({ x: b.x, y: b.y, d: b.d, vy: 5, t: 0 }); this.emit('throw'); }
    for (const j of this.junk) { j.t += DT; j.vy -= 9 * DT; j.y = Math.max(1.2, j.y + j.vy * DT); } this.junk = this.junk.filter(j => j.d > p.d - 12 && j.t < 7);
    if (b.cool <= 0 && Math.hypot(p.x - b.x, p.y - b.y, clamp(gap, -2, 2) === gap ? 0 : gap) < 3.4) { const s = Math.hypot(v.d, v.y), dmg = Math.round(s * 0.55 * this.weight * (this.slam ? 1.6 : 1) * (this.hot > 0 ? 1.4 : 1)); b.hp -= dmg; this.n.dmg += dmg; b.cool = 1.1; b.hurt = 0.4; this.earn(dmg * 0.25); v.y = 17; v.d = v.d * 0.96 + 6; this.slam = false; this.flaps = Math.min(this.st.flaps, this.flaps + 1); this.emit('hurt', { dmg }); this.put(); if (b.hp <= 0) { b.t = 0; this.emit('ko'); } }
  }
  end(how) { this.done = how; this.v = { x: 0, y: 0, d: 0 }; this.earn(this.far * 0.12 * (1 + this.L.r * 0.25)); this.emit('end', { how }); }
  met(g) { const n = this.n; return g.t === 'far' ? this.far >= g.n : g.t === 'land' ? this.landed : g.t === 'boss' ? this.boss.hp <= 0 : n[g.t] >= g.n; }
  has(g) { return g.t === 'far' ? Math.floor(this.far) : g.t === 'land' ? +this.landed : g.t === 'boss' ? 0 : this.n[g.t]; }
  free() { this.w.free(); }
}
