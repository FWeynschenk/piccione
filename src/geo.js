// Shapes. A Kit collects coloured parts and merges them into one geometry.
import * as THREE from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { clamp, rng } from './util.js';
const C = new THREE.Color(), D = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
export class Kit {
  constructor() { this.parts = []; this.off = new THREE.Matrix4(); }
  // c: colour, c2: colour at the top, m: surface [roughness, metal, glow, shimmer]
  add(g, c, { m = M_.gloss, c2, at = [0, 0, 0], r = [0, 0, 0], z = 1 } = {}) {
    if (!g.index) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); }
    const n = g.attributes.position.count, col = new Float32Array(n * 3), mm = new Float32Array(n * 4), p = g.attributes.position; let lo = 0, hi = 1;
    if (c2) { g.computeBoundingBox(); lo = g.boundingBox.min.y; hi = g.boundingBox.max.y; }
    const t = g.attributes.tint || (c === null && g.attributes.color), am = g.attributes.aM; for (let i = 0; i < n; i++) { if (t) C.setRGB(t.getX(i), t.getY(i), t.getZ(i)); else { C.set(c); if (c2) C.lerp(D.set(c2), (p.getY(i) - lo) / (hi - lo || 1)); } col.set([C.r, C.g, C.b], i * 3); mm.set(am ? [am.getX(i), am.getY(i), am.getZ(i), am.getW(i)] : m, i * 4); }
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal'].includes(a)) g.deleteAttribute(a);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aM', new THREE.BufferAttribute(mm, 4)); g.morphAttributes = {};
    M.compose(P.set(...at), Q.setFromEuler(E.set(...r)), Array.isArray(z) ? S.set(...z) : S.set(z, z, z)); g.applyMatrix4(M).applyMatrix4(this.off); this.parts.push(g); return this;
  }
  in(at, ry, z, fn) { const o = this.off.clone(); this.off.multiply(M.compose(P.set(...at), Q.setFromEuler(E.set(0, ry, 0)), S.set(z, z, z))); fn(this); this.off.copy(o); return this; }
  done() { const g = mergeGeometries(this.parts); g.computeBoundingSphere(); this.parts = []; return g; }
}
// surfaces
export const M_ = { gloss: [0.24, 0, 0, 0], lacquer: [0.08, 0, 0, 0], matte: [0.75, 0, 0, 0], soft: [0.5, 0, 0, 0], gold: [0.2, 1, 0, 0], glass: [0.04, 0.1, 0.12, 0], glow: [0.5, 0, 1, 0], bronze: [0.3, 0.85, 0, 0], marble: [0.16, 0, 0, 0], shimmer: [0.3, 0.1, 0, 1] };
export const v2 = (a) => a.map(p => new THREE.Vector2(p[0], p[1]));
export const ball = (r, d = 2) => new THREE.SphereGeometry(r, 6 + d * 4, 4 + d * 3);
export const cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
export const lathe = (p, n = 14, a = 0, b = Math.PI * 2) => new THREE.LatheGeometry(v2(p[0][1] > p.at(-1)[1] ? [...p].reverse() : p), n, a, b);
export const ring = (r, t, n = 18, m = 6) => new THREE.TorusGeometry(r, t, m, n);
// box with soft edges; bulge pushes the walls out in the middle
export function box(w, h, d, r = 0.06, bulge = 0) {
  const g = new THREE.BoxGeometry(1, 1, 1, 3, bulge ? 5 : 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H);
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], a = v.map((q, j) => { const big = Math.abs(q) > 0.45, s = Math.sign(q); return big ? s * H[j] : j === 1 && bulge ? q / 0.3 * (H[1] - r) : s * (H[j] - r); }), c = a.map((q, j) => clamp(q, -(H[j] - r), H[j] - r)), e = a.map((q, j) => q - c[j]), l = Math.hypot(...e) || 1;
    const b = bulge ? 1 + bulge * Math.cos(clamp(a[1] / H[1], -1, 1) * Math.PI / 2) : 1; p.setXYZ(i, (c[0] + e[0] / l * r) * b, c[1] + e[1] / l * r, (c[2] + e[2] / l * r) * b); n.setXYZ(i, e[0] / l, e[1] / l, e[2] / l);
  }
  return g;
}
// blob of leaves or rock
export function blob(r, seed = 1, rough = 0.16, d = 2) { const g = new THREE.IcosahedronGeometry(r, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i); const k = 1 + rough * (Math.sin(P.x / r * 3.1 + seed * 5) * Math.sin(P.y / r * 2.7 + seed * 3) + 0.6 * Math.sin(P.z / r * 4.3 + seed * 7)); p.setXYZ(i, P.x * k, P.y * k, P.z * k); } g.computeVertexNormals(); if (d > 1) { const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i).normalize(); S.fromBufferAttribute(n, i).lerp(P, 0.75).normalize(); n.setXYZ(i, S.x, S.y, S.z); } } return g; }
export function tube(pts, r, n = 12, m = 7) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, n, 1, m), p = g.attributes.position, N = g.attributes.normal; for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), k = typeof r === 'function' ? r(i / n) : r; for (let j = 0; j <= m; j++) { const q = i * (m + 1) + j; p.setXYZ(q, o.x + N.getX(q) * k, o.y + N.getY(q) * k, o.z + N.getZ(q) * k); } } return g; }
// surface over a grid, closed below, fn(u, v) -> [x, y, z], u and v from -1 to 1
export function sheet(fn, nu, nv, thick, tint) {
  const pos = [], idx = [], col = [], W = nu + 1; let acc = [];
  for (let s = 0; s < 2; s++) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv * 2 - 1, p = fn(u, v); pos.push(p[0], p[1] - s * thick, p[2]);  if (tint) { C.set(tint(u, v, s)); col.push(C.r, C.g, C.b); } }
  const T = W * (nv + 1), q = (a, b, c, d) => idx.push(a, b, c, c, b, d);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i; q(a, a + W, a + 1, a + W + 1); q(T + a, T + a + 1, T + a + W, T + a + W + 1); }
  for (let i = 0; i < nu; i++) { q(i + 1, T + i + 1, i, T + i); const a = nv * W + i; q(a, T + a, a + 1, T + a + 1); } for (let j = 0; j < nv; j++) { const a = j * W, b = a + nu; q(a, T + a, a + W, T + a + W); q(b + W, T + b + W, b, T + b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (tint) g.setAttribute('tint', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const flat = (s) => new THREE.ShapeGeometry(s, 10);
export const slab = (s, d) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
export { THREE, rng };

// Clay: blobs that melt together, turned into one smooth mesh.
// blob { e: centre, r: radii, q: turn, c, m, k: how much it melts } or { a, b, ra, rb } for a limb
const hyp = Math.hypot;
export function sculpt(blobs, { n = 34, paint } = {}) {
  const B = blobs.map(o => { const w = { k: 0.12, m: M_.gloss, ...o }; w.col = new THREE.Color(o.c); if (o.e) { w.inv = o.q ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.q)).invert().elements : null; const R = Math.max(...o.r); w.lo = o.e.map(v => v - R); w.hi = o.e.map(v => v + R); } else { w.rb ??= o.ra; const R = Math.max(o.ra, w.rb); w.lo = o.a.map((v, i) => Math.min(v, o.b[i]) - R); w.hi = o.a.map((v, i) => Math.max(v, o.b[i]) + R); } return w; });
  const one = (w, x, y, z) => { if (w.e) { x -= w.e[0]; y -= w.e[1]; z -= w.e[2]; if (w.inv) { const m = w.inv, X = m[0] * x + m[4] * y + m[8] * z, Y = m[1] * x + m[5] * y + m[9] * z; z = m[2] * x + m[6] * y + m[10] * z; x = X; y = Y; } const [a, b, c] = w.r, k0 = hyp(x / a, y / b, z / c), k1 = hyp(x / a / a, y / b / b, z / c / c); return k1 < 1e-6 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; } const ba = [w.b[0] - w.a[0], w.b[1] - w.a[1], w.b[2] - w.a[2]], pa = [x - w.a[0], y - w.a[1], z - w.a[2]], t = clamp((pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2]) / (ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2)); return hyp(pa[0] - ba[0] * t, pa[1] - ba[1] * t, pa[2] - ba[2] * t) - (w.ra + (w.rb - w.ra) * t); };
  const F = (x, y, z) => { let d = 9; for (const w of B) { const e = one(w, x, y, z), h = Math.max(w.k - Math.abs(d - e), 0) / w.k; d = Math.min(d, e) - h * h * w.k * 0.25; } return d; };
  const lo = [0, 1, 2].map(i => Math.min(...B.map(w => w.lo[i])) - 0.12), hi = [0, 1, 2].map(i => Math.max(...B.map(w => w.hi[i])) + 0.12), s = Math.max(...hi.map((v, i) => v - lo[i])) / n, N = hi.map((v, i) => Math.ceil((v - lo[i]) / s) + 1), [X, Y, Z] = N, f = new Float32Array(X * Y * Z), at = (i, j, k) => i + X * (j + Y * k);
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) f[at(i, j, k)] = F(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  const id = new Int32Array(X * Y * Z).fill(-1), pos = [], nor = [], col = [], mm = [], idx = [];
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0; for (const [a, b] of EDGE) { const A = f[at(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))], Bv = f[at(i + (b & 1), j + (b >> 1 & 1), k + (b >> 2))]; if (A < 0 === Bv < 0) continue; const t = A / (A - Bv); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++; } if (!c) continue;
    x = lo[0] + (i + x / c) * s; y = lo[1] + (j + y / c) * s; z = lo[2] + (k + z / c) * s; const h = s * 0.3; let gx, gy, gz; for (let u = 0; u < 2; u++) { gx = F(x + h, y, z) - F(x - h, y, z); gy = F(x, y + h, z) - F(x, y - h, z); gz = F(x, y, z + h) - F(x, y, z - h); const l = hyp(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (!u) { const d = clamp(F(x, y, z), -s, s); x -= gx * d; y -= gy * d; z -= gz * d; } }
    id[at(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(gx, gy, gz); let W = 0, r = 0, g = 0, b = 0; const m = [0, 0, 0, 0]; for (const w of B) { const q = Math.exp(-Math.max(one(w, x, y, z), -0.02) * 26 / (w.k * 8 + 0.3)); W += q; r += w.col.r * q; g += w.col.g * q; b += w.col.b * q; for (let u = 0; u < 4; u++) m[u] += w.m[u] * q; }
    const p = paint?.(x, y, z, gx, gy, gz); if (p) { C.set(p); col.push(C.r, C.g, C.b); } else col.push(r / W, g / W, b / W); mm.push(...m.map(v => v / W));
  }
  const quad = (a, b, c, d, fl) => fl ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c);
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const v = f[at(i, j, k)] < 0; if (v !== f[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], v); if (v !== f[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], v); if (v !== f[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], v); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(mm, 4)); g.setIndex(idx); return g;
}
const EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
