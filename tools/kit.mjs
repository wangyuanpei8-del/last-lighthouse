// 硬表面工具箱：拼几何体 → 切细 → 逐顶点算遮蔽 → 精简
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { MeshoptSimplifier as MS } from 'meshoptimizer';
import { pack } from './sculpt.mjs';
const { sin, cos, abs, hypot, min } = Math, PI = Math.PI;
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z), V2 = (x, y) => new THREE.Vector2(x, y);
// 材质：颜色、金属度、粗糙度、自发光、磨损（磨损越大，漆面剥落或生锈越多）
export const m = (c, m, r, e = 0, w = 0) => ({ c, m, r, e, w });
export class Kit {
  list = [];
  add(g, mat, p, r, s) { const o = new THREE.Object3D(); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); o.updateMatrix(); this.list.push([g, mat, o.matrix.clone()]); return this; }
  put(k, p, r, s) { const o = new THREE.Object3D(); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); o.updateMatrix(); for (const [g, mt, x] of k.list) this.list.push([g, mt, o.matrix.clone().multiply(x)]); return this; }
  // 绕 y 轴排 n 个
  ring(n, f, off = 0) { for (let i = 0; i < n; i++) { const k = new Kit(); f(k, i); this.put(k, null, [0, off + i / n * PI * 2, 0]); } return this; }
}
export const box = (a, b, c, r = .03) => new RoundedBoxGeometry(a, b, c, 1, min(r, a / 2.01, b / 2.01, c / 2.01)), cyl = (r0, r1, h, n = 20, open = false) => new THREE.CylinderGeometry(r1, r0, h, n, 1, open), tor = (R, r, n = 40, k = 8, a = PI * 2) => new THREE.TorusGeometry(R, r, k, n, a).rotateX(PI / 2), ball = (r, n = 16) => new THREE.SphereGeometry(r, n, Math.round(n * .7));
export const lathe = (pts, n = 48) => new THREE.LatheGeometry((pts[0][1] > pts.at(-1)[1] ? [...pts].reverse() : pts).map(p => V2(...p)), n), curve = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), tube = (pts, r, n = 24, k = 7) => new THREE.TubeGeometry(curve(pts), n, r, k);
export const rod = (a, b, r, n = 8) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); g.translate(...A.add(B).multiplyScalar(.5).toArray()); return g; };
export const ext = (pts, d, b = .02) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -d / 2); };
// 弧形砖石：外沿倒角。r0 内径，r1/r2 上下外径
export function brick(r0, rb, rt, a0, a1, y0, y1, bev = .018, seg = 2) {
  const P = [], I = [], w = a1 - a0, ba = bev / rb, at = (r, a, y) => P.push(sin(a) * r, y, cos(a) * r) / 3 - 1, R = y => rb + (rt - rb) * (y - y0) / (y1 - y0), rows = [];
  const line = (r, ys, da) => { const o = []; for (let i = 0; i <= seg; i++) o.push(at(r(ys), a0 + da + (w - da * 2) * i / seg, ys)); return o; };
  const A = line(y => r0, y0, 0), B = line(y => R(y) - bev, y0, 0), C = line(R, y0 + bev, ba), D = line(R, y1 - bev, ba), E = line(y => R(y) - bev, y1, 0), F = line(y => r0, y1, 0); rows.push(A, B, C, D, E, F);
  for (let k = 0; k < 5; k++) for (let i = 0; i < seg; i++) { const a = rows[k][i], b = rows[k][i + 1], c = rows[k + 1][i + 1], d = rows[k + 1][i]; I.push(a, b, c, a, c, d); }
  for (const e of [0, seg]) { const [a, b, c, d, f, g] = rows.map(r => r[e]), q = [a, b, c, a, c, d, a, d, f, a, f, g]; if (e === 0) I.push(...q); else for (let i = 0; i < q.length; i += 3) I.push(q[i], q[i + 2], q[i + 1]); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); return mergeVertices(g, 1e-5);
}
function subdivide(g, L) {
  let P = Array.from(g.attributes.position.array), N = Array.from(g.attributes.normal.array), I = Array.from(g.index.array);
  for (let pass = 0; pass < 6; pass++) { const mid = new Map(), out = []; let n = 0; const d = (a, b) => hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]), get = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (mid.has(k)) return mid.get(k); const i = P.length / 3; for (let j = 0; j < 3; j++) P.push((P[a * 3 + j] + P[b * 3 + j]) / 2); const v = [0, 1, 2].map(j => N[a * 3 + j] + N[b * 3 + j]), l = hypot(...v) || 1; N.push(...v.map(q => q / l)); mid.set(k, i); return i; };
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], k = (d(a, b) > L) + (d(b, c) > L) * 2 + (d(c, a) > L) * 4; if (!k) { out.push(a, b, c); continue; } n++; const x = (k & 1) && get(a, b), y = (k & 2) && get(b, c), z = (k & 4) && get(c, a);
      if (k === 7) out.push(a, x, z, x, b, y, z, y, c, x, y, z); else if (k === 1) out.push(a, x, c, x, b, c); else if (k === 2) out.push(a, b, y, a, y, c); else if (k === 4) out.push(a, b, z, z, b, c); else if (k === 3) out.push(a, x, y, a, y, c, x, b, y); else if (k === 6) out.push(a, b, y, a, y, z, z, y, c); else out.push(a, x, z, x, b, c, x, c, z); }
    I = out; if (!n) break; }
  return { P: new Float32Array(P), N: new Float32Array(N), I };
}
export function bake(kit, { L = .4, far = .8, tol = .004, floor = null, extra = null } = {}) {
  const parts = kit.list.map(([g0, mt, mx]) => {
    let g = new THREE.BufferGeometry(); g.setAttribute('position', g0.attributes.position.clone()); g.setAttribute('normal', g0.attributes.normal.clone()); if (g0.index) g.setIndex(g0.index.clone()); g.applyMatrix4(mx); g = mergeVertices(g, 1e-5); if (mx.determinant() < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; }
    return { ...subdivide(g, L), mt };
  });
  const geo = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.P, 3)); g.setIndex(p.I); return g; }, all = parts.map(geo);
  if (extra) for (const [g0, , mx] of extra.list) { let g = new THREE.BufferGeometry(); g.setAttribute('position', g0.attributes.position.clone()); if (g0.index) g.setIndex(g0.index.clone()); g.applyMatrix4(mx); if (!g.index) g = mergeVertices(g, 1e-5); all.push(g); }
  if (floor !== null) all.push(mergeVertices(new THREE.PlaneGeometry(60, 60).rotateX(-PI / 2).translate(0, floor, 0)).clone()), all.at(-1).deleteAttribute('normal'), all.at(-1).deleteAttribute('uv');
  const bvh = new MeshBVH(mergeGeometries(all)), ray = new THREE.Ray(), dirs = Array.from({ length: 28 }, (_, i) => { const u = Math.sqrt(1 - (i + .5) / 28 * .97), a = i * 2.39996, r = Math.sqrt(1 - u * u); return [cos(a) * r, sin(a) * r, u]; }), n = V3(), t = V3(), b = V3(), d = V3();
  for (const p of parts) { const nv = p.P.length / 3; p.C = new Float32Array(nv * 4); p.M = new Float32Array(nv * 4); const c = p.mt.c, col = typeof c === 'function' ? c : () => [c >> 16 & 255, c >> 8 & 255, c & 255].map(v => v / 255);
    for (let i = 0; i < nv; i++) { n.fromArray(p.N, i * 3); t.set(abs(n.y) < .9 ? n.z : 0, abs(n.y) < .9 ? 0 : -n.z, abs(n.y) < .9 ? -n.x : n.y).normalize(); b.crossVectors(n, t); ray.origin.fromArray(p.P, i * 3).addScaledVector(n, .012); let s = 0;
      for (const [x, y, z] of dirs) { d.copy(t).multiplyScalar(x).addScaledVector(b, y).addScaledVector(n, z).normalize(); ray.direction.copy(d); const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, far); s += h ? (h.distance / far) ** 1.1 * .9 : 1; }
      p.C.set([...col(...p.P.subarray(i * 3, i * 3 + 3), n), s / dirs.length], i * 4); p.M.set([p.mt.m, p.mt.r, p.mt.e, p.mt.w], i * 4); }
    const A4 = new Float32Array(nv * 4); for (let i = 0; i < nv; i++) { A4.set(p.N.subarray(i * 3, i * 3 + 3), i * 4); A4[i * 4 + 3] = p.C[i * 4 + 3]; } [p.I] = MS.simplifyWithAttributes(new Uint32Array(p.I), p.P, 3, A4, 4, [.008, .008, .008, .05], null, 0, tol, ['ErrorAbsolute']); }
  return pack(parts);
}
