// 距离场 → 网格 → 精简 → 顶点颜色和遮蔽
import { MeshoptSimplifier as MS, MeshoptEncoder as ME } from 'meshoptimizer';
import { mesher, U, clamp } from './sdf.mjs';
await MS.ready; await ME.ready;
// 半球采样方向
const DIR = Array.from({ length: 22 }, (_, i) => { const u = 1 - (i + .5) / 22, r = Math.sqrt(1 - u * u), a = i * 2.39996; return [Math.cos(a) * r, Math.sin(a) * r, u]; });
export function aoSdf(f, p, n, R = .17) {
  const t = Math.abs(n[1]) < .9 ? [n[2], 0, -n[0]] : [0, -n[2], n[1]], l = Math.hypot(...t), T = t.map(v => v / l), B = [n[1] * T[2] - n[2] * T[1], n[2] * T[0] - n[0] * T[2], n[0] * T[1] - n[1] * T[0]]; let s = 0, w = 0;
  for (const [a, b, c] of DIR) { const d = [0, 1, 2].map(i => T[i] * a + B[i] * b + n[i] * c); let o = 1; for (const q of [.07, .2, .45, .9]) { const L = q * R, v = f(p[0] + d[0] * L + n[0] * .004, p[1] + d[1] * L + n[1] * .004, p[2] + d[2] * L + n[2] * .004); o = Math.min(o, clamp(v / (L * .45))); } s += o * c; w += c; }
  return s / w;
}
export function pack(parts) { // parts: {P,N,C(0..1 sRGB rgb+ao),M(metal,rough,emit,sheen),I}
  const nv = parts.reduce((a, p) => a + p.P.length / 3, 0), ni = parts.reduce((a, p) => a + p.I.length, 0), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 4), M = new Float32Array(nv * 4), I = new Uint32Array(ni); let v = 0, i = 0;
  for (const p of parts) { P.set(p.P, v * 3); N.set(p.N, v * 3); C.set(p.C, v * 4); M.set(p.M, v * 4); for (const k of p.I) I[i++] = k + v; v += p.P.length / 3; }
  const [remap, unique] = ME.reorderMesh(I, true, true); const re = (A, n) => { const o = new Float32Array(unique * n); for (let q = 0; q < nv; q++) if (remap[q] !== 0xffffffff) for (let j = 0; j < n; j++) o[remap[q] * n + j] = A[q * n + j]; return o; };
  return { P: re(P, 3), N: re(N, 3), C: re(C, 4), M: re(M, 4), I };
}
export function sculpt(parts, { h = .0125, tol = .002, box = .72, bb = [[-box, -box, -box], [box, box, box]], res = 1 } = {}) {
  const all = U(...parts.map(p => p.f)), done = [];
  for (const p of parts) {
    const lo = [9, 9, 9], hi = [-9, -9, -9], st = .03; for (let x = bb[0][0]; x <= bb[1][0]; x += st) for (let y = bb[0][1]; y <= bb[1][1]; y += st) for (let z = bb[0][2]; z <= bb[1][2]; z += st) if (p.f(x, y, z) < st * 1.1) [x, y, z].forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); });
    if (lo[0] > 8) { console.log('空部件'); continue; } const hh = (p.h || h) * res, m = mesher(p.f, lo.map(v => v - st - hh * 2), hi.map(v => v + st + hh * 2), hh), others = parts.filter(q => q !== p).map(q => q.f), inside = others.length ? U(...others) : () => 1, nv = m.P.length / 3;
    const hid = new Uint8Array(nv); for (let i = 0; i < nv; i++) hid[i] = inside(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]) < -hh * .9; let I = []; for (let i = 0; i < m.I.length; i += 3) if (!(hid[m.I[i]] && hid[m.I[i + 1]] && hid[m.I[i + 2]])) I.push(m.I[i], m.I[i + 1], m.I[i + 2]); I = new Uint32Array(I); if (!I.length) continue;
    [I] = MS.simplifyWithAttributes(I, m.P, 3, m.N, 3, [.02, .02, .02], null, p.t ? Math.min(I.length, p.t * 3) : 96, (p.t ? tol * 2.2 : tol) / Math.max(...hi.map((v, i) => v - lo[i])), ['LockBorder']);
    const used = new Set(I), C = new Float32Array(nv * 4), M = new Float32Array(nv * 4), hex = c => typeof c === 'function' ? c : (() => { const v = [c >> 16 & 255, c >> 8 & 255, c & 255].map(q => q / 255); return () => v; })(), cf = hex(p.c);
    for (const i of used) { const q = [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]], n = [m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2]]; C.set([...cf(...q), aoSdf(all, q, n)], i * 4); M.set([p.m, p.r, p.e || 0, p.s || 0], i * 4); }
    done.push({ P: m.P, N: m.N, C, M, I });
  }
  return pack(done);
}
