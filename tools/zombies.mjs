// 三个淹死的水手。同一副骨架，用距离场雕，朝 +z，脚底 y=0，身高约 1.8。
import { sphere, ell, box, tube, U, SU, cut, isect, grow, at, pair, warp, noise, mix, clamp, smin, ss, torus, cyl } from './sdf.mjs';
import { REST, BONES } from '../js/rig.js';
const { sin, cos, abs, max, min, hypot, PI } = Math;
const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => v / 255), mc = (a, b, k) => { k = clamp(k); return a.map((v, i) => v + (b[i] - v) * k); };
const fbm = (x, y, z) => noise(x, y, z) * .55 + noise(x * 2.1, y * 2.1, z * 2.1) * .3 + noise(x * 4.3, y * 4.3, z * 4.3) * .15;
const P = (f, c, m, r, o = {}) => ({ f, c, m, r, ...o });
const cap = (a, b, ra, rb) => tube([[...a, ra], [...b, rb]], 1);

/* 身体：瘦、驼、关节突出 */
function anatomy({ belly = 0, gaunt = 1, bulk = 1 } = {}) {
  const ribs = (x, y, z) => { const k = ss(.99, 1.06, y) * (1 - ss(1.36, 1.42, y)) * ss(.02, .09, abs(x)) * ss(-.02, .05, z); return -.0085 * gaunt * k * (sin((y - abs(x) * .55) * 118) * .5 + .5); };
  const torso = warp(SU(.09,
    at(ell(.155, .15, .105), [0, 1.33, -.005]), at(ell(.13, .16, .085 + belly * .07), [0, 1.13, .005 + belly * .035]), at(ell(.15, .1, .105), [0, .95, -.005]),
    pair(at(ell(.075, .055, .05), [.075, 1.365, .072])), pair(at(ell(.07, .11, .04), [.08, 1.34, -.085])), pair(cap([.03, 1.47, .03], [.18, 1.445, .01], .022, .03))), ribs);
  const neck = SU(.03, tube([[0, 1.42, -.03, .062], [0, 1.52, -.01, .052], [0, 1.6, .015, .055]], 6), pair(tube([[.03, 1.44, .055, .014], [.05, 1.52, .035, .015], [.062, 1.6, .0, .013]], 6)));
  const arm = SU(.035, at(sphere(.068), [.195, 1.42, -.01]), tube([[.2, 1.41, -.01, .05], [.29, 1.315, -.005, .05], [.385, 1.215, -.01, .036]], 8), at(sphere(.041), [.39, 1.21, -.018]),
    tube([[.39, 1.21, -.01, .037], [.45, 1.145, .005, .043], [.52, 1.075, .02, .032], [.575, 1.015, .03, .024]], 10));
  const fing = (a, b, c, r = .0125) => tube([[...a, r * 1.1], [...b, r * 1.12], [...c, r * .55]], 7);
  const hand = SU(.013, at(ell(.03, .05, .02), [.6, .985, .035], [0, 0, .75]),
    fing([.612, .97, .06], [.645, .945, .1], [.632, .9, .118]), fing([.625, .962, .045], [.675, .925, .075], [.672, .872, .093]), fing([.63, .957, .028], [.685, .915, .045], [.69, .858, .062]), fing([.628, .952, .012], [.675, .905, .018], [.683, .86, .034], .011), fing([.585, .99, .055], [.592, .965, .1], [.612, .935, .122], .0135));
  const leg = SU(.04, tube([[.095, .93, 0, .088], [.108, .75, .01, .082], [.12, .56, .02, .056], [.12, .5, .028, .054], [.122, .42, .01, .054], [.128, .3, -.015, .05], [.13, .12, -.025, .033]], 16), at(ell(.04, .05, .035), [.12, .5, .045]));
  const foot = SU(.03, at(ell(.042, .045, .055), [.13, .05, -.045]), tube([[.132, .07, -.03, .042], [.142, .05, .05, .04], [.152, .032, .125, .034]], 8), ...[0, 1, 2, 3, 4].map(i => at(ell(.013, .013, .024), [.124 + i * .0145, .018, .165 - i * i * .0028])));
  return { torso, neck, arm: pair(arm), hand: pair(hand), leg: pair(leg), foot: pair(foot) };
}
/* 头：深眼窝、高颧骨、张着的嘴、外露牙齿。局部坐标，中心在 (0,1.66,.035) */
const HC = [0, 1.665, .035];
function head({ jaw = .035, tilt = 0, torn = 0 } = {}) {
  const s = 1.05, O = f => at(f, HC, [0, 0, tilt], s);
  const skull = SU(.045, at(ell(.079, .09, .098), [0, .045, -.02]), at(ell(.066, .05, .06), [0, .0, .03]), pair(at(ell(.024, .017, .03), [.05, -.012, .052])), at(ell(.058, .014, .022), [0, .035, .071]), at(ell(.042, .035, .035), [0, -.045, .052]));
  const jawF = SU(.03, at(ell(.03, .02, .024), [0, -.098 - jaw, .058]), pair(tube([[.058, -.03, -.004, .017], [.05, -.078 - jaw * .8, .02, .016], [.02, -.1 - jaw, .055, .015]], 8)));
  const nose = SU(.012, tube([[0, .024, .082, .009], [0, -.004, .1, .0115], [0, -.016, .106, .013]], 6), pair(at(sphere(.0085), [.012, -.02, .096])));
  const face = SU(.02, skull, jawF, nose, pair(at(ell(.012, .027, .017), [.08, .0, -.012], [0, .4, -.1])));
  const sock = pair(at(ell(.0215, .0175, .022), [.032, .013, .083])), mouth = at(ell(.034, .026 + jaw * .55, .05), [0, -.068 - jaw * .5, .075]), cheek = torn ? at(ell(.03, .026, .03), [.047, -.052, .055]) : null;
  const wr = (x, y, z) => .0022 * sin(y * 330 + noise(x * 50, y * 20, z * 50) * 5) * ss(.045, .06, y) * (1 - ss(.08, .1, y)) * ss(.04, .07, z) + .004 * (noise(x * 55, y * 55, z * 55) - .5);
  let f = cut(cut(warp(face, wr), sock, .014), mouth, .01); if (cheek) f = cut(f, cheek, .01);
  const tooth = (y, dir, n = 8) => U(...Array.from({ length: n }, (_, i) => { const a = (i - (n - 1) / 2) * .27, q = sin(i * 7.3 + dir) * .0022; return at(box(.0046, .0095 + q, .004, .002), [sin(a) * .032, y - dir * (.004 + q), .044 + cos(a) * .036], [0, a, q * 40]); }));
  return { face: O(f), gum: O(SU(.008, at(torus(.031, .009), [0, -.045, .046]), at(torus(.029, .009), [0, -.089 - jaw, .044]))), cav: O(at(ell(.036, .03 + jaw * .5, .03), [0, -.066 - jaw * .5, .035])), teeth: O(U(tooth(-.054, 1), tooth(-.083 - jaw, -1))), eye: O(pair(at(sphere(.0158), [.032, .013, .0735]))), pupil: O(pair(at(sphere(.0066), [.031, .012, .0868]))), O };
}
const SK = [rgb(0x8f9a80), rgb(0x5f6f5c), rgb(0x6e4a50), rgb(0x3b1210)];
const skin = (pal = SK, bloodK = 1) => (x, y, z) => { const a = fbm(x * 9, y * 9, z * 9), b = fbm(x * 23 + 5, y * 23, z * 23); let c = mc(pal[0], pal[1], (a - .3) * 1.9); c = mc(c, pal[2], (b - .52) * 2.6);
  const mouth = 1 - hypot(x * 1.2, y - 1.565, z - .13) / .085, hand = ss(1.03, .9, y) * ss(.5, .56, abs(x)); c = mc(c, rgb(0x2c3024), ss(.075, .03, hypot(abs(x) - .033, y - 1.679, z - .125)) * .8);
  return mc(c, pal[3], bloodK * max(mouth * 1.8, hand * (.35 + b)) * (.55 + a * .7)); };
