// 丧尸：程序步态、受击、断肢、布娃娃倒地。所有骨头写进一张纹理，每个造型只画一次。
import * as THREE from 'three';
import { J, REST, BONES, NB, NJ } from './rig.js';
import { BONE, geos, scaleOf, material, skinDepth, boneTexture, LITE } from './assets.js';
import { H, SEA, props, shore } from './world.js';
const { sin, cos, abs, min, max, hypot, sqrt, atan2, PI } = Math, R = (a = 0, b = 1) => a + Math.random() * (b - a), lerp = (a, b, k) => a + (b - a) * k;
export const MAX = 170, CORPSES = LITE ? 26 : 44, KINDS = ['z0', 'z1', 'z2', 'z3', 'z4', 'g0'];
// 各种敌人：血量、速度、个头、抓一下掉多少血
export const TYPES = { walk: { hp: 5, sp: 1.15, size: 1.5, claw: 2 }, run: { hp: 3.5, sp: 2.5, size: 1.38, claw: 1.6, kind: 'z2' }, fat: { hp: 20, sp: .8, size: 1.85, claw: 5, kind: 'z3', wide: 1 }, boss: { hp: 230, sp: .72, size: 3.6, claw: 13, kind: 'z4', wide: 2 } };
const L = (a, b) => hypot(...REST[a].map((v, i) => v - REST[b][i])), LU = L(4, 6), LF = L(6, 8), LT = L(10, 12), LS = L(12, 14), LH = L(2, 3);
// 静止姿势下每根骨头的坐标系
const basis = (o, ax, ay, az, bx, by, bz, rx, ry, rz) => { let yx = bx - ax, yy = by - ay, yz = bz - az, l = 1 / (hypot(yx, yy, yz) || 1); yx *= l; yy *= l; yz *= l; let d = rx * yx + ry * yy + rz * yz, xx = rx - d * yx, xy = ry - d * yy, xz = rz - d * yz; l = hypot(xx, xy, xz); if (l < .02) { xx = yy; xy = -yx; xz = 0; l = hypot(xx, xy) || 1; } l = 1 / l; xx *= l; xy *= l; xz *= l; o[0] = xx; o[1] = xy; o[2] = xz; o[3] = yx; o[4] = yy; o[5] = yz; o[6] = xy * yz - xz * yy; o[7] = xz * yx - xx * yz; o[8] = xx * yy - xy * yx; return o; };
const RB = BONES.map(([a, b, r0, r1]) => basis(new Float32Array(9), ...REST[a], ...REST[b], ...REST[r1].map((v, i) => v - REST[r0][i]))), Q = new Float32Array(9);
// 布娃娃的连杆
const LINK = [[0, 1], [1, 2], [2, 3], [2, 4], [2, 5], [4, 5], [1, 4], [1, 5], [0, 4], [0, 5], [4, 6], [5, 7], [6, 8], [7, 9], [0, 10], [0, 11], [10, 11], [1, 10], [1, 11], [10, 12], [11, 13], [12, 14], [13, 15], [14, 16], [15, 17], [3, 4], [3, 5], [12, 16], [13, 17]].map(([a, b]) => [a, b, L(a, b)]);
const LOOSE = [[3, 1, .5], [6, 1, .2], [7, 1, .2], [12, 1, .42], [13, 1, .42], [12, 13, .12], [8, 4, .3], [9, 5, .3], [14, 10, .4], [15, 11, .4]]; // 不许折得太近
const RADI = [.13, .13, .07, .09, .07, .07, .045, .045, .03, .03, .1, .1, .06, .06, .045, .045, .025, .025];
export const LIMB = { head: 1 << 2, armL: 1 << 3 | 1 << 5, armR: 1 << 4 | 1 << 6, foreL: 1 << 5, foreR: 1 << 6, legL: 1 << 9 | 1 << 11, legR: 1 << 10 | 1 << 12 };
const ALL = (1 << NB) - 1;

