// 小岛、海、天空、光柱
import * as THREE from 'three';
import { U, material, model, geos, scaleOf, LITE, TONE, LIGHT } from './assets.js';
import { AGES } from './ages.js';
const { sin, cos, abs, min, max, hypot, PI, floor } = Math, ss = (a, b, x) => { const k = min(1, max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
let seed = 11; export const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed - 1) / 2147483646 * (b - a); };
const h2 = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); }, vn = (x, y) => { const X = floor(x), Y = floor(y), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y); return (h2(X, Y) * (1 - u) + h2(X + 1, Y) * u) * (1 - v) + (h2(X, Y + 1) * (1 - u) + h2(X + 1, Y + 1) * u) * v; }, fbm = (x, y) => vn(x, y) * .53 + vn(x * 2.1, y * 2.1) * .27 + vn(x * 4.3, y * 4.3) * .13 + vn(x * 8.7, y * 8.7) * .07;
export const shore = a => 26 + 2.0 * sin(a * 2 + 1) + 1.5 * sin(a * 3 + 4) + 1.0 * sin(a * 5) + .5 * sin(a * 9 + 2);
export function rawH(x, z) { const r = hypot(x, z), a = Math.atan2(x, z), s = shore(a), k = r / s; let h = .1 + (fbm(x * .28 + 9, z * .28) - .42) * 1.0 * ss(3.5, 8, r) + (fbm(x * 1.1, z * 1.1) - .5) * .22 * ss(2.6, 5, r); h += (fbm(x * .11 + 3, z * .11) - .45) * 1.5 * ss(8, 15, r); h = h * (1 - ss(.8, 1.0, k)) - ss(.86, 1.14, k) * 1.75; return h; }
const HN = 256, HS = 38, HT = new Float32Array(HN * HN); for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) HT[j * HN + i] = rawH((i / (HN - 1) * 2 - 1) * HS, (j / (HN - 1) * 2 - 1) * HS);
export function H(x, z) { const u = min(HN - 1.01, max(0, (x / HS + 1) / 2 * (HN - 1))), v = min(HN - 1.01, max(0, (z / HS + 1) / 2 * (HN - 1))), i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * HN + i; return (HT[q] * (1 - a) + HT[q + 1] * a) * (1 - b) + (HT[q + HN] * (1 - a) + HT[q + HN + 1] * a) * b; }
export const SEA = -.62, props = []; // 丧尸要绕开的东西 [x,z,r]