const cloth = (base, dark, stain, bloodAt = []) => (x, y, z) => { const a = fbm(x * 7, y * 7, z * 7), b = fbm(x * 31, y * 31, z * 31); let c = mc(rgb(base), rgb(dark), (a - .32) * 1.8 + (b - .5) * .7 + ss(.45, .05, y) * .6); c = mc(c, rgb(stain), (fbm(x * 5 + 9, y * 5, z * 5) - .55) * 4); for (const [p, r] of bloodAt) c = mc(c, rgb(0x3a0d0b), (1.35 - hypot(x - p[0], (y - p[1]) * (y < p[1] ? .55 : 1), z - p[2]) / r) * (.4 + a)); return c; };
const folds = (amp, fx = 1) => (x, y, z) => amp * (noise(x * 16 * fx + y * 9, y * 13, z * 16) - .5) * 2 + amp * .6 * sin((y * 1.2 + x * .5) * 75 + noise(x * 12, y * 8, z * 12) * 7) * noise(x * 7 + 3, y * 7, z * 7);
const rag = (y0, amp, k = 26) => (x, y, z) => y0 + amp * (noise(Math.atan2(x, z) * k / 6.28 * 2 + 7, 3, x * 9) - .5) * 2 + amp * .4 * sin(Math.atan2(x, z) * 23);
const above = (f, h) => (x, y, z) => max(f(x, y, z), (h(x, y, z) - y) * .7), below = (f, h) => (x, y, z) => max(f(x, y, z), (y - h(x, y, z)) * .7);
const holes = (f, seed, th = .7, fr = 9) => (x, y, z) => max(f(x, y, z), (noise(x * fr + seed, y * fr, z * fr + seed) - th) * .09);
const nk = (x, y, z) => max(1.425 - y, hypot(x, z * 1.1) - .088 - .012 * noise(x * 30, 2, z * 30));
const headParts = (H, glow, pal, blood = 1) => [P(H.face, skin(pal, blood), 0, .5, { h: .0062, t: 1045 }), P(H.cav, () => rgb(0x1a0606), 0, .7, { h: .011, t: 49 }), P(H.gum, () => rgb(0x5c1a1a), 0, .35, { h: .0065, t: 110 }), P(H.teeth, (x, y, z) => mc(rgb(0xc9b98a), rgb(0x5c4424), fbm(x * 80, y * 60, z * 80) * .9), 0, .35, { h: .0038, t: 231 }), P(H.eye, () => rgb(glow), 0, .2, { h: .006, t: 55, e: .55 }), P(H.pupil, () => rgb(0xffb43c), 0, .2, { h: .004, t: 40, e: 1 })];
const hair = (H, c, th, seed) => P(H.O((x, y, z) => { const d = ell(.0855, .097, .105)(x, y - .045, z + .022), a = Math.atan2(x, z), n = noise(a * 9 + seed, y * 16, 3); return max(d - .009 * n - .004 * sin(a * 46 + n * 9), (.045 + .05 * ss(-.03, .09, z) - y + (noise(x * 28 + seed, y * 28, z * 28) - .5) * .07) * .7, (noise(x * 24 + seed, y * 24, z * 24) - th) * .06); }), (x, y, z) => mc(rgb(c), rgb(0x0d0b09), fbm(x * 60, y * 12, z * 60)), 0, .55, { h: .0072, t: 385 });
const wound = (A, p, r) => [cut(A, at(sphere(r), p), .012), p];

