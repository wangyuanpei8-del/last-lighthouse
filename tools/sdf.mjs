// 数字雕塑工具：用有向距离场捏形状，再转成网格。形体之间能像黏土一样融合，法线和遮蔽也直接从距离场算。
const { sin, cos, abs, max, min, hypot, sqrt, PI } = Math;
export const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);

/* 基本形 */
export const sphere = r => (x, y, z) => hypot(x, y, z) - r;
export const ell = (a, b, c) => (x, y, z) => { const k = hypot(x / a, y / b, z / c), q = hypot(x / (a * a), y / (b * b), z / (c * c)); return q < 1e-9 ? -min(a, b, c) : k * (k - 1) / q; };
export const box = (a, b, c, r = 0) => (x, y, z) => { const p = abs(x) - a + r, q = abs(y) - b + r, s = abs(z) - c + r; return hypot(max(p, 0), max(q, 0), max(s, 0)) + min(max(p, q, s), 0) - r; };
export const torus = (R, r) => (x, y, z) => hypot(hypot(x, z) - R, y) - r;               // 躺平的环，轴是 y
export const cyl = (r, h, e = .01) => (x, y, z) => { const p = hypot(x, z) - r + e, q = abs(y) - h + e; return min(max(p, q), 0) + hypot(max(p, 0), max(q, 0)) - e; };
// 变粗细的管子：pts = [[x,y,z,r],...]，先做样条再按圆锥段拼
export function tube(pts, n = 24, flat = 1) {
  const P = [], N = pts.length - 1;
  for (let i = 0; i <= n; i++) { const t = i / n * N, k = min(N - 1, t | 0), u = t - k, a = pts[max(0, k - 1)], b = pts[k], c = pts[k + 1], d = pts[min(N, k + 2)]; P.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u))); }
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const p of P) for (let j = 0; j < 3; j++) { lo[j] = min(lo[j], p[j] - p[3]); hi[j] = max(hi[j], p[j] + p[3]); }
  return (x, y, z) => {
    const far = hypot(max(lo[0] - x, 0, x - hi[0]), max(lo[1] - y, 0, y - hi[1]), max(lo[2] - z, 0, z - hi[2])); if (far > .25) return far; // 离得远就不细算
    let m = 1e9; for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], h = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz + 1e-12)), d = hypot(px - dx * h, py - dy * h, (pz - dz * h) * flat) - mix(a[3], b[3], h); if (d < m) m = d; }
    return flat > 1 ? m / flat ** .5 : m;
  };
}
// 多边形（逆时针或顺时针均可）
export function poly(pts) { const n = pts.length; return (x, y) => { let d = 1e9, s = 1; for (let i = 0, j = n - 1; i < n; j = i++) { const a = pts[i], b = pts[j], ex = b[0] - a[0], ey = b[1] - a[1], wx = x - a[0], wy = y - a[1], h = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-12)), qx = wx - ex * h, qy = wy - ey * h; d = min(d, qx * qx + qy * qy); const c1 = y >= a[1], c2 = y < b[1], c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s; } return s * sqrt(d); }; }
export const spline2 = (pts, n = 40, closed = false) => { const N = closed ? pts.length : pts.length - 1, out = [], g = i => closed ? pts[(i + pts.length) % pts.length] : pts[clamp(i, 0, pts.length - 1)]; for (let i = 0; i < (closed ? n : n + 1); i++) { const t = i / n * N, k = min(N - 1, t | 0), u = t - k, [a, b, c, d] = [g(k - 1), g(k), g(k + 1), g(k + 2)]; out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3))); } return out; };
export const revolve = f => (x, y, z) => f(hypot(x, z), y);
export const extrude = (f, h, r = .01) => (x, y, z) => { const a = f(x, y) + r, b = abs(z) - h + r; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - r; };

/* 组合 */
export const U = (...f) => f.length === 1 ? f[0] : (x, y, z) => { let m = 1e9; for (let i = 0; i < f.length; i++) { const d = f[i](x, y, z); if (d < m) m = d; } return m; };
export const SU = (k, ...f) => (x, y, z) => { let m = f[0](x, y, z); for (let i = 1; i < f.length; i++) m = smin(m, f[i](x, y, z), k); return m; };
export const cut = (a, b, k = .01) => (x, y, z) => smax(a(x, y, z), -b(x, y, z), k);
export const isect = (a, b, k = .01) => (x, y, z) => smax(a(x, y, z), b(x, y, z), k);
export const grow = (f, r) => (x, y, z) => f(x, y, z) - r;
export const shell = (f, t) => (x, y, z) => abs(f(x, y, z)) - t;
export const half = (nx, ny, nz, d) => { const l = hypot(nx, ny, nz); return (x, y, z) => (x * nx + y * ny + z * nz) / l - d; };