export function buildWorld(scene) {
  const out = { lamps: [] }, NR = LITE ? 80 : 110, NA = LITE ? 140 : 190, P = [], C = [], M = [], I = [], mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * min(1, max(0, k))), hx = c => [c >> 16 & 255, c >> 8 & 255, c & 255].map(v => v / 255);
  const pals = AGES.map(a => a.pal.map(hx)), cols = AGES.map(() => []);
  for (let j = 0; j <= NR; j++) for (let i = 0; i < NA; i++) { const r = .8 + (j / NR) ** 1.25 * 34, a = (i + (j % 2) * .5) / NA * PI * 2, x = sin(a) * r, z = cos(a) * r, h = rawH(x, z), n1 = fbm(x * .5, z * .5), n2 = fbm(x * 1.9 + 4, z * 1.9), k = r / shore(a); P.push(x, h, z);
    const cs = pals.map(([MUD, DARK, GR, SAND, WET, STONE]) => { let c = mixc(MUD, DARK, (n2 - .35) * 2.2); c = mixc(c, GR, (n1 - .46) * 5 * ss(4.5, 7, r)); c = mixc(c, STONE, (n2 - .62) * 4); c = mixc(c, SAND, ss(.84, .91, k) * (.6 + n2 * .6)); c = mixc(c, WET, ss(.92, .98, k)); return mixc(c, STONE, 1 - ss(5, 6.6, r + n2 * 2)); });
    const e = .5, conc = (rawH(x + e, z) + rawH(x - e, z) + rawH(x, z + e) + rawH(x, z - e)) / 4 - h, ao = min(1, max(.45, .95 - conc * 4)) * (.5 + .5 * ss(2.2, 3.6, r)); cs.forEach((c, i) => cols[i].push(...c, ao)); M.push(0, (k > .9 ? .4 : .7 + ss(.4, .7, n2) * .25), 0, 0); }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * NA + i, b = j * NA + (i + 1) % NA, c = a + NA, d = b + NA; j % 2 ? I.push(a, c, d, a, d, b) : I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.cols = cols.map(c => new THREE.BufferAttribute(Uint8Array.from(c, v => Math.round(Math.min(1, Math.max(0, v)) * 255)), 4, true)); g.setAttribute('aCol', out.cols[0]); g.setAttribute('aCol2', out.cols[0]); g.setAttribute('aMat', new THREE.Float32BufferAttribute(M, 4)); g.setIndex(I); g.computeVertexNormals();
  const ground = out.ground = new THREE.Mesh(g, material({ det: 1.5, freq: .5, flat: true, age: true })); ground.renderOrder = 3; scene.add(ground);
  out.scenery=[];
  const O = new THREE.Object3D(), inst = (k, list, o = {}) => { const m = new THREE.InstancedMesh(k.isBufferGeometry ? k : geos[k], material({ scale: k.isBufferGeometry ? 1 : scaleOf[k], ...o.mat }), list.length); list.forEach(([x, y, z, rx, ry, rz, s], i) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz, 'YXZ'); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); out.scenery.push(m);m.receiveShadow = true; m.castShadow = o.cast !== false; m.userData.st = m.castShadow; m.frustumCulled = false; (o.to || scene).add(m); return m; };
  const on = (a, r, dy = 0) => [sin(a) * r, H(sin(a) * r, cos(a) * r) + dy, cos(a) * r], clear = (x, z, r) => props.every(([a, b, c]) => hypot(a - x, b - z) > r + c);
  /* 每个时代一套东西，位置相同、样子不同；只有当前时代的会画 */
  const S = {}, add = (k, x, z, ry, s = 1, dy = 0, rx = 0, rz = 0) => (S[k] ??= []).push([x, H(x, z) + dy, z, rx, ry, rz, s]);
  add('big', -17.5, -13.5, .75, 1, -.12, .04, .1); for (const t of [-2.4, -1.2, 0, 1.2, 2.4]) props.push([-17.5 + sin(.75) * t, -13.5 + cos(.75) * t, 1.5]);
  for (const [x, z, r, s] of [[15.4, -4.6, 2.2, 1.15], [-8.6, 17.2, .4, 1.05]]) { add('house', x, z, r, s, -.02); props.push([x, z, 2.7]); }
  for (const [x, z, s] of [[-11.5, -4.5, 1.2], [-19.4, 6.8, 1.3], [9.8, 14.6, 1.25], [12.6, -10.4, 1.1], [-3.5, -18.8, 1.35], [20.4, 7.4, 1.1], [-13.2, 13.6, 1.15], [1.2, 17.4, 1.05]]) { add('tree', x, z, x * 2.3, s, -.16); props.push([x, z, .5]); }
  for (let i = 0; i < 9; i++) { const x = -9.4 + (i % 3) * 1.7 + R(-.2, .2), z = -12.6 + floor(i / 3) * 1.9 + R(-.2, .2); add('stone', x, z, .5 + R(-.2, .2), R(1, 1.25), -.04, R(-.12, .12), R(-.14, .14)); props.push([x, z, .45]); }
  [[11.2, 8.4, -2.2], [-13.4, 6.2, 2.2], [3.2, -13.8, .2]].forEach(([x, z, r], i) => { add('lamp', x, z, r, 1.1, -.05, 0, i === 1 ? .08 : .02); props.push([x, z, .3]); }); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + .1, [x, , z] = on(a, 9.2); add('ring', x, z, a, 1.15, -.05); }
  for (const [x, z, t] of [[3.6, 2.2, 0], [4.15, 1.65, 0], [3.9, 2.75, 1], [-3.7, -2.5, 0], [-14.6, 7.4, 0], [-15.4, 7.8, 1], [10.6, -14.9, 1], [17.4, 1.8, 0], [18.1, 2.4, 0], [6.2, 18.3, 1]]) { t ? add('keg', x, z, x * 3, 1, .27, PI / 2) : add('keg', x, z, x * 5, 1, -.03); props.push([x, z, .42]); }
  for (const [x, z, y, r, s] of [[-3.3, 2.6, 0, .4, 1.1], [-3.95, 2.2, 0, .1, .9], [-3.45, 2.5, .68, .9, .8], [3.2, -3.1, 0, .7, 1], [13.4, 11.2, -.05, .3, 1.2], [4.2, -17.6, -.05, 1.2, 1.2], [18.6, 1.1, -.05, .5, 1.1], [-20.2, 2.2, -.05, .9, 1.2]]) { add('box', x, z, r, s, -.02 + y); props.push([x, z, .5]); }
  for (let q = 0; q < 4; q++) for (let l = 0; l < 3; l++) for (let i = 0; i < 6 - l; i++) { const a = q * PI / 2 + .42 + (i + l * .5) * .118, [x, , z] = on(a, 4.55); add('wall', x + R(-.03, .03), z + R(-.03, .03), a + R(-.1, .1), R(.95, 1.06), .06 + l * .145, R(-.05, .05), R(-.05, .05)); } // 塔前矮墙：四段弧，留出缺口
  for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2 + .3, r = 14.5 + (i % 3) * 2.6, [x, , z] = on(a, r); if (!clear(x, z, .8)) continue; add('bar', x, z, a * 3, 1.05, -.1); props.push([x, z, .7]); } for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + .55, r = 12.2 + (i % 2) * .7, [x, , z] = on(a, r); if (!clear(x, z, 1)) continue; add('fence', x, z, a + PI, 1, -.02); }
  add('extra', 7.6, -7.2, 2.4, 1.1, -.05); add('extra', -6.4, 8.6, -.7, 1, -.05);
  const headOf = k => { const g = geos[k], p = g.attributes.position, m = g.attributes.aMat, v = [0, 0, 0]; let n = 0; for (let i = 0; i < p.count; i++) if (m.getZ(i) > .5) { n++; v[0] += p.getX(i); v[1] += p.getY(i); v[2] += p.getZ(i); } return v.map(q => q / (n || 1) * scaleOf[k]); };
  out.sets = AGES.map((A, q) => { const G = new THREE.Group(); scene.add(G); for (const k in S) { const name = A.set[k === 'ring' ? 'lamp' : k]; if (!name) continue; let list = S[k]; if (k === 'wall') list = list.map(l => [...l.slice(0, 6), l[6] * (A.set.wallS || 1)]); if (k === 'bar' && name === 'cart') list = list.filter((_, i) => i % 2 === 0); if (k === 'keg' && q === 0) list = list.map(l => l[3] ? [l[0], l[1] - .25, l[2], 0, l[4], 0, l[6]] : l); if (k === 'big' && q !== 2) list = list.map(l => [l[0], l[1] + (q === 3 ? .1 : 0), l[2], 0, l[4], 0, q === 1 ? 1.1 : 1]); const m = inst(name, list, { to: G }); if (k === 'bar' && name === 'cart') inst('stakes', S[k].filter((_, i) => i % 2), { to: G }); if (k === 'ring') G.userData.ring = m; if (k === 'lamp' || k === 'ring') { const h = headOf(name); G.userData[k + 'At'] = list.map(l => { const v = new THREE.Vector3(...h).multiplyScalar(l[6]).applyEuler(new THREE.Euler(l[3], l[4], l[5], 'YXZ')); return [l[0] + v.x, l[1] + v.y, l[2] + v.z]; }); } }
    if (q === 2) { const [x, , z] = on(.62, 24.6); inst('pier', [[x, -.2, z, 0, .62, 0, 1.25]], { to: G }); inst('anchor', [[16.5, H(16.5, -11.2) - .1, -11.2, .35, .8, .35, 1.6]], { to: G }); } if (q === 1) { const [x, , z] = on(.62, 24.6); inst('pier', [[x, -.2, z, 0, .62, 0, 1.25]], { to: G }); } G.visible = q === 0; return G; }); props.push([16.5, -11.2, .5]);
  // 岩石、碎石、铺路石、草
  const rk = [[], [], []]; for (let i = 0; i < (LITE ? 100 : 150); i++) { const a = R(0, 6.283), k = R() < .7 ? R(.86, 1.08) : R(.42, .86), r = shore(a) * k, [x, y, z] = on(a, r), s = R(.35, 1) * (k > .9 ? 2.3 : 1.2); if (!clear(x, z, s * .5)) continue; if (s > .95 && k < 1.02 && R() < .5) continue; rk[i % 3].push([x, y + s * .05, z, R(-.3, .3), R(0, 6.28), R(-.3, .3), s]); if (s > .8 && k < 1) props.push([x, z, s * .42]); } rk.forEach((l, i) => inst('rock' + i, l));
  // 铺路石：八边圆角石块，顶面微拱，看不见的底面不做
  const cob = new THREE.BufferGeometry(); { const Pp = [], c = [], mm = [], Ii = [], rg = [[0, .4], [.74, .37], [.94, .24], [1.02, -.3]]; rg.forEach(([r, y], k) => { for (let i = 0; i < (k ? 8 : 1); i++) { const a = (i + .5) / 8 * PI * 2, q = r / (abs(cos(a)) ** 5 + abs(sin(a)) ** 5) ** .2 * (1 + .07 * sin(i * 2.7 + 1)); Pp.push(cos(a) * q, y, sin(a) * q); c.push(.36, .345, .32, [1, .95, .72, .3][k]); mm.push(0, .72, 0, 0); } }); for (let i = 0; i < 8; i++) { const n = (i + 1) % 8; Ii.push(0, 1 + n, 1 + i); for (let k = 0; k < 2; k++) { const a = 1 + k * 8 + i, b = 1 + k * 8 + n; Ii.push(a, b, b + 8, a, b + 8, a + 8); } } cob.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); cob.setAttribute('aCol', new THREE.Float32BufferAttribute(c, 4)); cob.setAttribute('aMat', new THREE.Float32BufferAttribute(mm, 4)); cob.setIndex(Ii); cob.computeVertexNormals(); }
  const cb = []; for (let r = 2.75; r < 6.3; r += .3) { const n = floor(PI * 2 * r / .33); for (let i = 0; i < n; i++) { const a = (i + R(-.12, .12)) / n * PI * 2; if (R() < (r - 4.2) * .42) continue; const [x, y, z] = on(a, r + R(-.03, .03)); cb.push([x, y - .012 + R(-.015, .012), z, R(-.08, .08), a + R(-.12, .12), R(-.08, .08), R(.142, .166)]); } } for (let i = 0; i < 260; i++) { const a = R(0, 6.28), r = R(6, 23), [x, y, z] = on(a, r); cb.push([x, y, z, R(0, 3), R(0, 6), R(0, 3), R(.05, .13)]); } inst(cob, cb, { cast: false });
  const gs = []; for (let i = 0; i < (LITE ? 450 : 900); i++) { const a = R(0, 6.28), r = R(5.2, 22.5), [x, y, z] = on(a, r); if (fbm(x * .5, z * .5) < .47 || r / shore(a) > .82) continue; gs.push([x, y - .02, z, 0, R(0, 6.28), 0, R(1.1, 2.1)]); } inst('grass', gs, { cast: false, mat: { sway: true, side: THREE.DoubleSide } });
  /* 天气：萤火虫、落叶、雨、雪、光尘，全在显卡里算，一次画完 */
  { const n = LITE ? 220 : 420, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = R(); g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); const u = out.wx = { wV: { value: new THREE.Vector4() }, wC: { value: new THREE.Vector4() }, wB: { value: 0 }, wK: { value: 1 } };
    const m = out.rain = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, ...u }, vertexShader: `attribute vec4 a;uniform vec4 wV,wC;uniform float uT,wB,wK,bK;uniform vec3 bD,bCol;uniform vec2 bC;uniform sampler2D tLM;varying vec2 u;varying vec3 c;void main(){float y=mod(a.y*15.-uT*wV.x*(.8+a.w*.4),15.);vec3 w=vec3((a.x-.5)*58.,y-.3,(a.z-.5)*58.);w.xz+=wV.y*vec2(sin(uT*.6+a.w*40.+y*.5),cos(uT*.5+a.w*60.+y*.4));u=position.xy*2.;vec4 p=viewMatrix*vec4(w,1.);float s=wV.w*(.6+a.w*.8);vec3 d=normalize((viewMatrix*vec4(.1,1.,0.,0.)).xyz);p.xyz+=vec3(position.x*s,0.,0.)+(wV.z>1.5?d*position.y*s*wV.z:vec3(0.,position.y*s,0.));vec3 L=normalize(w-vec3(0.,7.3,0.));float k=wC.w*mix(1.,pow(.5+.5*sin(uT*1.4+a.w*50.),4.),wB);c=wC.rgb*(k+dot(texture2D(tLM,w.xz/76.+.5).rgb,vec3(.09))+bCol*smoothstep(bC.x,bC.y,dot(L,bD))*bK*.5)*wK*smoothstep(0.,1.5,15.-y);gl_Position=projectionMatrix*p;}`, fragmentShader: 'varying vec2 u;varying vec3 c;void main(){float d=max(0.,1.-dot(u,u));gl_FragColor=vec4(c*d,1.);}' })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); }
  // 换时代：颜色、天气、灯光的底色
  out.look = i => { const A = AGES[i], w = A.wx; out.wx.wV.value.set(w.v, w.sway, w.st, w.s); out.wx.wC.value.set(...w.c, w.self); out.wx.wB.value = w.blink; out.rain.geometry.instanceCount = min(LITE ? 220 : 420, w.n); U.gT.value.setRGB(...A.grass); };
  out.look(0);

  out.big = AGES.flatMap(a => ['big', 'house', 'tree', 'bar', 'stone'].map(k => geos[a.set[k]])); // 主灯的影子只算这些大件和丧尸
  /* 海 */
  const ht = new THREE.DataTexture(Uint16Array.from(HT, THREE.DataUtils.toHalfFloat), HN, HN, THREE.RedFormat, THREE.HalfFloatType); ht.magFilter = ht.minFilter = THREE.LinearFilter; ht.needsUpdate = true; const sg = new THREE.RingGeometry(9, 220, 90, 34); { const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = hypot(x, y), q = 9 + max(0, (r - 9) / 211) ** 2.2 * 211; p.setXY(i, x / r * q, y / r * q); } } sg.rotateX(-PI / 2);
  const sea = out.sea = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, uniforms: { ...U, tH: { value: ht }, bP: { value: new THREE.Vector3(0, 7.3, 0) } },
    vertexShader: `uniform float uT;varying vec3 vW;void main(){vec3 p=position;p.y=${SEA}+.055*sin(p.x*.9+uT*1.1)+.05*sin(p.z*1.15-uT*.9+p.x*.4)+.04*sin((p.x+p.z)*2.+uT*1.7);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `${LIGHT}uniform float uT,bK;uniform vec4 xD[3];uniform vec3 bCol;uniform float xC;uniform sampler2D tDet;uniform highp sampler2D tH;uniform vec3 bP,bD;uniform vec2 bC;varying vec3 vW;
      void main(){vec2 p=vW.xz;vec4 a=texture2D(tDet,p*.045+vec2(uT*.008,uT*.005)),b=texture2D(tDet,p*.11-vec2(uT*.013,-uT*.009)),c=texture2D(tDet,p*.31+vec2(-uT*.02,uT*.024));float d=length(vW-cameraPosition),lod=1./(1.+d*.02);
        vec2 g=(a.rg-.502)*1.1+(b.rg-.502)*.9*lod+(c.rg-.502)*.5*lod;vec3 n=normalize(vec3(-g.x*1.35,1.,-g.y*1.35)),v=normalize(cameraPosition-vW),r=reflect(-v,n);float f=.025+.975*pow(1.-max(0.,dot(n,v)),5.);
        float h=texture2D(tH,clamp(p/${(HS * 2).toFixed(1)}+.5,0.,1.)).r,dep=max(0.,vW.y-h);if(abs(p.x)>${HS}.||abs(p.y)>${HS}.)dep=2.;
        vec3 sky=mix(vec3(.03,.06,.105),vec3(.14,.23,.34),pow(1.-max(0.,r.y),4.));sky*=aT*mix(amb*1.35,1.,dawn);sky=mix(sky,vec3(.75,.42,.28),dawn*.6);vec3 col=mix(vec3(.05,.13,.14),vec3(.012,.04,.062),smoothstep(0.,1.4,dep))*(1.+dawn*2.)*mix(amb*1.1,1.,dawn);col=mix(col,sky,f);
        vec3 ml=normalize(vec3(-.52,.62,-.58));col+=vec3(.55,.75,1.)*pow(max(0.,dot(r,ml)),36.)*.22*lod;
        vec3 L=vW-bP;float ld=length(L);L/=ld;float cone=smoothstep(bC.x,bC.y,dot(L,bD))*bK;for(int i=0;i<3;i++)cone+=smoothstep(xC,mix(xC,1.,.45),dot(L,xD[i].xyz))*xD[i].w;cone=min(cone,1.3);vec3 W=bCol;col+=cone*W*(vec3(.16,.3,.26)*(.4+a.b)+pow(max(0.,dot(r,-L)),24.)*1.6);
        float sw=sin(dep*8.-uT*1.1+a.a*5.)*.5+.5,fo=smoothstep(.55,.0,dep)*smoothstep(.36,.7,b.a*.55+c.a*.3+sw*.25)+smoothstep(.07,.0,dep)*.6;vec3 lm=texture2D(tLM,p/76.+.5).rgb;if(abs(p.x)>37.||abs(p.y)>37.)lm=vec3(0.);col+=lm*(vec3(.05,.09,.09)+.25*pow(max(0.,1.-r.y),2.));col+=fo*(vec3(.17,.23,.28)*(1.+dawn*3.)*mix(amb*1.1,1.,dawn)+(cone*W+lm)*.6);
        float fog=1.-exp(-d*d*.000045);col=mix(col,mix(vec3(.012,.024,.04),vec3(.5,.3,.24),dawn),fog);gl_FragColor=vec4(col,smoothstep(0.,.16,dep+fo*.1)*.97);${TONE}}` })); sea.renderOrder = 1; scene.add(sea);
  /* 天空 */
  const dome = out.dome = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 v;uniform sampler2D tDet;uniform float uT,dawn,red;uniform vec3 aT;void main(){vec3 d=normalize(v);float y=max(d.y,.0);vec2 p=d.xz/(y+.22);float c=smoothstep(.35,.85,texture2D(tDet,p*.09+uT*.0007).a*.6+texture2D(tDet,p*.23-uT*.001).a*.4);vec3 ml=normalize(vec3(-.52,.36,-.68));float m=dot(d,ml);
    vec3 s=mix(vec3(.014,.026,.044),vec3(.005,.009,.019),smoothstep(0.,.6,y));s=mix(s,mix(vec3(.95,.45,.22),vec3(.16,.2,.32),smoothstep(0.,.45,y)),dawn);float disc=smoothstep(.9991,.9994,m);s+=disc*vec3(2.2,2.5,2.8)*(.75+.5*texture2D(tDet,d.xy*4.).a)*(1.-c*.85)*(1.-dawn);s+=vec3(.12,.17,.25)*pow(max(0.,m),70.)*(1.-dawn);
    s*=mix(vec3(1.),aT,.8)*mix(vec3(1.),vec3(2.2,.55,.45),red);s=mix(s,vec3(.022,.032,.048)+vec3(.07,.1,.14)*pow(max(0.,m),9.)+dawn*vec3(.45,.24,.2),c*smoothstep(0.,.12,y)*.8);gl_FragColor=vec4(s,1.);${TONE}}` })); dome.renderOrder = 4; scene.add(dome);
  return out;
}
/* 光柱：能看见的那一束 */
export function beamMesh(half, len = 46, both = true) {
  const g = new THREE.CylinderGeometry(.34, .34 + Math.tan(half) * len, len, 56, 24, true).translate(0, -len / 2, 0).rotateX(-PI / 2), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: both ? THREE.DoubleSide : THREE.FrontSide, blending: THREE.AdditiveBlending, uniforms: { ...U, k: { value: 1 } }, vertexShader: 'varying vec3 vN,vV,vW;varying float vL;varying vec2 vA;void main(){vA=normalize(position.xy);vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;vW=(modelMatrix*vec4(position,1.)).xyz;vL=position.z/' + len.toFixed(1) + ';gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec3 vN,vV,vW;varying float vL;varying vec2 vA;uniform float uT,k;uniform vec3 bCol;uniform sampler2D tDet;void main(){float f=abs(dot(normalize(vN),normalize(vV))),e=pow(f,1.6)*(exp(-vL*6.)*.5+.13*(1.-vL))*smoothstep(-.2,2.2,vW.y)*smoothstep(1.,.5,vL)*k;if(e<.005)discard;float d=texture2D(tDet,vW.xz*.05+vec2(uT*.012,vW.y*.09)).a*.6+texture2D(tDet,vW.xy*.12-vec2(uT*.02,0.)).a*.4;float ray=.72+.56*texture2D(tDet,vA*.11+vec2(uT*.01,.3)).a;float mote=smoothstep(.8,.95,texture2D(tDet,vW.xz*.55+vec2(uT*.03,vW.y*.6)).b)*(1.-vL);float a=e*ray*(.4+d);gl_FragColor=vec4(bCol*(a+a*mote*1.6),1.);}` })); m.frustumCulled = false; m.renderOrder = 5; return m;
}