/* 活人的头：饱满的脸，眼睛、眉毛、嘴唇、耳朵都是单独的零件 */
const boots = (s = 1, h = .17) => pair(at(SU(.035, at(cyl(.062 * s, h, .02), [0, h + .02, -.02]), at(ell(.053 * s, .05, .068), [0, .05, -.025]), at(ell(.053 * s, .042, .078), [.014, .04, .09])), [.13, 0, 0]));
function human({ jaw = 1, fem = 0, brow = 1, age = 0 } = {}) {
  const O = f => at(f, HC, null, 1.12), jw = jaw * (fem ? .86 : 1), sk = SU(.04, at(ell(.077, .088, .096), [0, .045, -.015]), at(ell(.061, .068, .064), [0, -.028, .022]), at(ell(.05 * jw, .032, .046), [0, -.08, .032]), at(ell(.02 * jw, .017, .018), [0, -.103, .064]), pair(at(ell(.023, .019, .02), [.041, -.022, .062])));
  const rid = at(ell(.052, .009 * brow, .015), [0, .031, .078]), nose = SU(.012, tube([[0, .02, .083, .008], [0, -.006, .101 + (fem ? 0 : .004), .0095], [0, -.019, .107 + (fem ? 0 : .004), .0125 * (fem ? .9 : 1.1)]], 6), pair(at(sphere(.0085), [.0115, -.021, .096])));
  const face = SU(.016, sk, rid, nose, pair(at(ell(.01, .026, .016), [.079, -.002, -.008], [0, .4, -.1])), pair(at(ell(.016, .004, .008), [.031, .0205, .0855], [0, 0, .1])), at(ell(.026, .012, .014), [0, -.058, .078]));
  const lines = (x, y, z) => age * .0016 * sin(y * 300) * ss(.045, .06, y) * ss(.04, .07, z), f = cut(cut(warp(face, lines), pair(at(ell(.0165, .0092, .02), [.031, .009, .093])), .006), at(ell(.022, .0016, .012), [0, -.0605, .094]), .004);
  const eye = pair(at(sphere(.0165), [.031, .009, .072])), iris = pair(at(sphere(.0085), [.031, .009, .0812])), pup = pair(at(sphere(.0046), [.031, .009, .0862]));
  const lip = SU(.003, at(ell(.021, .0045 + fem * .001, .008), [0, -.0565, .0905]), at(ell(.017, .0055 + fem * .001, .008), [0, -.0655, .0885])), br = pair(tube([[.011, .031, .0945, .0045 * brow], [.031, .038, .089, .0052 * brow], [.054, .03, .07, .003]], 8));
  const cap = g => O((x, y, z) => max(ell(.083 + g, .095 + g, .103 + g)(x, y - .044, z + .018) - .003 * sin(Math.atan2(x, z) * 40 + y * 60), (.0 + .062 * ss(-.03, .07, z) - y) * .7));
  return { O, hairCap: cap, parts: o => [P(O(f), (x, y, z) => { let c = human.skin(...o.skin)(x, y, z); const Y = (y - HC[1]) / 1.12, X = abs(x) / 1.12, Z = (z - HC[2]) / 1.12; c = mc(c, rgb(0xc0503c), (1 - hypot(X - .043, Y + .02, Z - .07) / .034) * .32 + (1 - hypot(X, Y + .02, Z - .107) / .02) * .25); if (o.freck && Y < .005 && Y > -.035 && noise(x * 210, y * 210, 4) > .74) c = mc(c, rgb(0x9a5030), .55); return mc(c, rgb(0x5a3024), (1 - hypot(X - .031, (Y - .009) * 1.6, Z - .088) / .024) * .5); }, 0, .5, { h: .0058, t: 1700 }), P(O(eye), () => rgb(0xf4f0e6), 0, .15, { h: .0055, t: 140 }), P(O(iris), () => rgb(o.eye), 0, .15, { h: .0035, t: 90 }), P(O(pup), () => rgb(0x0c0a08), 0, .1, { h: .0026, t: 50 }), P(O(lip), () => rgb(o.lip), 0, .4, { h: .0042, t: 160 }), P(O(br), () => rgb(o.brow), 0, .8, { h: .0042, t: 180 })] };
}
human.skin = (a, b) => (x, y, z) => mc(rgb(a), rgb(b), (fbm(x * 12, y * 12, z * 12) - .38) * 1.5);
human.hair = c => (x, y, z) => mc(rgb(c), rgb(c).map(v => v * .5), fbm(x * 80, y * 16, z * 80) * 1.3 - .2);

