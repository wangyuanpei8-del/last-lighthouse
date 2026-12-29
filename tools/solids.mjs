// 灯塔、双联机枪、灯室、沉船和岛上杂物。单位是米，塔心在原点。
import * as THREE from 'three';
import { Kit, m, box, cyl, tor, ball, lathe, tube, rod, ext, brick, bake, V3, V2 } from './kit.mjs';
import { sculpt } from './sculpt.mjs';
import * as D from './sdf.mjs';
const { sin, cos, abs, max, min, hypot } = Math, PI = Math.PI;
let seed = 7; const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed - 1) / 2147483646 * (b - a); };
const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => v / 255), mc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * min(1, max(0, k)));
const jit = (h, k = .12) => { const d = 1 + R(-k, k), w = R(-.02, .02), c = hex(h); return () => [c[0] * d + w, c[1] * d, c[2] * d - w].map(v => min(1, max(0, v))); };
const IRON = m(0x2b2f33, .85, .5, 0, .45), DARKI = m(0x17191b, .8, .55, 0, .3), STEEL = m(0x8d969c, 1, .32, 0, .22), BRASS = m(0xc2923c, 1, .28, 0, .12), COPPER = m(0x3f7d6c, .55, .5, 0, .5), RUST = m(0x7a3d1c, .5, .8, 0, .7), WHITE = 0xd9d4c4, RED = 0x9c2a20, WARM = m(0xffb45a, 0, .4, 1), RUBBER = m(0x121314, 0, .7), GUN = m(0x3a4145, .9, .36, 0, .2), OLIVE = m(0x4b5236, .3, .55, 0, .4);
const WOOD = () => m(jit(0x5f4a34, .22), 0, .82), OLDW = () => m(jit(0x6d665a, .2), 0, .85);
export const shaftR = y => 1.62 - (y - .9) * .088 + .1 * max(0, 1 - (y - .9) / .8) ** 2; // 塔身半径