export class Horde {
  constructor(scene) {
    this.tex = boneTexture(MAX); this.list = []; this.free = Array.from({ length: MAX }, (_, i) => MAX - 1 - i); this.mesh = {}; this.guards = [];
    for (const k of KINDS) { const g = new THREE.InstancedBufferGeometry(), s = geos[k]; for (const a in s.attributes) g.setAttribute(a, s.attributes[a]); g.setIndex(s.index); const at = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aInst', at); g.instanceCount = 0;
      const m = new THREE.Mesh(g, material({ skin: true, scale: scaleOf[k], freq: 3, det: .9, crew: k === 'g0' })); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 2; scene.add(m); this.mesh[k] = m; const gl = new THREE.InstancedBufferGeometry(); for (const a in g.attributes) gl.setAttribute(a, g.attributes[a]); gl.setIndex(s.userData.lod[1]); const x = new THREE.Mesh(gl, this.xray(scaleOf[k])); x.customDepthMaterial = skinDepth(scaleOf[k]); x.castShadow = true; x.frustumCulled = false; x.renderOrder = 1; scene.add(x); m.userData.x = x; }
  }
  // 被塔挡住的丧尸，透出一层暗红轮廓
  xray(scale) { const m = new THREE.MeshBasicMaterial({ color: 0x5c1c0c, blending: THREE.AdditiveBlending, depthWrite: false, depthFunc: THREE.GreaterDepth }); m.onBeforeCompile = s => { s.uniforms.tBone = { value: this.tex }; s.uniforms.uS = { value: scale }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uS;varying vec3 vX,vXN;' + BONE).replace('#include <begin_vertex>', 'mat4 sk=skinM();vec3 transformed=(sk*vec4(position*uS,1.)).xyz;vX=transformed;vXN=normalMatrix*mat3(sk)*normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vX,vXN;').replace('#include <color_fragment>', 'if(length(vX.xz)>13.||vX.y<.55||gl_FrontFacing==false)discard;diffuseColor.rgb*=.35+1.4*pow(1.-abs(normalize(vXN).z),2.);'); }; m.customProgramCacheKey = () => 'xr'; return m; }
  spawn(o) { if (!this.free.length) { const i = this.list.findIndex(z => z.state === 'rag'); if (i < 0) return null; this.drop(i); } const z = { row: this.free.pop(), P: new Float32Array(NJ * 3), O: null, mask: 0, flash: 0, t: 0, tint: R(), kind: KINDS[Math.floor(R(0, 3))], ...o }; this.list.push(z); return z; }
  far(on) { if (on === this.isFar) return; this.isFar = on; for (const k of KINDS) this.mesh[k].geometry.setIndex(on ? geos[k].userData.lod['z0z1z2'.includes(k) ? 1 : 0] : geos[k].index); } // 拉远用中模，拉近用细模
  guard(x, z, o) { return this.spawn({ state: 'guard', kind: 'g0', x, z, h: atan2(x, z), want: atan2(x, z), size: 1.5, ph: 0, kick: 0, pit: 0, cd: R(0, 1), eye: 0, ...o }); }
  walker(a, type, hpK, spK) { const T = TYPES[type], r = shore(a) + 3.2 + R(0, 1.5), hp = T.hp * hpK, o = T.kind ? { kind: T.kind } : {}; return this.spawn({ ...o, type, T, state: 'walk', x: sin(a) * r, z: cos(a) * r, h: a + PI, hp, max: hp, sp: T.sp * spK * R(.85, 1.15), ph: R(0, 6), lean: R(.12, .42), limp: R(0, .5), reach: [R(.3, 1.45), R(.1, 1.3)], roll: R(-.3, .3), size: T.size * R(.95, 1.06), stag: 0, push: 0, slow: 1, lit: 0, atk: 0 }); }
  drop(i) { const z = this.list[i]; this.free.push(z.row); this.list.splice(i, 1); }
  clear() { this.guards = []; while (this.list.length) this.drop(0); }
  /* 走路姿势：先摆关节，再由关节求骨头 */
  pose(z, dt) {
    const p = z.P, s = z.size, att = z.atk, ph = z.ph, sn = sin(ph), cs = cos(ph), run = z.type === 'run' ? 1 : 0, st = (.2 + run * .12), ch = cos(z.h), sh = sin(z.h), gy = H(z.x, z.z);
    const put = (j, x, y, w) => { p[j * 3] = z.x + (x * ch + w * sh) * s; p[j * 3 + 1] = gy + y * s; p[j * 3 + 2] = z.z + (-x * sh + w * ch) * s; };
    const lean = z.lean + run * .25 + att * .15 - z.stag * .75, bob = abs(cs) * .035, hx = sn * .035, hy = .875 + bob - z.limp * .04 * max(0, sn), tw = sn * .16;
    put(0, hx, hy, 0); const a1 = lean * .45, wx = hx + sin(z.roll * .3) * .2, wy = hy + cos(a1) * .2, wz = sin(a1) * .2; put(1, wx, wy, wz); const a2 = lean, b2 = z.roll * .35 + sn * .06, nx = wx + sin(b2) * .35, ny = wy + cos(a2) * cos(b2) * .35, nz = wz + sin(a2) * .35; put(2, nx, ny, nz);
    const a3 = lean * .35 - .15 + .1 * sin(z.t * 1.7 + z.ph) - att * .2, b3 = z.roll + .13 * sin(z.t * 1.3 + z.tint * 9); put(3, nx + sin(b3) * LH, ny + cos(a3) * cos(b3) * LH, nz + sin(a3) * LH + .02);
    for (const q of [0, 1]) { const m = q ? -1 : 1, sx = nx + m * .19 * cos(tw), sy = ny - .08 * cos(a2) + sin(b2) * -m * .1, sz = nz - .08 * sin(a2) - m * .19 * sin(tw); put(4 + q, sx, sy, sz);
      const swing = att ? sin(z.t * 6.5 + q * 2.2) : 0, r = att ? 1.75 + swing * .75 : z.reach[q] + sin(ph + q * PI) * .22 + .08 * sin(z.t * 2.1 + q), sp = .16 + .1 * sin(z.t + q * 2), ex = sx + m * sin(sp) * LU, ey = sy - cos(r) * cos(sp) * LU, ez = sz + sin(r) * cos(sp) * LU; put(6 + q, ex, ey, ez); const f = r + (att ? .35 - swing * .3 : .42 + .12 * sin(z.t * 1.6 + q * 3)); put(8 + q, ex - m * .06 * LF, ey - cos(f) * LF, ez + sin(f) * LF);
      const f1 = ph + q * PI, fz = cos(f1) * st - .02, lift = max(0, -sin(f1)) * (q ? .13 : .13 - z.limp * .1), px = hx + m * .1, py = hy - .02; put(10 + q, px, py, 0); const ax = m * .12, ay = .09 + lift; let dx = ax - px, dy = ay - py, dz = fz - .03, d = hypot(dx, dy, dz); const D = min(d, LT + LS - .004); dx *= D / d; dy *= D / d; dz *= D / d; const A = (LT * LT - LS * LS + D * D) / (2 * D), h = sqrt(max(0, LT * LT - A * A)), ux = dx / D, uy = dy / D, uz = dz / D; let kz = 1 - uz * uz, ky = -uy * uz, kx = -ux * uz, kl = hypot(kx, ky, kz) || 1; put(12 + q, px + ux * A + kx / kl * h, py + uy * A + ky / kl * h, uz * A + kz / kl * h); const fx = px + dx, fy = py + dy, tp = lift * 1.8; put(14 + q, fx, fy, dz); put(16 + q, fx + m * .02, fy - .055 - tp * .1, dz + .18); }
  }
  /* 守卫：端枪站立 */
  aimPose(z) {
    const p = z.P, s = z.size, ch = cos(z.h), sh = sin(z.h), gy = H(z.x, z.z), br = .008 * sin(z.t * 2 + z.x), put = (j, x, y, w) => { p[j * 3] = z.x + (x * ch + w * sh) * s; p[j * 3 + 1] = gy + y * s; p[j * 3 + 2] = z.z + (-x * sh + w * ch) * s; }, kb = -z.kick * .05, sp = sin(z.pit), cp = cos(z.pit);
    put(0, 0, .9, -.02); put(1, 0, 1.1, 0); put(2, 0, 1.445 + br, .06 + kb); put(3, -.03, 1.445 + LH * .97, .1 + kb);
    const S = [[.17, 1.365 + br, .1 + kb], [-.17, 1.365 + br, -.02 + kb]], G = z.hold === 1 ? [[.3, 1.16 + br, .42], [-.2, .92, .1]] : z.hold === 2 ? [[.15, 1.02 + br, .36], [-.15, 1.02 + br, .36]] : [[.0, 1.33 - .5 * sp, .02 + .5 * cp + kb], [-.09, 1.33 - .16 * sp, .02 + .24 * cp + kb]]; z.gx = z.hold === 1 ? .3 : z.hold === 2 ? 0 : -.06; z.gy = z.hold === 1 ? 1.2 + br : z.hold === 2 ? 1.02 + br : 1.36 + br; z.gz = z.hold === 1 ? .46 : z.hold === 2 ? .4 : .12 + kb;
    for (const q of [0, 1]) { put(4 + q, ...S[q]); const a = S[q], g = G[q], dx = g[0] - a[0], dy = g[1] - a[1], dz = g[2] - a[2], d = min(LU + LF - .01, max(.18, hypot(dx, dy, dz))), l = hypot(dx, dy, dz), A = (LU * LU - LF * LF + d * d) / (2 * d), h = sqrt(max(0, LU * LU - A * A)), ux = dx / l, uy = dy / l, uz = dz / l, bx = q ? -.75 : .45, by = -.8, k = bx * ux + by * uy; let nx = bx - k * ux, ny = by - k * uy, nz = -k * uz; const n = hypot(nx, ny, nz); put(6 + q, a[0] + ux * A + nx / n * h, a[1] + uy * A + ny / n * h, a[2] + uz * A + nz / n * h); put(8 + q, a[0] + ux * d, a[1] + uy * d, a[2] + uz * d);
      const m = q ? -1 : 1, f = q ? -.16 : .16; put(10 + q, m * .1, .88, -.02); put(12 + q, m * .125, .48, f * .5 + .05); put(14 + q, m * .14, .09, f - .03); put(16 + q, m * .17, .035, f + .15); }
  }
  /* 倒地：关节当质点，连杆当骨头 */
  ragdoll(z, ix, iy, iz, spin = 1) { const v = z.V; z.state = 'rag'; z.t = 0; z.O = z.O || new Float32Array(z.P); for (let j = 0; j < NJ; j++) { const k = (z.P[j * 3 + 1] - H(z.x, z.z)) / 1.6 * spin; z.O[j * 3] = z.P[j * 3] - (ix * k + R(-.4, .4) + (v ? v[0] : 0)) / 60; z.O[j * 3 + 1] = z.P[j * 3 + 1] - (iy * (.4 + k * .6) + R(-.3, .3)) / 60; z.O[j * 3 + 2] = z.P[j * 3 + 2] - (iz * k + R(-.4, .4) + (v ? v[2] : 0)) / 60; } }
  solve(z) { // 固定 60 步
    const p = z.P, o = z.O; let mv = 0;
    for (let j = 0; j < NJ; j++) { const a = j * 3, x = p[a], y = p[a + 1], w = p[a + 2], sub = y < SEA ? .86 : .992, vx = (x - o[a]) * sub, vy = (y - o[a + 1]) * sub, vz = (w - o[a + 2]) * sub; o[a] = x; o[a + 1] = y; o[a + 2] = w; p[a] = x + vx; p[a + 1] = y + vy - (y < SEA ? .0006 : .0038); p[a + 2] = w + vz; mv += abs(vx) + abs(vy) + abs(vz); }
    for (let it = 0; it < 5; it++) { for (const [a, b, l] of LINK) { const i = a * 3, k = b * 3, dx = p[k] - p[i], dy = p[k + 1] - p[i + 1], dz = p[k + 2] - p[i + 2], d = hypot(dx, dy, dz) || 1e-4, f = (d - l * z.size) / d * .5; p[i] += dx * f; p[i + 1] += dy * f; p[i + 2] += dz * f; p[k] -= dx * f; p[k + 1] -= dy * f; p[k + 2] -= dz * f; }
      for (const [a, b, l] of LOOSE) { const i = a * 3, k = b * 3, dx = p[k] - p[i], dy = p[k + 1] - p[i + 1], dz = p[k + 2] - p[i + 2], d = hypot(dx, dy, dz) || 1e-4; if (d < l) { const f = (d - l) / d * .3; p[i] += dx * f; p[i + 1] += dy * f; p[i + 2] += dz * f; p[k] -= dx * f; p[k + 1] -= dy * f; p[k + 2] -= dz * f; } }
      for (let j = 0; j < NJ; j++) { const a = j * 3, g = H(p[a], p[a + 2]) + RADI[j] * .85; if (p[a + 1] < g) { p[a + 1] = g; o[a] += (p[a] - o[a]) * .35; o[a + 2] += (p[a + 2] - o[a + 2]) * .35; if (o[a + 1] < g - .004) o[a + 1] = g; } const r = hypot(p[a], p[a + 2]); if (r < 2.35 && r > .01 && p[a + 1] < 6) { const f = 2.35 / (r || 1); p[a] *= f; p[a + 2] *= f; } } }
    return mv;
  }
  write(z) {
    const d = this.tex.image.data, p = z.P, base = z.row * NB * 12, s = z.size;
    for (let b = 0; b < NB; b++) { const [a, e, r0, r1] = BONES[b], i = a * 3, k = e * 3, o = base + b * 12;
      if (z.mask >> b & 1) { let c = b; if (z.gib) { c = z.root; } else while (BONES[c][4] >= 0 && z.mask >> BONES[c][4] & 1) c = BONES[c][4]; const q = BONES[c][0] * 3; for (let n = 0; n < 3; n++) { d[o + n * 4] = d[o + n * 4 + 1] = d[o + n * 4 + 2] = 0; d[o + n * 4 + 3] = p[q + n]; } continue; }
      const u = r0 * 3, v = r1 * 3; basis(Q, p[i], p[i + 1], p[i + 2], p[k], p[k + 1], p[k + 2], p[v] - p[u], p[v + 1] - p[u + 1], p[v + 2] - p[u + 2]); const B = RB[b], c = REST[a];
      for (let n = 0; n < 3; n++) { const X = (Q[n] * B[0] + Q[3 + n] * B[3] + Q[6 + n] * B[6]) * s, Y = (Q[n] * B[1] + Q[3 + n] * B[4] + Q[6 + n] * B[7]) * s, Z = (Q[n] * B[2] + Q[3 + n] * B[5] + Q[6 + n] * B[8]) * s, w = o + n * 4; d[w] = X; d[w + 1] = Y; d[w + 2] = Z; d[w + 3] = p[i + n] - X * c[0] - Y * c[1] - Z * c[2]; } }
  }
  // 把一截肢体单独变成一个小布娃娃
  sever(z, part, ix, iy, iz) { const m = LIMB[part]; if (z.mask & m) return null; z.mask |= m; const g = this.spawn({ state: 'rag', gib: true, x: z.x, z: z.z, h: z.h, size: z.size, kind: z.kind, tint: z.tint, mask: ALL & ~m, root: Math.log2(m & -m) | 0 }); if (!g) return null; g.P.set(z.P); this.ragdoll(g, ix, iy, iz, 1.4); return g; }
  update(dt, W) {
    this.acc = min(.06, (this.acc || 0) + dt); const n = Math.floor(this.acc * 60); this.acc -= n / 60;
    for (let i = this.list.length - 1; i >= 0; i--) { const z = this.list[i]; z.t += dt; z.flash = max(0, z.flash - dt * 7);
      if (z.state === 'walk') { const wd = z.T.wide || 0; let gx = 0, gz = 0, reach = 3.15 + wd * .35; z.foe = null; for (const g of this.guards) if (g.state === 'guard') { const q = hypot(g.x - z.x, g.z - z.z); if (q < 3.2) { gx = g.x; gz = g.z; reach = 1.25 + wd * .45; z.foe = g; break; } } const d = hypot(z.x - gx, z.z - gz), at = d < reach; z.atk += ((at ? 1 : 0) - z.atk) * min(1, dt * 6); z.stag *= Math.exp(-dt * 5); z.slow += ((z.lit ? (wd > 1 ? .75 : z.type === 'run' ? .5 : .45) : 1) - z.slow) * min(1, dt * 6); const wade = z.t < 3 ? .75 : 1, sp = z.sp * z.slow * wade * (1 - min(.95, z.stag * 1.6)) * (at ? 0 : 1);
        if (d < (z.near ?? 99) - .4 || at) { z.near = d; z.idle = 0; } else z.idle = (z.idle || 0) + dt * z.slow; if (z.idle > 3.5) { z.ghost = 2.5; z.idle = 0; z.near = d; } z.ghost = max(0, (z.ghost || 0) - dt); let tx = (gx - z.x) / d, tz = (gz - z.z) / d; if (!z.ghost) for (const [px, pz, pr] of props) { const dx = z.x - px, dz = z.z - pz, q = hypot(dx, dz), m = pr + .75; if (q < m && dx * tx + dz * tz < .15) { const s = dx * tz - dz * tx > 0 ? 1 : -1, k = (m - q) / .75 * 1.5; tx += (tz * s * .9 + dx / q * .7) * k; tz += (-tx * s * .9 + dz / q * .7) * k; } }
        for (const o of this.list) if (o !== z && o.state === 'walk') { const dx = z.x - o.x, dz = z.z - o.z, q = dx * dx + dz * dz, m = 1.0 + (wd + (o.T.wide || 0)) * .4; if (q < m * m && q > 1e-5) { const l = sqrt(q), k = (m - l) * 1.4 * (wd > (o.T.wide || 0) ? .3 : 1); tx += dx / l * k; tz += dz / l * k; if (at) { z.x += dx / l * k * dt; z.z += dz / l * k * dt; } } }
        const want = atan2(tx, tz); let dh = ((want - z.h + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; z.h += dh * min(1, dt * 3.5); z.x += sin(z.h) * sp * dt - sin(z.h) * z.push * dt; z.z += cos(z.h) * sp * dt - cos(z.h) * z.push * dt; z.push *= Math.exp(-dt * 7); { const r = hypot(z.x, z.z); if (r < 2.8 + wd * .3) { const f = (2.8 + wd * .3) / r; z.x *= f; z.z *= f; } } z.ph += dt * (at ? 1.2 : sp / (z.size * (z.type === 'run' ? .32 : .2)) * .95); this.pose(z, dt); if (at) W.onClaw(z, dt); this.write(z);
      } else if (z.state === 'guard') { let dh = ((z.want - z.h + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; z.h += dh * min(1, dt * 8); z.off = abs(dh); z.kick *= Math.exp(-dt * 12); this.aimPose(z); this.write(z);
      } else { if (!z.still) { for (let k = 0; k < n; k++) z.mv = this.solve(z); if (n && ((z.t > 1.5 && z.mv < .012) || z.t > 6)) { z.still = true; z.t = 0; } this.write(z); } else if (z.t > (z.gib ? 5 : 9)) { for (let j = 0; j < NJ; j++) z.P[j * 3 + 1] -= dt * .12; this.write(z); if (z.t > (z.gib ? 8 : 13)) { this.drop(i); continue; } } }
    }
    let dead = 0; for (let i = this.list.length - 1; i >= 0; i--) { const z = this.list[i]; if (z.state === 'rag' && ++dead > CORPSES && z.still && z.t < 9) z.t = z.gib ? 5 : 9; }
    const cnt = {}; for (const k of KINDS) cnt[k] = 0; for (const z of this.list) { const a = this.mesh[z.kind].geometry.attributes.aInst.array, i = cnt[z.kind]++ * 4; a[i] = z.row; a[i + 1] = z.tint; a[i + 2] = z.flash; a[i + 3] = z.eye = z.state === 'walk' ? 1 : max(0, (z.eye ?? 1) - dt * 1.5); } for (const k of KINDS) { const g = this.mesh[k].geometry; g.instanceCount = this.mesh[k].userData.x.geometry.instanceCount = cnt[k]; this.mesh[k].visible = this.mesh[k].userData.x.visible = cnt[k] > 0; g.attributes.aInst.needsUpdate = true; } this.tex.needsUpdate = true;
  }
}