export const ZOMBIES = {
  // 甲：破条纹衫水手，一只鞋
  z0() {
    const A = anatomy({ gaunt: 40.1 }), H = head({ jaw: .04, tilt: .1 }), body = SU(.03, A.torso, A.arm);
    const sh = holes(above(warp(grow(SU(.05, A.torso, below(A.arm, () => 9)), .017), folds(.008)), rag(.93, .05)), 3, .69), sleeve = (x, y, z) => max(sh(x, y, z), (abs(x) - (x > 0 ? .33 : .47) - .035 * noise(y * 40, z * 40, 2)) * .8, -nk(x, y, z));
    const pants = below(above(warp(grow(SU(.04, A.leg, at(ell(.155, .1, .11), [0, .94, -.003])), .017), folds(.0075)), (x, y, z) => (x > 0 ? .3 : .17) + .05 * (noise(x * 60, z * 60, 4) - .5) * 2), () => 1.0);
    return [...headParts(H, 0xffc46a), P(SU(.02, A.neck, body, A.hand), skin(), 0, .5, { h: .0105, t: 1155 }), P(SU(.02, A.leg, (x, y, z) => x < 0 ? 1 : A.foot(x, y, z)), skin(SK, 0), 0, .55, { h: .011, t: 385 }),
      P(sleeve, (x, y, z) => mc(cloth(0x8b8f88, 0x4e5450, 0x3c3a2c, [[[.05, 1.32, .1], .16], [[-.1, 1.05, .1], .1]])(x, y, z), rgb(0x1d2838), sin(y * 92) > .1 ? .82 : 0), 0, .82, { h: .0095, t: 1155 }), P(pants, cloth(0x34404a, 0x1c2226, 0x4a4232), 0, .85, { h: .0105, t: 715 }),
      P((x, y, z) => { const r = hypot(x / .182, z / .138); return max(abs((r - 1) * .15) - .009, abs(y - .985) - .02); }, () => rgb(0x3a2415), 0, .5, { h: .009, t: 132 }), P(at(box(.026, .02, .008, .004), [0, .985, .145]), () => rgb(0xa08040), 1, .4, { h: .007, t: 40 }),
      P(at(SU(.03, ell(.05, .045, .075), at(ell(.053, .04, .085), [.016, -.015, .1]), at(cyl(.047, .05, .015), [0, .05, -.015])), [-.132, .055, -.02], [0, -.1, 0]), cloth(0x2c1c12, 0x120c08, 0x3a3020), 0, .45, { h: .009, t: 231 }), hair(H, 0x2a2018, .62, 1)];
  },
  // 乙：黄雨衣渔夫，络腮胡，毛线帽
  z1() {
    const A = anatomy({ gaunt: .4, belly: .7 }), H = head({ jaw: .024, tilt: -.12 });
    const coat0 = SU(.06, grow(A.torso, .03), grow(A.arm, .026), (x, y, z) => { const r = .175 + (1.05 - y) * .22; return max(hypot(x, z * 1.25) - r, y - 1.1, .55 - y) * .8; });
    const coat = cut(holes(above((x, y, z) => max(warp(coat0, folds(.009, .8))(x, y, z), (abs(x) - .53 - .02 * noise(y * 50, z * 50, 1)) * .8, -nk(x, y, z)), rag(.66, .06, 14)), 8, .735, 7), at(box(.022, .5, .2, .01), [.012, .98, .2], [0, 0, .035]), .02);
    const collar = at((x, y, z) => { const r = hypot(x, z * 1.1), R = .092 + (y) * .5; return max(abs(r - R) - .012, abs(y - .02) - .05 - .01 * sin(Math.atan2(x, z) * 5), (z - .085) * .8); }, [0, 1.485, .0]);
    const boots = pair(at(SU(.035, at(cyl(.064, .17, .02), [0, .2, -.02]), at(ell(.056, .05, .07), [0, .05, -.025]), at(ell(.056, .042, .08), [.016, .04, .095])), [.13, 0, 0]));
    const beard = H.O((x, y, z) => max(ell(.066, .062, .06)(x, y + .092, z - .032) - .012 * noise(x * 70, y * 14, z * 70) - .003, -(ell(.032, .024, .06)(x, y + .077, z - .078)), (y + .028 - abs(x) * .75) * .7));
    const beanie = H.O((x, y, z) => { const a = Math.atan2(x, z); return SU(.01, (x, y, z) => max(ell(.092, .1, .11)(x, y - .05, z + .02) - .0025 * sin(a * 34), .068 - y), (x, y, z) => hypot(hypot(x, (z + .018) * .85) - .087, (y - .07) * .7) - .013 - .003 * sin(a * 34))(x, y, z); });
    return [...headParts(H, 0xffc46a), P(SU(.02, A.neck, A.torso, A.arm, A.hand), skin(), 0, .5, { h: .0115, t: 660 }), P(coat, cloth(0xc08a1e, 0x7a5312, 0x3a3018, [[[.02, 1.36, .13], .15], [[.16, .95, .1], .12]]), 0, .34, { h: .0105, t: 1595 }), P(collar, cloth(0xa87618, 0x62420e, 0x3a3018), 0, .36, { h: .009, t: 275 }),
      P(warp(grow(A.leg, .018), folds(.007)), cloth(0x2f3230, 0x181a18, 0x3a3426), 0, .85, { h: .012, t: 385 }), P(boots, cloth(0x1d2420, 0x0c0f0d, 0x3b3626), 0, .3, { h: .0105, t: 495 }),
      P(beard, (x, y, z) => mc(rgb(0x6a5a48), rgb(0x2a1a14), fbm(x * 70, y * 14, z * 70) * 1.3), 0, .75, { h: .0072, t: 330 }), P(beanie, cloth(0x5a2420, 0x2c1210, 0x2a2418), 0, .9, { h: .0075, t: 440 }),
      P(U(...[1.32, 1.18, 1.04].map(y => at(cyl(.012, .006, .003), [-.045, y, .135], [PI / 2, 0, 0]))), () => rgb(0x8a7a50), 1, .4, { h: .005, t: 99 })];
  },
  // 丙：赤膊溺尸，肋骨外露，身上缠海草和麻绳
  z2() {
    const pal = [rgb(0x8ba0a0), rgb(0x566a70), rgb(0x5a4a62), rgb(0x38100f)], A = anatomy({ gaunt: 40.9 }), H = head({ jaw: .052, tilt: .05, torn: 1 }), body = SU(.03, A.torso, A.arm);
    const w = [-.085, 1.15, .1], rib = i => tube([[-.03, 1.215 - i * .042, .1, .009], [-.09, 1.205 - i * .042, .088, .0105], [-.135, 1.19 - i * .042, .045, .009]], 8);
    const shorts = below(above(warp(grow(SU(.05, A.leg, at(ell(.155, .1, .11), [0, .94, -.003])), .023), folds(.009)), (x, y, z) => (x > 0 ? .52 : .4) + .07 * (noise(x * 45, z * 45, 9) - .5) * 2), () => 1.01);
    const weed = (pts, w = .02) => tube(pts.map((p, i) => [...p, w * (i === pts.length - 1 ? .3 : 1)]), 22, 2.0);
    return [...headParts(H, 0xffc46a, pal, 1.2), P(SU(.02, A.neck, cut(body, at(ell(.075, .09, .055), w), .014), A.hand), (x, y, z) => mc(skin(pal)(x, y, z), rgb(0x4a1210), 1.5 - hypot(x - w[0], y - w[1], z - w[2]) / .085), 0, .36, { h: .0098, t: 1815 }),
      P(U(rib(0), rib(1), rib(2), rib(3)), (x, y, z) => mc(rgb(0xcdbf9a), rgb(0x5a2018), fbm(x * 40, y * 40, z * 40)), 0, .4, { h: .0065, t: 264 }), P(SU(.02, A.leg, A.foot), skin(pal, 0), 0, .4, { h: .0108, t: 825 }), P(shorts, cloth(0x4a4334, 0x221f18, 0x2c3a24), 0, .8, { h: .0105, t: 605 }),
      P(at((x, y, z) => { const a = Math.atan2(x, z); return hypot(hypot(x, z * 1.3) - .163, y + .01 * sin(a * 2)) - .012 - .003 * sin(a * 40 + y * 200); }, [0, .985, 0]), () => rgb(0x9a7c4a), 0, .85, { h: .0075, t: 231 }),
      P(U(weed([[.17, 1.49, -.05], [.12, 1.5, .07], [.03, 1.36, .135], [-.06, 1.22, .135], [-.12, 1.02, .12], [-.13, .86, .13]]), weed([[.05, 1.76, .0], [.1, 1.7, .05], [.11, 1.58, .06], [.13, 1.44, .09], [.13, 1.3, .11]], .016), weed([[-.2, 1.49, .02], [-.26, 1.38, .06], [-.27, 1.22, .05], [-.3, 1.1, .06]], .016)), (x, y, z) => mc(rgb(0x3f5a22), rgb(0x16220e), fbm(x * 40, y * 20, z * 40) * 1.4), 0, .22, { h: .0078, t: 550 })];
  },
};
Object.assign(ZOMBIES, {
  // 胖丧尸：泡胀的厨子，肚皮裂口发绿光，倒下会炸
  z3() {
    const pal = [rgb(0x93a06a), rgb(0x5c6a3e), rgb(0x74523e), rgb(0x3a1a10)], A = anatomy({ gaunt: 0, belly: 1.2 }), H = head({ jaw: .045, tilt: .08 });
    const fat = SU(.09, A.torso, at(ell(.27, .27, .25), [0, 1.1, .06]), at(ell(.23, .17, .17), [0, 1.36, .0]), pair(at(ell(.13, .13, .13), [.13, .93, -.01]))), arms = grow(A.arm, .022), legs = grow(A.leg, .03), sores = [[.1, 1.12, .27, .05], [-.11, 1.22, .24, .042], [.02, .98, .28, .045], [-.17, 1.02, .19, .035], [.19, 1.27, .13, .03]];
    const apron = isect((x, y, z) => abs(fat(x, y, z) - .012) - .009, at(box(.19, .17, .3, .02), [0, .93, .3]), .01);
    return [...headParts(H, 0xb4ff5a, pal), P(SU(.05, A.neck, fat, arms, A.hand, at(ell(.1, .06, .09), [0, 1.52, .02])), (x, y, z) => { let k = 0; for (const s of sores) k = max(k, 1.5 - hypot(x - s[0], y - s[1], z - s[2]) / (s[3] * 1.3)); return mc(skin(pal)(x, y, z), rgb(0x6a2a18), k); }, 0, .34, { h: .0125, t: 2400 }),
      P(U(...sores.map(s => at(sphere(s[3] * .8), [s[0], s[1], s[2] - .005]))), () => rgb(0x9cff3c), 0, .2, { h: .009, t: 380, e: .5 }), P(apron, cloth(0x9a9484, 0x5a5444, 0x4a2a1c, [[[0, 1, .28], .16]]), 0, .8, { h: .011, t: 700 }),
      P(below(above(warp(grow(SU(.05, legs, at(ell(.2, .12, .16), [0, .93, 0])), .014), folds(.007)), rag(.2, .05)), () => .98), cloth(0x3c4248, 0x1c1f22, 0x3a3424), 0, .85, { h: .0125, t: 1100 }), P(SU(.02, A.foot, below(legs, () => .34)), skin(pal, 0), 0, .5, { h: .011, t: 700 })];
  },
  // 船长：首领。三角帽、长外套、触须胡子、藤壶
  z4() {
    const pal = [rgb(0x7f9a92), rgb(0x46605c), rgb(0x54405a), rgb(0x2c1010)], A = anatomy({ gaunt: .3, belly: .5 }), H = head({ jaw: .02, tilt: 0 });
    const big = SU(.09, A.torso, at(ell(.21, .13, .14), [0, 1.4, -.01])), arms = grow(A.arm, .022), coat0 = SU(.06, grow(big, .024), grow(arms, .022), (x, y, z) => { const r = .19 + (1.05 - y) * .28; return max(hypot(x, z * 1.2) - r, y - 1.1, .42 - y) * .8; });
    const coat = cut(holes(above((x, y, z) => max(warp(coat0, folds(.01, .7))(x, y, z), (abs(x) - .55) * .8, -nk(x, y, z)), rag(.5, .08, 12)), 5, .75, 6), at(box(.05, .6, .22, .02), [0, .9, .22]), .03);
    const epa = pair(SU(.02, at(ell(.085, .03, .08), [.215, 1.495, -.005]), ...Array.from({ length: 9 }, (_, i) => { const a = -1.5 + i * .375 + .4; return tube([[.215 + cos(a) * .075, 1.49, sin(a) * .07, .011], [.215 + cos(a) * .1, 1.44, sin(a) * .09, .009]], 3); })));
    const tent = U(...[-3, -2, -1, 0, 1, 2, 3].map(i => tube([[i * .017, 1.585, .13 - abs(i) * .012, .02], [i * .03, 1.5, .165 - abs(i) * .008, .019], [i * .036 + .012 * sin(i * 3), 1.4, .165, .014], [i * .045 + .03 * sin(i * 5 + 1), 1.3 + .03 * sin(i * 2), .185 + .02 * sin(i), .005]], 12)));
    const hat = H.O((x, y, z) => { const a = Math.atan2(x, z), r = hypot(x, z + .02), brim = .165 + .022 * cos(a * 3), up = .075 * (.5 - .5 * cos(a * 3)) + .02; return SU(.012, (x, y, z) => max(ell(.096, .1, .11)(x, y - .07, z + .02), .07 - y), () => max(abs(y - .078 - up * ss(.09, .165, r)) - .011, r - brim) * .75)(x, y, z); });
    const trim = H.O((x, y, z) => { const a = Math.atan2(x, z), r = hypot(x, z + .02), b = .165 + .022 * cos(a * 3), up = .075 * (.5 - .5 * cos(a * 3)) + .02; return hypot(r - b, y - .078 - up) * .8 - .011; });
    return [...headParts(H, 0x7affd8, pal, .5), P(SU(.03, A.neck, big, arms, A.hand), skin(pal), 0, .36, { h: .012, t: 1300 }), P(coat, cloth(0x26334a, 0x10161f, 0x33402e, [[[.05, 1.2, .16], .15]]), 0, .6, { h: .0115, t: 3000 }), P(epa, () => rgb(0xb88a34), 1, .35, { h: .0085, t: 700 }), P(tent, (x, y, z) => mc(rgb(0x5c8478), rgb(0x2a3a40), fbm(x * 30, y * 30, z * 30) * 1.3), 0, .25, { h: .0082, t: 1100 }), P(hat, cloth(0x1c222c, 0x0c0e12, 0x2a3324), 0, .7, { h: .0085, t: 900 }), P(trim, () => rgb(0xb88a34), 1, .35, { h: .0075, t: 700 }),
      P(warp(grow(A.leg, .024), folds(.007)), cloth(0x6a624c, 0x34302a, 0x3a3426), 0, .85, { h: .0125, t: 700 }), P(pair(at(SU(.035, at(cyl(.074, .2, .02), [0, .23, -.02]), at(ell(.058, .05, .07), [0, .05, -.025]), at(ell(.058, .044, .084), [.016, .042, .095])), [.13, 0, 0])), cloth(0x241812, 0x0e0a08, 0x3b3626), 0, .35, { h: .0105, t: 800 }), P(at(torus(.21, .02), [0, 1.0, .02]), () => rgb(0x3a2415), 0, .5, { h: .01, t: 260 })];
  },
  // 玛莎·霍尔特：老猎人。宽檐帽、长风衣、银辫子、红围巾
  h0() {
    const A = anatomy({ gaunt: 0 }), H = human({ fem: 1, age: 1 }), hc = 0xb9b7b0;
    const body = SU(.05, A.torso, at(ell(.15, .1, .1), [0, 1.3, .02]), at(ell(.17, .11, .115), [0, .95, -.005]));
    const coat0 = SU(.06, grow(body, .026), grow(A.arm, .024), (x, y, z) => { const r = .17 + (1.08 - y) * .24; return max(hypot(x, z * 1.15 + .02) - r, y - 1.12, .3 - y) * .8; });
    const coat = cut((x, y, z) => max(warp(coat0, folds(.008, .8))(x, y, z), (abs(x) - .565) * .8, -nk(x, y, z), rag(.33, .015, 10)(x, y, z) - y), (x, y, z) => at(box(.035 + max(0, 1.12 - y) * .12, .7, .25, .02), [0, .72, .26])(x, y, z), .02);
    const cape = isect(grow(coat0, .02), (x, y, z) => max(1.285 + .015 * sin(x * 38) - y - abs(x) * .1, abs(x) - .335, (z - .02) * .6 - abs(x) * .45, -nk(x, y, z)), .008);
    const hat = H.O((x, y, z) => { const r = hypot(x * 1.06, z * .92 + .012), up = .03 * ss(.09, .19, abs(x)) - .018 * ss(.08, .19, abs(z)); return SU(.016, (x, y, z) => max(ell(.09, .125, .105)(x, y - .055, z + .012) , .06 - y, y - .158 + .02 * ss(.035, 0, abs(x))) * .9, () => max(abs(y - .07 - up) - .007, r - .195) * .8)(x, y, z); });
    const band = H.O((x, y, z) => max(abs(hypot(x, (z + .012) * .87) - .09) - .008, abs(y - .087) - .014));
    const scarf = at((x, y, z) => { const a = Math.atan2(x, z); return hypot(hypot(x, z * 1.05) - .088, (y - .008 * sin(a * 3)) * .62) - .029 - .004 * sin(a * 11 + y * 60); }, [0, 1.475, .005]);
    const braid = (x, y, z) => { const f = tube([[.03, 1.66, -.09, .026], [.08, 1.55, -.1, .026], [.14, 1.46, .0, .024], [.125, 1.33, .14, .022], [.12, 1.22, .17, .018], [.12, 1.12, .185, .007]], 16)(x, y, z); return f - .005 * abs(sin(y * 62 + x * 30)); };
    return [...H.parts({ skin: [0xd8a98a, 0xb9826a], eye: 0x4a7a9a, brow: 0xa8a49c, lip: 0xa5605a }), P(SU(.015, A.neck, A.hand), human.skin(0xd8a98a, 0xb9826a), 0, .5, { h: .0095, t: 800 }), P(coat, cloth(0xa5794a, 0x64452a, 0x5a4a34), 0, .7, { h: .011, t: 2600 }), P(cape, cloth(0x8a5f36, 0x553a22, 0x4a3a28), 0, .7, { h: .0085, t: 900 }),
      P(warp(grow(SU(.04, A.leg, at(ell(.15, .1, .11), [0, .95, 0])), .014), folds(.006)), cloth(0x46505a, 0x2a3038, 0x3a3830), 0, .85, { h: .0115, t: 800 }), P(isect(grow(body, .012), (x, y, z) => abs(y - 1.2) - .24), cloth(0xe2dac6, 0xb0a68e, 0x9a8a6a), 0, .8, { h: .011, t: 500 }),
      P(hat, cloth(0x6e4a2a, 0x3e2816, 0x3a2c1c), 0, .7, { h: .0075, t: 1300 }), P(band, () => rgb(0xd9c08a), 0, .5, { h: .006, t: 260 }), P(scarf, cloth(0xc8281c, 0x86160f, 0x6a1a12), 0, .8, { h: .0085, t: 700 }), P(braid, (x, y, z) => mc(rgb(hc), rgb(0x77746c), abs(sin(y * 62 + x * 30)) < .35 ? 1 : fbm(x * 90, y * 40, z * 90) * .5), 0, .55, { h: .0072, t: 600 }), P(SU(.01, H.hairCap(.0), H.O(pair(tube([[.07, .06, .03, .018], [.078, 0, .015, .016], [.07, -.06, -.02, .012]], 8)))), human.hair(hc), 0, .55, { h: .008, t: 500 }),
      P(at((x, y, z) => max(abs(hypot(x, z * 1.35) - .2) - .012, abs(y + x * .75) - .028), [0, 1.24, .0]), cloth(0x4a2e18, 0x2a180c, 0x2a180c), 0, .5, { h: .009, t: 420 }), P(U(...Array.from({ length: 7 }, (_, i) => { const x = -.13 + i * .043; return at(cyl(.0095, .026, .004), [x, 1.24 - x * .75, .02 + Math.sqrt(max(0, .216 ** 2 - x * x)) / 1.35], [0, 0, -.6]); })), () => rgb(0xd8a840), 1, .3, { h: .006, t: 420 }),
      P(boots(1, .19), cloth(0x4a2c18, 0x24140a, 0x3a2a1a), 0, .4, { h: .0105, t: 700 })];
  },
  // 杜克·布兰尼根：码头壮汉。光头、红胡子、皮背心、铁肩甲
  h1() {
    const A = anatomy({ gaunt: 0, belly: .9 }), H = human({ jaw: 1.25, brow: 1.4 }), hc = 0xb5491c;
    const torso = SU(.08, A.torso, at(ell(.235, .15, .15), [0, 1.36, .0]), at(ell(.2, .19, .165), [0, 1.1, .035]), pair(at(sphere(.085), [.215, 1.43, -.01]))), arm = SU(.05, grow(A.arm, .026), pair(at(ell(.062, .075, .066), [.285, 1.32, .005], [0, 0, .7])), pair(at(ell(.05, .07, .054), [.445, 1.155, .005], [0, 0, .75])));
    const legs = grow(A.leg, .032), vest = cut(cut(isect(grow(torso, .02), (x, y, z) => max(abs(y - 1.2) - .25, abs(x) - .2 - (1.3 - y) * .25), .012), pair(at(sphere(.1), [.25, 1.41, 0])), .01), at(box(.055, .4, .2, .02), [0, 1.25, .2]), .015);
    const tat = (x, y, z) => { const d = hypot(abs(x) - .2, y - 1.41), k = human.skin(0xd59a78, 0xb06a50)(x, y, z); return x < -.2 && ((d > .11 && d < .15) || (d > .19 && d < .22) || (d > .36 && d < .4)) ? mc(k, rgb(0x1c2f4a), .85) : k; };
    const plate = at(SU(.01, (x, y, z) => max(abs(ell(.12, .095, .125)(x, y, z)) - .009, -.012 - y + abs(z) * .15), (x, y, z) => max(abs(ell(.128, .105, .118)(x - .035, y + .045, z)) - .008, -.02 - y - .045, .0 - x)), [.235, 1.45, -.01], [0, 0, -.42]);
    const beard = H.O((x, y, z) => { const n = noise(x * 75, y * 12, z * 75); return max(SU(.02, ell(.068, .055, .06), at(ell(.05, .085, .04), [0, -.07, .022]))(x, y + .095, z - .035) - .011 * n - .003, -(ell(.021, .0085, .06)(x, y + .062, z - .09)), (y + .025 - abs(x) * .8) * .7); });
    return [...H.parts({ skin: [0xd59a78, 0xb06a50], eye: 0x4a6a3a, brow: hc, lip: 0x9a5046 }), P(SU(.03, grow(A.neck, .02), torso, arm, grow(A.hand, .006)), tat, 0, .5, { h: .0115, t: 2700 }), P(beard, human.hair(hc), 0, .65, { h: .0072, t: 800 }), P(H.O(at(tube([[-.03, .0, 0, .008], [0, .006, .01, .012], [.03, 0, 0, .008]], 8), [0, -.043, .1])), human.hair(hc), 0, .65, { h: .006, t: 160 }),
      P(vest, cloth(0x3a2416, 0x1c110a, 0x2a1c10), 0, .45, { h: .0095, t: 1500 }), P(plate, (x, y, z) => mc(rgb(0x7a828a), rgb(0x8a4a22), (fbm(x * 18, y * 18, z * 18) - .45) * 3), .9, .45, { h: .0085, t: 700 }), P(at(tube([[.2, 1.38, .12, .011], [.05, 1.28, .19, .011], [-.12, 1.12, .185, .011], [-.2, 1.02, .08, .011]], 14), [0, 0, 0]), () => rgb(0x2a1a10), 0, .5, { h: .008, t: 260 }),
      P((x, y, z) => max(warp(grow(SU(.05, legs, at(ell(.19, .11, .145), [0, .94, .01])), .016), folds(.007))(x, y, z), .15 - y), cloth(0x35506e, 0x1c2c40, 0x3a4048), 0, .85, { h: .012, t: 1100 }), P(at((x, y, z) => max(abs(hypot(x / 1.3, z) - .165) - .012, abs(y) - .026), [0, .995, .01]), () => rgb(0x2a180c), 0, .45, { h: .0095, t: 300 }), P(at(box(.042, .032, .012, .008), [0, .995, .185]), () => rgb(0xd8b050), 1, .25, { h: .007, t: 120 }),
      P(boots(1.2, .17), cloth(0x2c1e14, 0x140c08, 0x3a2a1a), 0, .45, { h: .0105, t: 700 })];
  },
  // 艾芙琳·里德：机械师。红头巾、护目镜、背带裤、背上的油罐
  h2() {
    const A = anatomy({ gaunt: 0 }), H = human({ fem: 1 }), hc = 0xc8561e;
    const body = SU(.05, A.torso, at(ell(.145, .1, .1), [0, 1.3, .02]), at(ell(.168, .11, .115), [0, .95, -.005])), legs = grow(A.leg, .016);
    const pants = SU(.05, legs, at(ell(.17, .13, .125), [0, .96, 0])), overall = U((x, y, z) => max(warp(grow(pants, .02), folds(.008))(x, y, z), .13 - y, y - 1.1), isect(grow(body, .024), (x, y, z) => max(abs(y - 1.19) - .15, abs(x) - .115), .012), pair(isect(grow(body, .026), at(box(.02, .3, .3, .004), [.09, 1.38, 0]), .006)));
    const shirt = (x, y, z) => max(warp(SU(.05, grow(body, .012), grow(A.arm, .017)), folds(.005))(x, y, z), abs(x) - .33 - .01 * sin(y * 40), -nk(x, y, z), .98 - y), hairF = SU(.012, H.hairCap(.01), H.O(SU(.02, at(sphere(.05), [.0, .11, -.1]), at(sphere(.032), [.02, .15, -.13]))), H.O(tube([[.03, .1, .078, .014], [.062, .055, .072, .015], [.074, -.01, .045, .009]], 8)));
    const band = H.O((x, y, z) => max(abs(ell(.087, .1, .106)(x, y - .042, z + .012)) - .0075, abs(y - .075 - z * .25) - .024)), knot = H.O(SU(.012, at(ell(.03, .016, .014), [.03, .11, .085], [0, 0, .5]), at(ell(.03, .016, .014), [-.03, .115, .085], [0, 0, -.5]), at(sphere(.014), [0, .105, .092])));
    const gog = H.O(pair(at(torus(.023, .0065), [.03, .065, .096], [1.35, 0, 0]))), lens = H.O(pair(at(cyl(.021, .004, .002), [.03, .065, .095], [1.35, 0, 0])));
    return [...H.parts({ skin: [0xe2b090, 0xc98468], eye: 0x3a8a5a, brow: 0x9a4416, lip: 0xb8544c, freck: 1 }), P(SU(.015, A.neck, body, A.arm), human.skin(0xe2b090, 0xc98468), 0, .5, { h: .0105, t: 900 }), P(shirt, cloth(0xeae4d4, 0xbab09a, 0x8a7a5a), 0, .8, { h: .0105, t: 900 }), P(overall, cloth(0x1f7a80, 0x124a50, 0x2a3a30), 0, .75, { h: .0105, t: 2300 }),
      P(grow(A.hand, .008), cloth(0x8a5a2a, 0x54341a, 0x3a2614), 0, .6, { h: .0085, t: 700 }), P(hairF, human.hair(hc), 0, .5, { h: .0078, t: 1000 }), P(U(band, knot), (x, y, z) => sin(x * 140) * sin(y * 140 + z * 90) > .55 ? rgb(0xf0e6d0) : rgb(0xc02a20), 0, .8, { h: .0068, t: 800 }), P(gog, () => rgb(0xc89a4a), 1, .3, { h: .005, t: 500 }), P(lens, () => rgb(0x2a4a5a), .2, .1, { h: .005, t: 160 }),
      P(at((x, y, z) => max(abs(hypot(x, z * 1.35) - .182) - .014, abs(y) - .026), [0, 1.0, 0]), cloth(0x6a4020, 0x3a2210, 0x2a180c), 0, .5, { h: .009, t: 300 }), P(U(at(box(.045, .055, .03, .012), [.175, .95, .04]), at(box(.04, .06, .03, .012), [-.175, .945, .03]), at(box(.035, .04, .025, .01), [.1, .955, .125])), cloth(0x7a4c24, 0x4a2c14, 0x2a180c), 0, .55, { h: .009, t: 360 }),
      P(U(at(cyl(.062, .15, .03), [.065, 1.3, -.19]), at(cyl(.062, .15, .03), [-.065, 1.3, -.19])), (x, y, z) => abs(y - 1.3) < .03 ? rgb(0x20201c) : mc(rgb(0xe8a81c), rgb(0x8a4a1a), (fbm(x * 20, y * 20, z * 20) - .5) * 3), .35, .4, { h: .0095, t: 700 }), P(tube([[.07, 1.46, -.19, .013], [.16, 1.5, -.12, .012], [.2, 1.36, -.1, .012], [.17, 1.12, -.08, .012]], 14), () => rgb(0x1a1a18), 0, .5, { h: .008, t: 260 }),
      P(boots(1, .15), cloth(0x5a3a1e, 0x2c1a0c, 0x3a2a1a), 0, .5, { h: .0105, t: 700 })];
  },
  // 诺亚·格雷神父：黑长袍、白领、紫圣带、银十字、宽檐圆帽
  h3() {
    const A = anatomy({ gaunt: 0 }), H = human({ jaw: 1.05, age: 1 }), hc = 0xd6d4cc, sk = [0x7a4a30, 0x54301e];
    const robe0 = SU(.07, grow(A.torso, .024), grow(A.arm, .026), (x, y, z) => { const r = .165 + (1.08 - y) * .16; return max(hypot(x, z * 1.1) - r - .01 * sin(Math.atan2(x, z) * 9) * ss(1, .4, y), y - 1.1, .1 - y) * .85; }, pair(tube([[.42, 1.19, 0, .05], [.5, 1.1, .02, .066], [.54, 1.055, .025, .075]], 6)));
    const robe = (x, y, z) => max(warp(robe0, folds(.006, .7))(x, y, z), abs(x) - .555, -nk(x, y, z)), cape = isect(grow(robe0, .022), (x, y, z) => max(1.25 - y - abs(x) * .12, abs(x) - .37, -nk(x, y, z), min(.02 - abs(x), 9) * (z > 0 ? 1 : -1) - (z > 0 ? 0 : 9)), .008);
    const stole = pair(isect(grow(robe0, .03), (x, y, z) => max(abs(x - .085 - (1.45 - y) * .02) - .03, .55 - y, y - 1.5, -z), .004)), collar = at((x, y, z) => max(abs(hypot(x, z) - .066) - .008, abs(y) - .02), [0, 1.505, .0]);
    const hat = H.O((x, y, z) => SU(.012, (x, y, z) => max(ell(.093, .1, .108)(x, y - .055, z + .012), .06 - y, y - .125), (x, y, z) => max(abs(y - .068 - .008 * ss(.12, .185, hypot(x, z + .012))) - .0075, hypot(x, z + .012) - .185))(x, y, z));
    const beard = H.O((x, y, z) => max(ell(.062, .045, .055)(x, y + .09, z - .036) - .006 * noise(x * 80, y * 20, z * 80) - .002, -(ell(.021, .008, .06)(x, y + .06, z - .09)), (y + .035 - abs(x) * .8) * .7));
    return [...H.parts({ skin: sk, eye: 0x3a2414, brow: hc, lip: 0x7a3c34 }), P(SU(.015, A.neck, A.hand), human.skin(...sk), 0, .5, { h: .0095, t: 800 }), P(robe, cloth(0x2c2a34, 0x18161e, 0x22202a), 0, .75, { h: .0115, t: 2700 }), P(cape, cloth(0x3a3644, 0x1e1c26, 0x2a2834), 0, .7, { h: .0085, t: 900 }), P(stole, (x, y, z) => { const e = abs(abs(x) - .085 - (1.45 - y) * .02); return e > .021 || (abs(y - .66) < .035 && (abs(y - .66) < .009 || e < .007)) || (abs(y - .59) < .008) ? rgb(0xe0b04a) : rgb(0x6a2a9a); }, 0, .55, { h: .0075, t: 1100 }),
      P(collar, () => rgb(0xf4f0e6), 0, .4, { h: .007, t: 220 }), P(U(at(box(.012, .055, .008, .003), [0, 1.21, .178]), at(box(.034, .011, .008, .003), [0, 1.228, .178])), () => rgb(0xe8e8ee), 1, .2, { h: .0055, t: 200 }), P(pair(tube([[.055, 1.47, .1, .005], [.05, 1.36, .165, .005], [.0, 1.265, .178, .005]], 10)), () => rgb(0xe8e8ee), 1, .25, { h: .0045, t: 220 }),
      P(hat, cloth(0x24222c, 0x141218, 0x1c1a22), 0, .6, { h: .0075, t: 1100 }), P(H.O((x, y, z) => max(abs(hypot(x, (z + .012) * .87) - .0935) - .007, abs(y - .084) - .012)), () => rgb(0x7a34ac), 0, .5, { h: .006, t: 240 }), P(beard, human.hair(hc), 0, .7, { h: .0068, t: 500 }), P(H.hairCap(.0), human.hair(hc), 0, .7, { h: .008, t: 400 }), P(boots(1, .08), () => rgb(0x181614), 0, .35, { h: .0105, t: 500 })];
  },
});
/* 蒙皮：最近的骨头加一根相邻的 */
const segD = (p, a, b) => { const d = b.map((v, i) => v - a[i]), h = clamp(d.reduce((s, v, i) => s + v * (p[i] - a[i]), 0) / d.reduce((s, v) => s + v * v, 0)); return hypot(...p.map((v, i) => v - a[i] - d[i] * h)); };
const RAD = [.13, .15, .09, .06, .06, .045, .045, .08, .08, .05, .05, .045, .045];
export function skinOf(p) {
  const d = BONES.map(([a, b], i) => { let v = segD(p, REST[a], REST[b]) / RAD[i]; if (i > 2) { const L = i % 2 === 1; if (L !== p[0] > 0) v += 3; } return max(v, .02); });
  let a = 0; d.forEach((v, i) => { if (v < d[a]) a = i; }); let b = -1; BONES.forEach((B, i) => { if (i !== a && (B[4] === a || BONES[a][4] === i) && (b < 0 || d[i] < d[b])) b = i; });
  const wa = d[a] ** -5, wb = d[b] ** -5; return [a, b, wa / (wa + wb)];
}