function plank(w, h, d) { return box(w * R(.93, 1), h, d * R(.9, 1), .012); }
function tower() {
  const k = new Kit();
  // 地基：四圈毛石
  for (const [y0, y1, r, n] of [[-.25, .22, 2.42, 26], [.22, .5, 2.2, 24], [.5, .9, 1.98, 22]]) for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + y0, w = PI * 2 / n; k.add(brick(1.3, r + R(-.05, .05), r + R(-.06, .03), a + .012, a + w - .012, y0 + .01, y1 - R(.0, .025), .045), m(jit(0x7d7a72, .2), 0, .78, 0, .12)); }
  // 塔身：一块块砖，红白相间，门窗处留空
  const H0 = .9, H1 = 6.0, rows = 27, dh = (H1 - H0) / rows; k.add(lathe([[1.2, H0], [.86, H1]], 40), m(0x3a342e, 0, .95));
  const open = (a, y) => { a = ((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; return (abs(a) < .27 && y < 2.35) || [[2.2, 2.9], [-1.5, 3.6], [.35, 4.35], [2.9, 4.9]].some(([w, wy]) => abs(((a - w + PI * 3) % (2 * PI)) - PI) < .17 && abs(y - wy) < .36); };
  for (let j = 0; j < rows; j++) { const y0 = H0 + j * dh, y1 = y0 + dh, n = Math.round(PI * 2 * shaftR(y0) / .36), red = [[0, 4], [10, 15], [21, 26]].some(([a, b]) => j >= a && j <= b);
    for (let i = 0; i < n; i++) { const w = PI * 2 / n, a = (i + (j % 2) * .5) * w; if (open(a + w / 2, (y0 + y1) / 2)) continue; const o = R() < .1 ? R(-.03, .02) : R(-.008, .008); if (R() < .012) continue; k.add(brick(.95, shaftR(y0) + o, shaftR(y1) + o, a + .006, a + w - .006, y0 + .005, y1 - .005, .014, 2), m(jit(red ? RED : WHITE, .07), 0, red ? .5 : .55, 0, R() < .12 ? .75 : .42)); } }
  // 门：石框、木板、铁箍、门灯
  const zd = shaftR(1.4); { const d = new Kit(); for (let i = 0; i < 5; i++) d.add(plank(.158, 1.32, .07), WOOD(), [(i - 2) * .162, 1.6, zd - .13]); for (const y of [1.2, 1.95]) { d.add(box(.8, .085, .03, .01), IRON, [0, y, zd - .08]); for (let i = 0; i < 5; i++) d.add(ball(.02, 8), STEEL, [(i - 2) * .16, y, zd - .06]); } d.add(tor(.055, .013, 18, 6), BRASS, [.27, 1.55, zd - .07], [PI / 2, 0, 0]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) d.add(box(.17 + (i % 2) * .05, .32, .34, .03), m(jit(0x8a857a, .12), 0, .75, 0, .1), [s * .48, 1.07 + i * .33, zd - .06]); for (let i = -2; i <= 2; i++) d.add(box(.21, .27, .36, .03), m(jit(0x8a857a, .12), 0, .75, 0, .1), [i * .2, 2.4 - abs(i) * .035, zd - .05], [0, 0, -i * .14]);
    // 台阶
    for (let i = 0; i < 4; i++) d.add(box(1.35 + i * .12, .24, .42, .035), m(jit(0x77746c, .12), 0, .8, 0, .1), [R(-.02, .02), .77 - i * .235, 1.98 + i * .31]);
    // 门灯
    d.add(tube([[0, 2.62, zd - .1], [0, 2.78, zd + .1], [0, 2.74, zd + .3]], .022), IRON).add(cyl(.12, .05, .09, 14), IRON, [0, 2.7, zd + .3]).add(ball(.062, 14), WARM, [0, 2.62, zd + .3]).add(tor(.085, .008, 16, 5), IRON, [0, 2.6, zd + .3]); k.put(d); }
  // 窗
  for (const [a, y] of [[2.2, 2.9], [-1.5, 3.6], [.35, 4.35], [2.9, 4.9]]) { const w = new Kit(), z = shaftR(y); w.add(box(.36, .56, .05, .01), m(0xffa24a, 0, .5, .75), [0, y, z - .16]); for (const s of [-1, 1]) w.add(box(.07, .64, .2, .015), m(jit(0x4f4a40), 0, .7, 0, .2), [s * .2, y, z - .06]); w.add(box(.52, .1, .26, .02), m(jit(0x8a857a), 0, .75, 0, .1), [0, y - .36, z - .03]).add(box(.5, .1, .24, .02), m(jit(0x8a857a), 0, .75, 0, .1), [0, y + .36, z - .04]).add(box(.025, .56, .04, .005), IRON, [0, y, z - .11]).add(box(.36, .025, .04, .005), IRON, [0, y + .05, z - .11]); if (y > 4) for (const [q, r] of [[.1, .16], [-.14, -.12]]) w.add(plank(.58, .1, .03), OLDW(), [0, y + q, z + .05], [0, 0, r]); k.put(w, null, [0, a, 0]); }
  // 补丁铁板与铆钉
  for (const [a, y, w, h, t] of [[1.1, 2.0, .75, .6, .06], [-.75, 3.0, .6, .75, -.08], [3.7, 1.9, .8, .55, .04], [1.35, 4.1, .55, .5, -.1], [-2.3, 4.6, .6, .45, .07]]) { const p = new Kit(), z = shaftR(y) + .025; for (let i = -1; i <= 1; i++) p.add(box(w / 3 + .01, h, .025, .006), m(jit(0x5a5f60, .15), .7, .5, 0, .7), [i * w / 3, y, z - abs(i) * .035], [0, i * .22, t]); for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) p.add(ball(.02, 7), STEEL, [sx * w * .44, y - h * .4 + i * h * .266, z - .02]); k.put(p, null, [0, a, 0]); }
  // 爬梯、电缆、配电箱
  { const l = new Kit(); for (const s of [-1, 1]) l.add(rod([s * .17, .9, shaftR(.9) + .13], [s * .17, 6.0, shaftR(6) + .13], .018), IRON); for (let i = 0; i < 19; i++) { const y = 1.1 + i * .265; l.add(rod([-.17, y, shaftR(y) + .13], [.17, y, shaftR(y) + .13], .013, 6), IRON); if (i % 5 === 1) for (const s of [-1, 1]) l.add(rod([s * .17, y, shaftR(y) - .05], [s * .17, y, shaftR(y) + .13], .013, 6), IRON); } k.put(l, null, [0, PI * .82, 0]);
    const c = new Kit(); for (const o of [0, .06, .13]) c.add(tube(Array.from({ length: 9 }, (_, i) => { const y = .5 + i * .69; return [o + .04 * sin(i * 1.7 + o * 30), y, shaftR(max(.9, y)) + .035]; }), .019, 50, 6), RUBBER); c.add(box(.42, .56, .2, .03), OLIVE, [.05, 1.5, shaftR(1.5) + .08]).add(box(.34, .02, .02, .004), IRON, [.05, 1.62, shaftR(1.5) + .19]).add(ball(.025, 8), m(0xff3a20, 0, .3, 1), [.16, 1.7, shaftR(1.5) + .19]); k.put(c, null, [0, -2.0, 0]); }
  // 炮座环轨
  for (const y of [5.02, 5.42]) k.add(tor(shaftR(y) + .05, .04, 56, 8), STEEL, [0, y, 0]);
  // 露台：托架、环形地板、栏杆
  k.ring(14, q => q.add(ext([[0, 0], [0, -.55], [.12, -.55], [.62, -.08], [.62, 0]], .09, .012), IRON, [0, 6.08, .98], [0, -PI / 2, 0]));
  k.add(lathe([[.9, 6.08], [1.72, 6.08], [1.78, 6.12], [1.78, 6.2], [1.72, 6.23], [.8, 6.23]], 56), m(0x3b4043, .7, .5, 0, .6)); k.ring(36, q => q.add(box(.265, .035, .72, .008), OLDW(), [0, 6.245, 1.36]));
  k.ring(18, q => { q.add(cyl(.024, .02, .78, 8), IRON, [0, 6.62, 1.7]).add(ball(.036, 10), BRASS, [0, 7.03, 1.7]); }); for (const [y, r] of [[6.98, .024], [6.74, .014], [6.5, .014]]) k.add(tor(1.7, r, 60, 7), IRON, [0, y, 0]);
  // 救生圈与沙袋
  { const b = new Kit(); b.add(new THREE.TorusGeometry(.2, .062, 10, 28), m((x, y, z) => hex(Math.floor((Math.atan2(y, x) + PI) / PI * 4 + .5) % 2 ? RED : WHITE), 0, .55, 0, .3)); k.put(b, [sin(.9) * 1.76, 6.66, cos(.9) * 1.76], [0, .9, 0]); }
  // 灯室基座和窗框
  k.add(lathe([[.98, 6.23], [.98, 6.36], [.93, 6.4], [.93, 6.62], [.99, 6.65], [.99, 6.7], [.6, 6.7]], 40), m(RED, .4, .42, 0, .5));
  k.ring(10, q => q.add(box(.055, 1.3, .07, .012), m(RED, .4, .4, 0, .45), [0, 7.33, .92])); for (const y of [7.32, 7.96]) k.add(tor(.92, .022, 44, 6), m(RED, .4, .4, 0, .45), [0, y, 0]);
  // 穹顶
  k.add(lathe([[1.1, 7.94], [1.12, 8.0], [1.06, 8.05], [.98, 8.1], [.86, 8.32], [.62, 8.54], [.3, 8.68], [.17, 8.72], [.17, 8.84], [.23, 8.88], [.23, 8.94], [.1, 9.02], [.04, 9.06]], 44), COPPER); k.add(lathe([[.2, 7.98], [1.08, 7.95]], 30), m(0x2a2a26, .4, .6)); k.ring(10, q => q.add(tube([[0, 8.1, .995], [0, 8.34, .855], [0, 8.56, .61], [0, 8.7, .28]], .022, 14, 6), COPPER));
  k.add(cyl(.022, .012, .75, 8), IRON, [0, 9.35, 0]).add(ball(.05, 12), BRASS, [0, 9.2, 0]); for (const a of [0, PI / 2]) k.add(rod([-.24, 9.36, 0], [.24, 9.36, 0], .009, 6), IRON, null, [0, a, 0]); k.add(ext([[-.36, 9.55], [-.2, 9.55], [-.14, 9.49], [.2, 9.52], [.2, 9.47], [.38, 9.57], [.2, 9.67], [.2, 9.62], [-.14, 9.64], [-.24, 9.72], [-.38, 9.72], [-.3, 9.62]], .012, .004), BRASS, null, [0, .6, 0]);
  return k;
}
// 菲涅耳透镜：一圈圈棱镜，中间是灯丝。随光柱转，朝 +z
function lens() {
  const k = new Kit(), G = m(0xffe2a0, 0, .06, .42), y = 7.3; k.add(cyl(.3, .22, .3, 24), BRASS, [0, 6.84, 0]).add(cyl(.42, .42, .05, 30), BRASS, [0, 7.0 - .29, 0]).add(cyl(.4, .4, .04, 30), BRASS, [0, 7.86, 0]);
  for (const s of [1, -1]) { for (let i = 0; i < 6; i++) { const r = .08 + i * .048; k.add(new THREE.TorusGeometry(r, .021, 5, 34), G, [0, y, s * (.43 - i * i * .0042)]); } k.add(ball(.075, 16), G, [0, y, s * .42], null, [1, 1, .4]); k.add(new THREE.TorusGeometry(.365, .022, 8, 40), BRASS, [0, y, s * .34]); }
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) k.add(new THREE.TorusGeometry(.4 - abs(i - 4) * .006, .016, 5, 14, PI * .5).rotateX(PI / 2).rotateY(-PI / 4 + (s > 0 ? PI / 2 : -PI / 2)), G, [0, y - .32 + i * .08, 0]);
  k.add(ball(.12, 16), m(0xfff4d8, 0, .4, 1), [0, y, 0]); for (let i = 0; i < 4; i++) k.add(rod([sin(i * PI / 2 + PI / 4) * .4, 6.74, cos(i * PI / 2 + PI / 4) * .4], [sin(i * PI / 2 + PI / 4) * .4, 7.86, cos(i * PI / 2 + PI / 4) * .4], .016), BRASS); return k;
}
// 绕塔转的炮座：滚轮环、装甲、弹箱、配重。朝 +z
const GY = 5.22, GZ = 1.72;
function mount() {
  const k = new Kit(), r = shaftR(5.2); for (const y of [5.1, 5.34]) k.add(lathe([[r + .07, y - .045], [r + .16, y - .045], [r + .16, y + .045], [r + .07, y + .045], [r + .07, y - .045]], 48), m(0x474d4f, .85, .42, 0, .45)); k.ring(12, q => q.add(cyl(.05, .05, .15, 12), STEEL, [0, 5.22, r + .115]).add(box(.07, .3, .03, .008), DARKI, [0, 5.22, r + .175], [0, 0, 0]), .26);
  for (const s of [-1, 1]) { k.add(ext([[0, -.2], [0, .2], [.34, .15], [.42, .02], [.34, -.12]], .05, .01), OLIVE, [s * .27, GY, r + .12], [0, -PI / 2, 0]).add(cyl(.05, .05, .06, 14), STEEL, [s * .31, GY, GZ], [0, 0, PI / 2]);
    k.add(box(.26, .36, .42, .025), OLIVE, [s * .5, GY - .1, r + .28]).add(box(.28, .04, .44, .012), OLIVE, [s * .5, GY + .1, r + .28]).add(box(.06, .02, .05, .006), STEEL, [s * .5, GY + .125, r + .48]); for (let i = 0; i < 2; i++) k.add(box(.27, .025, .43, .005), DARKI, [s * .5, GY - .02 - i * .14, r + .28]); }
  // 背后配重
  k.add(box(.7, .34, .24, .05), DARKI, [0, GY, -r - .24]).add(box(.5, .06, .26, .01), m(0xb98a1c, .2, .5, 0, .6), [0, GY + .06, -r - .25]); return k;
}
// 双联机枪：原点在耳轴
function gun() {
  const k = new Kit(); k.add(cyl(.036, .036, .56, 12), STEEL, null, [0, 0, PI / 2]);
  for (const s of [-1, 1]) { const x = s * .14; k.add(box(.13, .19, .62, .02), GUN, [x, 0, -.02]).add(box(.1, .05, .4, .012), DARKI, [x, .11, -.05]).add(box(.03, .05, .16, .008), STEEL, [x + s * .075, .02, -.12]); k.add(cyl(.054, .054, .7, 16), DARKI, [x, .015, .62], [PI / 2, 0, 0]);
    for (let i = 0; i < 7; i++) k.add(tor(.056, .012, 18, 5), GUN, [x, .015, .34 + i * .095], [PI / 2, 0, 0]); k.add(cyl(.026, .026, .5, 12), STEEL, [x, .015, 1.12], [PI / 2, 0, 0]).add(cyl(.045, .034, .14, 14), GUN, [x, .015, 1.4], [PI / 2, 0, 0]).add(cyl(.024, .024, .15, 12), m(0x050505, 0, .9), [x, .015, 1.402], [PI / 2, 0, 0]);
    for (let i = 0; i < 9; i++) { const t = i / 8, a = t * 1.6; k.add(cyl(.013, .013, .1, 7), BRASS, [x + s * (.08 + t * .2), .06 + sin(t * PI) * .07 - t * .12, -.06], [PI / 2, 0, -a * s]); } }
  k.add(ext([[-.34, -.24], [-.3, .3], [-.1, .36], [.1, .36], [.3, .3], [.34, -.24], [.08, -.24], [.08, -.09], [-.08, -.09], [-.08, -.24]], .035, .01), OLIVE, [0, 0, .24], [-.16, 0, 0]).add(box(.1, .12, .16, .02), GUN, [0, .19, -.06]).add(new THREE.TorusGeometry(.055, .008, 6, 20), BRASS, [0, .33, -.06]); return k;
}
const shell = () => new Kit().add(lathe([[0, -.05], [.017, -.05], [.017, -.042], [.013, -.04], [.0155, -.034], [.015, .02], [.0105, .032], [.0105, .05], [.008, .05], [.008, -.02]], 10), m(0xd2a044, 1, .22));