// 改变网格和寻路共用的高度场。始终从初始高度重算，切图不会叠加变形。
const originalHeight = HT.slice();
export function reshape(world, map) {
  const tile = world.ground.geometry, p = tile.attributes.position;
  const orig = tile.userData.high ??= Array.from({length:p.count},(_,i)=>p.getY(i));
  const height = (x,z,h) => {
    const d = hypot(x,z);
    if (map===1 && x>11) {
      const isle=hypot(x-21,z);
      return Math.max(-2,Math.min(h, 11-x),Math.min(.3,8-isle), Math.abs(z)<1.6 && x<18?.3:-2);
    }
    if (map===7) return Math.min(.32,14-Math.abs(x),26-Math.abs(z));
    if (map===8) return Math.min(h,22-d);
    if (map===3) return Math.min(h,.32-.065*Math.max(0,d-13));
    if (map===2 && Math.abs(z)<4 && Math.abs(x)<29) return Math.max(h,.15);
    return h;
  };
  for(let i=0;i<HT.length;i++) HT[i]=height((i%HN/(HN-1)*2-1)*HS,(Math.floor(i/HN)/(HN-1)*2-1)*HS,originalHeight[i]);
  for(let i=0;i<p.count;i++) p.setY(i,height(p.getX(i),p.getZ(i),orig[i]));
  p.needsUpdate=true;
  tile.computeVertexNormals();
  // 原岛装饰跟随地形。把没入水下的障碍同时从碰撞表中移除。
  const original=world.propList??=props.slice();
  const coast=(x,z)=>map===7 && Math.abs(x)>12 || map===1&&x>11 || H(x,z)<-.62;
  props.splice(0,props.length,...original.filter(([x,z])=>!coast(x,z)));
  for(const mesh of world.scenery){
    const buf=mesh.instanceMatrix;
    const a=mesh.userData.original??=buf.array.slice();
    buf.array.set(a);
    for(let j=0;j<buf.count;j++){
      const i=j*16,x=a[i+12],z=a[i+14];
      if(coast(x,z))buf.array[i+13]=-100;
      else if(map)buf.array[i+13]+=H(x,z)-rawH(x,z);
    }
    buf.needsUpdate=true;
  }
  const tex=world.sea.material.uniforms.tH.value;
  tex.image.data.set(Uint16Array.from(HT, THREE.DataUtils.toHalfFloat)); tex.needsUpdate=true;
}
