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
// 脸按真人比例分层雕：眼窝先挖下去，眼球外面包一层真的眼皮（睁多大、眼角往哪挑都能调），眉、鼻翼、人中、唇线、法令纹各有形状。左右故意差一点点，表情才活
function human({ jaw = 1, fem = 0, brow = 1, age = 0, open = 1, smirk = .5, lift = .4, tilt = 0 } = {}) {
  const O = f => at(f, HC, null, 1.12), jw = jaw * (fem ? .86 : 1), EX = .0315, EY = .0095, EZ = .0705, mirX = f => (x, y, z) => f(abs(x), y, z, x > 0 ? 1 : -1);
  const sk = SU(.036, at(ell(.0765, .088, .095), [0, .046, -.014]), at(ell(.06, .062, .058), [0, -.018, .026]), at(ell(.05 * jw, .034, .046), [0, -.076, .028]), at(ell((fem ? .015 : .023) * jw, .016, .017), [0, fem ? -.099 : -.106, fem ? .06 : .062]), pair(at(ell(.021, .014, .023), [.041, -.013, .0535], [0, .5, -.25])), ...(fem ? [pair(at(ell(.02, .026, .022), [.031, -.045, .05]))] : [pair(at(sphere(.018), [.049 * jw, -.066, .008]))]));
  const rid = pair(tube([[.007, .0265, .0875, .0085 * brow], [.03, .0325, .083, .0085 * brow], [.057, .024, .06, .006]], 8)), nz = fem ? .8 : 1.02, nose = SU(.009, tube([[0, .026, .08, .0075 * nz], [0, .006, .093, .0072 * nz], [0, -.018, .107, .0088 * nz], [0, -.031, .1125, .0112 * nz]], 12), pair(at(ell(.0088 * nz, .008, .0105), [.0135 * nz, -.0345, .0965])));
  const mouth = at(ell(.03, .02, .017), [0, -.066, .0765]), ear = fem ? pair(at(sphere(.012), [.058, 0, -.006])) : pair(at(cut(ell(.0095, .028, .0175), at(ell(.007, .018, .0105), [.0085, .003, .002]), .006), [.079, -.002, -.006], [0, .45, -.12]));
  let f = SU(.014, sk, rid, nose, mouth, ear); f = cut(f, pair(at(ell(.0225, .013, .0135), [EX, EY, .0985], [0, .22, 0])), .016); f = cut(f, pair(at(ell(.0042, .003, .0065), [.0068 * nz, -.0425, .103])), .003); f = cut(f, at(ell(.0036, .011, .004), [0, -.0505, .1015]), .006);
  if (!fem) f = cut(f, pair(tube([[.0205, -.033, .0985, .0012], [.029, -.05, .0905, .0018], [.034, -.068, .079, .001]], 8)), .009); if (age) f = cut(f, U(tube([[-.028, .062, .0815, .0007], [0, .0645, .0868, .001], [.028, .062, .0815, .0007]], 8), tube([[-.024, .074, .079, .0006], [0, .076, .0835, .0009], [.024, .074, .079, .0006]], 8)), .005);
  // 眼皮：比眼球大一圈的壳，前面开一道杏仁形的口子
  const up = (.0064 + fem * .0012) * open, lo = .0042 + fem * .0003, slant = fem ? .16 : .03, edge = (X, k) => k * max(0, 1 - (X / .0152) ** 2) ** .8 + slant * X, lidF = mirX((x, y, z) => { const X = x - EX, Y = y - EY, Z = z - EZ, r = hypot(X, Y, Z), h = Z < .002 ? .01 : max(Y - edge(X, up), edge(X, -lo) - Y); return max(r - .0178, .0156 - r, -h * .8, .0005 - Z); });
  const head = cut(f, pair(at(sphere(.0171), [EX, EY, EZ])), .0015), eye = pair(at(sphere(.0158), [EX, EY, EZ])), iris = pair(at(isect(sphere(.0163), (x, y, z) => .0135 - z, .0005), [EX, EY, EZ])), glint = U(at(sphere(.0016), [EX + .003, EY + .0034, EZ + .0153]), at(sphere(.0016), [-EX + .003, EY + .0034, EZ + .0153]));
  const onEye = (X, Y, r = .0179) => [EX + X, EY + Y, EZ + Math.sqrt(max(0, r * r - X * X - Y * Y))], lash = pair(tube([...[-.0138, -.009, 0, .008, .0145].map((X, i) => [...onEye(X, edge(X, up) + .0004), fem ? [.0006, .0012, .0015, .0017, .0013][i] : .0009]), ...(fem ? [[EX + .0198, EY + slant * .015 + .0045, EZ + .0075, .0004]] : [])], 16));
  const my = -.0665, c1 = my + .0035 * smirk, c2 = my + .0075 * smirk, W = fem ? .0215 : .0255, lipU = tube([[-W, c1, .0835, .0012], [-.0125, my + .003, .0935, .0036 + fem * .0009], [-.0045, my + .0047, .0975, .0038 + fem * .0008], [0, my + .0036, .0978, .0036], [.0045, my + .0047, .0975, .0038 + fem * .0008], [.0125, my + .0033, .0935, .0036 + fem * .0009], [W, c2, .0835, .0012]], 24), lipD = tube([[-W + .002, c1 - .0006, .0835, .001], [-.012, my - .0052, .093, .0036 + fem * .001], [0, my - .0066, .0962, .0046 + fem * .0012], [.012, my - .005, .093, .0036 + fem * .001], [W - .002, c2 - .0006, .0835, .001]], 20), seam = tube([[-W - .0015, c1, .0838, .0009], [-.012, my - .0004, .0965, .0013], [0, my - .0012, .1003, .0014], [.012, my, .0965, .0013], [W + .0015, c2 + .0004, .0838, .0009]], 24);
  const bt = (fem ? .0031 : .0042) * brow, bw = (m, l) => tube([[m * .0095, .0285 + (fem ? .002 : -.001) + l * .3 - tilt * .003, .0985, bt], [m * .024, .0355 + (fem ? .0035 : .0005) + l, .095, bt * 1.1], [m * .041, .037 + (fem ? .0045 : 0) + l, .0815, bt * .85], [m * .0555, .0295 + (fem ? .003 : 0) + l * .7, .0645, bt * .5]], 14), br = warp(U(bw(-1, 0), bw(1, .0045 * lift)), (x, y, z) => .0004 * sin(x * 900 + y * 500));
  const cap = g => O((x, y, z) => max(ell(.083 + g, .095 + g, .103 + g)(x, y - .044, z + .018) - .003 * sin(Math.atan2(x, z) * 40 + y * 60), (.0 + .062 * ss(-.03, .07, z) - y) * .7));
  return { O, skull: SU(.014, sk, ear), hairCap: cap, parts: o => { const col = (x, y, z) => { let c = human.skin(...o.skin)(x, y, z); const Y = (y - HC[1]) / 1.12, X = abs(x) / 1.12, Z = (z - HC[2]) / 1.12, e = hypot(X - EX, Y - EY, Z - EZ), dk = rgb(o.shade ?? 0x7a3c2a);
      c = mc(c, rgb(0xc8543e), (1 - hypot(X - .045, Y + .02, Z - .066) / .032) * (fem ? .42 : .3) + (1 - hypot(X, Y + .033, Z - .112) / .017) * .3); c = mc(c, dk, (1 - hypot(X - .02, (Y - .017) * 1.3, Z - .085) / .02) * .35 + (1 - hypot((X - .013), Y + .043, Z - .1) / .011) * .4 + (1 - hypot(X * .5, Y + .083, Z - .085) / .008) * .3); if (Y > .0 && Y < .03 && Z > .05 && X < .006) c = mc(c, rgb(0xffe2c4), .22);
      if (o.stub) c = mc(c, rgb(o.stub), .5 * ss(-.028, -.05, Y) * ss(-.02, .03, Z) * (.75 + .5 * noise(x * 160, y * 160, z * 160)) * (1 - ss(.03, .012, hypot(X, (Y + .066) * 1.7)) * .8)); if (o.freck && Y < .005 && Y > -.035 && noise(x * 210, y * 210, 4) > .74) c = mc(c, rgb(0x9a5030), .55);
      if (e < .0215 && Z > EZ) c = mc(c, Y > EY ? rgb(o.lid ?? 0x9a5a44) : dk, Y > EY ? (o.lid ? .85 : .5) : .28); if (o.paint) c = o.paint(c, X, Y, Z, x) || c; return c; }; return [P(O(head), col, 0, .46, { h: .0044, t: 3300 }), P(O(lidF), col, 0, .42, { h: .0021, t: 1500 }), P(O(eye), (x, y, z) => mc(rgb(0xf2ece2), rgb(0xc89a90), ss(.009, .016, hypot(abs(x) / 1.12 - EX, (y - HC[1]) / 1.12 - EY)) * .7), 0, .12, { h: .004, t: 260 }), P(O(iris), (x, y) => { const r = hypot(abs(x) / 1.12 - EX, (y - HC[1]) / 1.12 - EY); return r < .0034 ? rgb(0x070506) : r > .0074 ? mc(rgb(o.eye), rgb(0x0a0808), .75) : mc(rgb(o.eye), rgb(0xffffff), ss(.002, -.006, (y - HC[1]) / 1.12 - EY) * .3); }, 0, .08, { h: .0016, t: 420 }), P(O(glint), () => rgb(0xffffff), 0, .1, { h: .0014, t: 60, e: .35 }),
    P(O(lash), () => rgb(fem ? 0x120a0c : 0x2a1812), 0, .6, { h: .0016, t: 600 }), P(O(U(lipU, lipD)), (x, y) => mc(rgb(o.lip), rgb(o.lip).map(v => v * .62), (y - HC[1]) / 1.12 > my ? .55 : .05), 0, fem ? .24 : .5, { h: .0023, t: 1100 }), P(O(seam), () => rgb(0x3a1410), 0, .7, { h: .0016, t: 420 }), P(O(br), human.hair(o.brow), 0, .8, { h: .0024, t: 800 })]; } };
}
/* 握紧的手：按小臂方向搭一个小坐标系来捏。fist 竖着攥（弓、枪把、法杖），cradle 掌心朝上托（护木） */
const HD = [.676, -.723, .14], HS_ = [.737, .663, -.129], HT = [.0, .19, .982], HO = [.6165, .968, .037], hf = f => (x, y, z) => { const a = x - HO[0], b = y - HO[1], c = z - HO[2]; return f(a * HD[0] + b * HD[1] + c * HD[2], a * HS_[0] + b * HS_[1] + c * HS_[2], a * HT[0] + b * HT[1] + c * HT[2]); };
const wrist = tube([[-.075, 0, 0, .026], [-.045, .006, 0, .027], [-.02, .014, 0, .026]], 6);
const fist = hf(SU(.009, SU(.018, wrist, at(ell(.031, .017, .036), [-.012, .021, 0], [0, 0, -.25])), ...[0, 1, 2, 3].map(i => tube([[.012, .025, .0285 - i * .0185, .0112 - i * .0004], [.034, .008, .028 - i * .0182, .0118 - i * .0004], [.029, -.02, .027 - i * .018, .0112 - i * .0004], [.006, -.026, .026 - i * .0178, .0098 - i * .0004]], 10)), tube([[-.024, .008, .026, .0135], [-.012, -.016, .036, .0128], [.012, -.03, .036, .0108]], 8)));
const cradle = hf(SU(.009, SU(.018, wrist, at(ell(.036, .03, .0145), [.0, .0, -.0275])), ...[0, 1, 2, 3].map(i => tube([[.03 - i * .0185, -.018, -.029, .0112], [.031 - i * .0185, -.036, -.013, .0112], [.031 - i * .0185, -.037, .01, .0104], [.03 - i * .0185, -.027, .026, .009]], 10)), tube([[-.018, .022, -.022, .0135], [-.004, .036, -.002, .0125], [.01, .034, .018, .0105]], 8)));
const side = (l, r) => (x, y, z) => x > 0 ? l(x, y, z) : r(-x, y, z);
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
});
/* 蒙皮：最近的骨头加一根相邻的 */
const segD = (p, a, b) => { const d = b.map((v, i) => v - a[i]), h = clamp(d.reduce((s, v, i) => s + v * (p[i] - a[i]), 0) / d.reduce((s, v) => s + v * v, 0)); return hypot(...p.map((v, i) => v - a[i] - d[i] * h)); };
const RAD = [.13, .15, .09, .06, .06, .045, .045, .08, .08, .05, .05, .045, .045];
export function skinOf(p) {
  const d = BONES.map(([a, b], i) => { let v = segD(p, REST[a], REST[b]) / RAD[i]; if (i > 2) { const L = i % 2 === 1; if (L !== p[0] > 0) v += 3; } return max(v, .02); });
  let a = 0; d.forEach((v, i) => { if (v < d[a]) a = i; }); let b = -1; BONES.forEach((B, i) => { if (i !== a && (B[4] === a || BONES[a][4] === i) && (b < 0 || d[i] < d[b])) b = i; });
  const wa = d[a] ** -5, wb = d[b] ** -5; return [a, b, wa / (wa + wb)];
}
// 伙伴的头是硬的：脖子以上整块跟着头骨，不和上身混，侧身转头时面具才不会被拧歪
export function crewSkin(p) {
  const r = hypot(p[0], p[2]), y0 = 1.505 + .4 * max(0, r - .11);
  if (p[1] > y0 && (r < .27 || p[1] > 1.88)) { const k = min(1, (p[1] - y0) / .05); return [2, 1, k * k * (3 - 2 * k)]; }
  return skinOf(p);
}
export { P, cap, anatomy, head, headParts, HC, SK, skin, cloth, folds, rag, above, below, holes, nk, hair, human, boots, rgb, mc, fbm, fist, cradle, side };