/* 岛上杂物 */
const rock = (s, sq) => () => sculpt([{ f: D.warp((x, y, z) => { let d = D.ell(.5, .36 * sq, .44)(x, y, z); for (let i = 0; i < 9; i++) { const a = i * 2.4 + s, e = sin(i * 1.7 + s) * .9, l = hypot(cos(a), e, sin(a)); d = max(d, (x * cos(a) + y * e + z * sin(a)) / l - (.34 + .07 * sin(i * 5 + s)) * (abs(e) > .6 ? sq : 1)); } return d; }, (x, y, z) => .05 * (D.noise(x * 6 + s, y * 9, z * 6) - .5) + .018 * (D.noise(x * 19, y * 26, z * 19 + s) - .5)), c: (x, y, z) => { const a = D.noise(x * 8 + s, y * 8, z * 8), b = D.noise(x * 25, y * 25, z * 25); return mc(mc(hex(0x5a5c5c), hex(0x35383a), a * 1.2), hex(0x3a4422), (y - .08) * 5 * (b - .2)); }, m: 0, r: .72, h: .02, t: 480 }], { box: .72, tol: .004 });
function barrel() { const k = new Kit(), prof = t => .27 + .055 * sin(t * PI), n = 14; for (let i = 0; i < n; i++) { const P = [], g = new THREE.CylinderGeometry(1, 1, 1, 3, 7, true, i / n * PI * 2 + .015, PI * 2 / n - .03), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const t = p.getY(j) + .5, r = prof(t) + sin(i * 9) * .003; p.setXYZ(j, p.getX(j) * r, t * .82, p.getZ(j) * r); } g.computeVertexNormals(); k.add(g, WOOD()); } k.add(cyl(.262, .262, .7, 20), m(0x15110d, 0, .9), [0, .41, 0]); k.add(cyl(.262, .262, .02, 22), WOOD(), [0, .79, 0]); for (const t of [.06, .25, .75, .94]) k.add(lathe([[prof(t) + .001, t * .82 - .026], [prof(t) + .013, t * .82 - .026], [prof(t) + .013, t * .82 + .026], [prof(t) + .001, t * .82 + .026]], 30), RUST); return k; }
function crate() { const k = new Kit(), s = .62; k.add(box(s - .06, s - .06, s - .06, .01), m(0x1b1510, 0, .9), [0, s / 2, 0]); for (const [rx, ry] of [[0, 0], [0, PI / 2], [0, PI], [0, -PI / 2], [-PI / 2, 0]]) { const f = new Kit(); for (let i = 0; i < 4; i++) f.add(plank(s / 4 - .008, s - .02, .025), WOOD(), [(i - 1.5) * s / 4, 0, s / 2 - .02]); for (const e of [-1, 1]) f.add(box(s, .085, .03, .008), WOOD(), [0, e * (s / 2 - .043), s / 2 + .004]).add(box(.085, s - .17, .03, .008), WOOD(), [e * (s / 2 - .043), 0, s / 2 + .004]); f.add(box(.08, s * 1.1, .024, .006), WOOD(), [0, 0, s / 2], [0, 0, .72]); k.put(f, [0, s / 2, 0], [rx, ry, 0]); } return k; }
const sandbag = () => sculpt([{ f: D.warp((x, y, z) => D.box(.27, .085, .15, .08)(x, y + .02 * x * x * 8, z), (x, y, z) => .014 * (D.noise(x * 13, y * 13, z * 13) - .5) + .01 * abs(sin(x * 9))), c: (x, y, z) => mc(hex(0x8a7a58), hex(0x4c4230), D.noise(x * 14, y * 14, z * 14) * 1.2), m: 0, r: .92, h: .018, t: 260 }], { box: .36, tol: .004 });
function wreck() { // 半截沉船：龙骨、肋骨、残板、断桅
  const k = new Kit(), L = 6.4, half = z => 1.25 * max(0, 1 - ((z / L * 2) ** 2) ** 1.4 * .98) ** .7, keel = z => .55 * (z / L * 2) ** 4;
  k.add(tube(Array.from({ length: 11 }, (_, i) => { const z = (i / 10 - .5) * L; return [0, keel(z), z]; }), .09, 40, 6), WOOD()); k.add(tube([[0, .5, L / 2 - .05], [0, 1.4, L / 2 + .28], [0, 2.3, L / 2 + .42]], .1, 14, 6), WOOD());
  const P = (z, t) => { const h = half(z), y0 = keel(z), a = t * PI / 2; return [sin(a) ** .8 * h, y0 + (1 - cos(a)) * 1.6, z]; };
  for (let i = 0; i < 14; i++) { const z = (i / 13 - .5) * (L - .7); for (const s of [-1, 1]) { const T = (s > 0 ? 1.0 : .72) * R(.7, 1.08); k.add(tube(Array.from({ length: 7 }, (_, j) => { const p = P(z, j / 6 * T); return [p[0] * s, p[1], p[2]]; }), .055, 14, 5), WOOD()); } }
  for (const s of [-1, 1]) for (let r = 0; r < 9; r++) { let z = -L / 2 + .15; while (z < L / 2 - .3) { const len = R(.9, 2.1), z1 = min(L / 2 - .12, z + len), t = .1 + r * .1; if (R() < (s > 0 ? .8 : .5) - r * .035) { const pts = Array.from({ length: 5 }, (_, j) => { const q = P(z + (z1 - z) * j / 4, t); return [q[0] * s * 1.05, q[1] - .02, q[2]]; }), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), 8, .075, 4); k.add(g, OLDW()); } z = z1 + .02; } }
  k.add(cyl(.13, .09, 2.6, 12), WOOD(), [.15, 1.3, .5], [.16, 0, -.2]).add(tor(.13, .02, 18, 6), IRON, [.3, 2.1, .62], [.16, 0, -.2]).add(tube([[.42, 2.45, .72], [.9, 1.5, 1.2], [1.0, .9, 1.6]], .018, 16, 5), RUBBER); for (let i = 0; i < 4; i++) k.add(plank(2.0, .06, .2), OLDW(), [0, .95, -1.9 + i * .23], [0, R(-.06, .06), R(-.04, .04)]); return k;
}
function pier() { const k = new Kit(); for (let i = 0; i < 16; i++) { if (i === 11 || i === 13) continue; k.add(plank(1.5, .06, .28), OLDW(), [R(-.04, .04), .52 - max(0, i - 10) * .03, i * .31], [R(-.03, .03), R(-.05, .05), R(-.02, .02)]); } for (const s of [-1, 1]) { k.add(box(.12, .14, 4.9, .02), WOOD(), [s * .55, .42, 2.3], [.02, 0, 0]); for (let i = 0; i < 4; i++) k.add(cyl(.1, .085, 2.4, 10), WOOD(), [s * .72, -.35 + R(-.05, .1), .3 + i * 1.45], [R(-.04, .04), 0, R(-.05, .05)]).add(tor(.105, .022, 16, 5), m(0x8a7248, 0, .9), [s * .72, .62, .3 + i * 1.45]); } return k; }
function anchor() { const k = new Kit(); k.add(cyl(.05, .04, 1.3, 10), RUST, [0, .65, 0]).add(new THREE.TorusGeometry(.11, .025, 7, 20), RUST, [0, 1.4, 0]).add(cyl(.035, .035, .7, 8), RUST, [0, 1.15, 0], [PI / 2, 0, 0]).add(new THREE.TorusGeometry(.46, .05, 8, 24, PI * .9).rotateZ(PI * 1.05), RUST, [0, .46, 0]); for (const s of [-1, 1]) k.add(ext([[0, .16], [.12, -.05], [0, -.1], [-.12, -.05]], .04, .01), RUST, [s * .46, .42, 0], [0, PI / 2, s * .3]); for (let i = 0; i < 9; i++) k.add(new THREE.TorusGeometry(.055, .015, 6, 12), RUST, [.1 + i * .085, 1.38 - min(1.32, i * .24) , .05 + sin(i) * .04], [i % 2 ? PI / 2 : 0, .4, 0], [1.3, 1, 1]); return k; }
function lamp() { const k = new Kit(); k.add(cyl(.09, .06, .3, 10), IRON, [0, .15, 0]).add(cyl(.04, .032, 2.3, 10), IRON, [0, 1.3, 0]).add(tube([[0, 2.35, 0], [0, 2.62, .1], [0, 2.6, .36]], .022), IRON).add(cyl(.13, .04, .12, 12), IRON, [0, 2.52, .38]).add(ball(.07, 12), WARM, [0, 2.43, .38]).add(cyl(.1, .1, .03, 12), IRON, [0, 2.36, .38]); for (let i = 0; i < 5; i++) k.add(rod([sin(i * 1.257) * .1, 2.36, .38 + cos(i * 1.257) * .1], [sin(i * 1.257) * .1, 2.5, .38 + cos(i * 1.257) * .1], .007, 5), IRON); return k; }
// 拒马
function hedgehog() { const k = new Kit(); for (const r of [[.75, 0, .75], [-.75, 0, .75], [0, .4, 1.57]]) { const b = new Kit(); b.add(box(.13, 1.7, .025, .005), RUST, [0, 0, .06]).add(box(.13, 1.7, .025, .005), RUST, [0, 0, -.06]).add(box(.025, 1.7, .12, .005), RUST); k.put(b, [0, .5, 0], r); } return k; }
// 铁丝网一段
function wire() { const k = new Kit(); for (const x of [-.95, .95]) k.add(box(.075, 1.15, .075, .012), WOOD(), [x, .45, 0], [R(-.1, .1), 0, R(-.08, .08)]); k.add(tube(Array.from({ length: 150 }, (_, i) => { const a = i * .42; return [-1 + i / 75, .42 + cos(a) * .3, sin(a) * .3]; }), .009, 420, 4), m(0x6a6058, .9, .5, 0, .6)); for (let i = 0; i < 46; i++) { const a = i * 1.35; k.add(rod([-1 + i / 23 - .035, .42 + cos(a) * .3 - .03, sin(a) * .3], [-1 + i / 23 + .035, .42 + cos(a) * .3 + .03, sin(a) * .3 + .02], .006, 4), m(0x6a6058, .9, .5, 0, .4)); } return k; }
const grass = () => { const k = new Kit(); for (let i = 0; i < 13; i++) { const a = R(0, 6.28), r = R(0, .16), h = R(.16, .42), l = R(.05, .2), w = .012, g = new THREE.BufferGeometry(), q = [cos(a) * r, sin(a) * r], d = [cos(a) * l, sin(a) * l], n = [-sin(a) * w, cos(a) * w], P = []; for (let j = 0; j < 4; j++) { const t = j / 3, s = 1 - t * .95; P.push(q[0] + d[0] * t * t + n[0] * s, h * t, q[1] + d[1] * t * t + n[1] * s, q[0] + d[0] * t * t - n[0] * s, h * t, q[1] + d[1] * t * t - n[1] * s); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6, 5, 7, 6]); g.computeVertexNormals(); const c0 = hex(0x26301a), c1 = hex(R() < .3 ? 0x9a8a50 : 0x66753a); k.add(g, m((x, y) => mc(c0, c1, y / h), 0, .75)); } return k; };

export const solids = { tower: () => bake(tower(), { L: .5, far: .7, floor: .02 }), lens: () => bake(lens(), { far: .12 }), mount: () => bake(mount(), { far: .4 }), gun: () => bake(gun(), { L: .3, far: .25, tol: .002 }), shell: () => bake(shell(), { far: .05, tol: .0005 }), rock0: rock(1, 1), rock1: rock(4.2, .75), rock2: rock(8.5, 1.25), barrel: () => bake(barrel(), { far: .35, floor: 0 }), crate: () => bake(crate(), { far: .3, floor: 0 }), sandbag, wreck: () => bake(wreck(), { far: 1.0, floor: .15 }), pier: () => bake(pier(), { far: .6 }), anchor: () => bake(anchor(), { far: .4 }), lamp: () => bake(lamp(), { far: .3, floor: 0 }), hedgehog: () => bake(hedgehog(), { far: .4, floor: 0 }), wire: () => bake(wire(), { far: .2, floor: 0, tol: .002 }), grass: () => bake(grass(), { L: 9, far: .3, floor: 0, tol: 0 }) };