/* 摆放：at(形, 位置, 旋转xyz, 缩放) */
export function at(f, p = [0, 0, 0], r, s = 1) {
  if (!r) return (x, y, z) => f((x - p[0]) / s, (y - p[1]) / s, (z - p[2]) / s) * s;
  const [a, b, c] = r, A = cos(a), B = sin(a), C = cos(b), D = sin(b), E = cos(c), F = sin(c); // 与 three 的 Euler XYZ 一致
  const m = [C * E, -C * F, D, A * F + B * E * D, A * E - B * F * D, -B * C, B * F - A * E * D, B * E + A * F * D, A * C];
  return (x, y, z) => { x = (x - p[0]) / s; y = (y - p[1]) / s; z = (z - p[2]) / s; return f(m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z) * s; };
}
export const mir = f => (x, y, z) => f(abs(x), y, z);   // 左右对称
export const pair = f => (x, y, z) => min(f(x, y, z), f(-x, y, z));
export const ringOf = (f, n, off = 0) => (x, y, z) => { const a = Math.atan2(x, z) - off, w = PI * 2 / n, k = a - w * Math.round(a / w), r = hypot(x, z); return f(r * sin(k), y, r * cos(k)); }; // 绕 y 轴重复，原件朝 +z
export const warp = (f, d) => (x, y, z) => f(x, y, z) - d(x, y, z);

/* 噪声与毛发纹理 */
const h3 = (x, y, z) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z); let r = 0; for (let i = 0; i < 8; i++) { const a = i & 1, b = i >> 1 & 1, c = i >> 2; r += h3(X + a, Y + b, Z + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); } return r; };
// 从 c 点向外梳的毛
export const fur = (c, amp = .012, n = 26) => (x, y, z) => { const a = x - c[0], b = y - c[1], d = z - c[2], l = hypot(a, b, d) || 1, t = Math.atan2(a, b), ph = Math.asin(clamp(d / l, -1, 1)); return amp * (noise(t * n / 2.4 + ph * 2, ph * 5, l * 9) - .5) * 2 + amp * .5 * sin(t * n + noise(t * 4, ph * 4, 1) * 6); };

/* ---------- 网格化：表面网 + 牛顿投影 ---------- */
export function mesher(f, lo, hi, h) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => i + nx * (j + ny * k);
  // 先粗扫，只有贴近表面的块才细算
  const B = 6, rad = h * B * .87 + h; for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = f(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h), far = abs(c) > rad * 2.2;
    for (let c2 = k; c2 < min(nz, k + B); c2++) for (let b = j; b < min(ny, j + B); b++) for (let a = i; a < min(nx, i + B); a++) V[id(a, b, c2)] = far ? c : f(lo[0] + a * h, lo[1] + b * h, lo[2] + c2 * h);
  }
  const vi = new Int32Array(V.length).fill(-1), P = [], I = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = []; let m = 0; for (let q = 0; q < 8; q++) { v[q] = V[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, c = 0; for (const [a, b] of E) { if ((v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); c++; }
    vi[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / c) * h, lo[1] + (j + y / c) * h, lo[2] + (k + z / c) * h);
  }
  const quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = V[id(i, j, k)] < 0;
    if (o !== V[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], o);
    if (o !== V[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], o);
    if (o !== V[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], o); }
  const e = h * .35, grad = (x, y, z) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l, l / (2 * e)]; };
  const N = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { let g; for (let s = 0; s < 3; s++) { g = grad(P[i], P[i + 1], P[i + 2]); const d = clamp(f(P[i], P[i + 1], P[i + 2]) / max(.5, g[3]), -h * .5, h * .5); P[i] -= g[0] * d; P[i + 1] -= g[1] * d; P[i + 2] -= g[2] * d; } N.set(g.slice(0, 3), i); }
  return { P: new Float32Array(P), N, I: new Uint32Array(I) };
}
