// The map: one long canal through four regions, a buoy per level.
import * as THREE from '../vendor/three.module.min.js';
import { Kit, M_, cyl, ring, ball } from './geo.js';
import * as X from './models.js';
import { strip, LEN } from './town.js';
import { Stage, Bird } from './world.js';
import { LEVELS } from './data.js';
import { damp, clamp } from './util.js';
export const spot = i => { const r = i >> 3; return { x: Math.sin(i * 1.05 + 0.4) * 4.6, z: -(i * 13 + r * 16) }; }; const END = spot(31).z;
export class MapView {
  constructor(gfx) {
    this.gfx = gfx; this.root = new THREE.Group(); gfx.scene.add(this.root); this.s = new Stage(this.root, gfx.mat); this.z = 0; this.tz = 0; this.sides = []; const s = this.s, disc = (c, rim) => () => new Kit().add(cyl(2.3, 2.5, 0.7, 28), c, { m: M_.lacquer, at: [0, 0.35, 0] }).add(ring(2.32, 0.2, 28), rim, { m: M_.gold, r: [Math.PI / 2, 0, 0], at: [0, 0.7, 0] }).add(cyl(1.75, 1.75, 0.1, 28), '#fff4e0', { m: M_.marble, at: [0, 0.72, 0] }).done();
    s.def('done', disc('#1fb5a0', '#ffc53d'), 32); s.def('next', disc('#e8264f', '#ffc53d'), 2); s.def('lock', disc('#8f86a8', '#c9c2d6'), 32); s.def('dotg', () => new Kit().add(ball(0.32, 1), '#ffc53d', { m: M_.gold }).done(), 150); s.def('dotw', () => new Kit().add(ball(0.26, 1), '#fff4e0', { m: M_.marble }).done(), 150); s.def('gondola', X.gondola, 8); s.def('barge', () => X.barge(), 8); for (let r = 0; r < 4; r++) { s.def('boss' + r, X.bosses[r], 1); s.def('bridge' + r, () => X.bridge(r), 1); }
    s.def('gwing', X.gullWing, 2); s.def('cake', X.cake, 8); this.bird = new Bird(gfx.mat); this.root.add(this.bird.g); this.bp = { ...spot(0) };
  }
  show(save, at) { this.save = save; this.at = at; this.root.visible = true; this.to(at); }
  to(i) { this.at = i; this.tz = spot(i).z; } scroll(dz) { this.tz = clamp(this.tz + dz, END, 0); this.z = this.tz; }
  region() { let r = 0; for (let i = 1; i < 4; i++) if (this.z < spot(i * 8).z + 14) r = i; return r; }
  update(dt, time) {
    const { s, gfx } = this, c = gfx.cam, wide = c.aspect > 1; this.z = damp(this.z, this.tz, 6, dt); gfx.look(this.region(), false); const z = this.z; c.position.set(0, wide ? 19 : 23, z + (wide ? 23 : 25)); c.lookAt(0, wide ? 1 : 0, z - (wide ? 8 : 7)); s.begin();
    for (const l of LEVELS) { const p = spot(l.i); if (Math.abs(p.z - z) > 90) continue; const open = this.save.open(l.i), done = this.save.star(l.i) & 1, y = Math.sin(time * 1.3 + l.i) * 0.1; s.push(done ? 'done' : open ? 'next' : 'lock', p.x, y, p.z, 0, 0, 0, l.n === 8 ? 1.35 : open && !done ? 1.1 + Math.sin(time * 4) * 0.04 : 1);
      if (l.n === 8 && !done) { s.push('boss' + l.r, p.x * 0.3 - 5.6 * Math.sign(p.x || 1), 2.4 + Math.abs(Math.sin(time * 2)) * 0.5, p.z - 1.5, 0, Math.PI + Math.sin(time) * 0.4, 0, 1); if (!l.r) for (const e of [-1, 1]) s.push('gwing', -5.6 * Math.sign(p.x || 1) + p.x * 0.3 + e * 0.9, 2.9 + Math.abs(Math.sin(time * 2)) * 0.5, p.z - 1.5, 0, 0, e * Math.sin(time * 5) * 0.5, 3 * e, 2.6, 2.2); }
      if (l.goal.t === 'land') s.push('cake', p.x > 0 ? p.x - 7.4 : p.x + 7.4, 0, p.z - 2, 0, 0.4, 0, 0.3); if (l.n % 3 === 2) s.push(l.i % 2 ? 'gondola' : 'barge', p.x > 0 ? -6.5 : 6.5, 0, p.z + 5 + Math.sin(time * 0.3 + l.i) * 3, 0, 0.1, 0, 0.6);
      if (l.i < 31) { const q = spot(l.i + 1); for (let j = 1; j < 5; j++) { const t = j / 5; s.push(done ? 'dotg' : 'dotw', p.x + (q.x - p.x) * t, 0.3 + Math.sin(time * 2 + j) * 0.05, p.z + (q.z - p.z) * t); } } if (l.n === 1 && l.r) s.push('bridge' + l.r, 0, -0.5, p.z + 15, 0, 0, 0, 0.95); }
    s.end(); const near = []; for (let r = 0; r < 4; r++) { const z0 = r ? spot(r * 8).z + 15 : 40, z1 = r < 3 ? spot(r * 8 + 8).z + 15 : END - 80, n = Math.ceil((z0 - z1) / LEN), w = (z0 - z1) / n; for (let j = 0; j < n; j++) { const a = z0 - j * w; if (a > z - 110 && a - w < z + 34) for (const e of [-1, 1]) near.push([r, (j * 2 + (e > 0 ? 1 : 0)) % 3, e, a, w / LEN]); } }
    near.forEach(([r, v, e, a, k], i) => { const m = this.sides[i] ||= this.side(); m.visible = true; m.geometry = (this.geo ||= {})[r + '' + v] ||= strip(r, v); m.rotation.y = -e * Math.PI / 2; m.scale.set(k, 0.62, 0.8); m.position.set(e * 10, 0, e > 0 ? a - LEN * k : a); }); for (let i = near.length; i < this.sides.length; i++) this.sides[i].visible = false;
    const p = spot(this.at), b = this.bp, dx = p.x - b.x, dz = p.z - b.z, l = Math.hypot(dx, dz), hop = l > 0.3; b.x = damp(b.x, p.x, 5, dt); b.z = damp(b.z, p.z, 5, dt); this.bird.pose(dt, { x: b.x, y: 1.85 + (hop ? Math.min(l, 6) * 0.5 : 0), z: b.z, air: hop, vy: 0, vd: 0, t: time }); this.bird.g.rotation.y = damp(this.bird.g.rotation.y, hop ? Math.atan2(-dx, -dz) : Math.PI - 0.5, 6, dt); return near.length;
  }
  side() { const m = new THREE.Mesh(undefined, this.gfx.mat); m.receiveShadow = true; m.castShadow = true; m.frustumCulled = false; this.root.add(m); return m; }
}
