// 招募：用补给招兵，按兵种晋升。阵位按兵种分圈，倒下的人下一波归队
import * as THREE from 'three';
import { geos, scaleOf, material } from './assets.js';
import { H } from './world.js';
const { sin, cos, max, min, hypot, atan2, PI } = Math, R = (a = 0, b = 1) => a + Math.random() * (b - a), damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export const CLASSES = [
  { id: 'rifle', name: '步枪手', cost: 30, up: 50, hp: 30, r: 10.2, range: 18, cd: 1.05, dmg: 2.4, gun: [1, 1], text: '射程中等，火力稳定' },
  { id: 'shot', name: '霰弹手', cost: 45, up: 60, hp: 65, r: 13.2, range: 8.5, cd: 1.5, dmg: 3.6, gun: [1.5, .72], text: '站在最前面，一枪打一片，很扛打' },
  { id: 'snipe', name: '狙击手', cost: 70, up: 80, hp: 20, r: 6.4, range: 32, cd: 2.7, dmg: 15, gun: [.9, 1.35], text: '射程覆盖全岛，专打胖丧尸和首领' },
  { id: 'lamp', name: '提灯兵', cost: 50, up: 55, hp: 45, r: 15.6, range: 0, light: 5.4, hold: 1, text: '照亮身边一圈，圈里的战友打得更快' },
  { id: 'medic', name: '医护兵', cost: 60, up: 60, hp: 35, r: 8.2, range: 0, heal: 3, hold: 2, text: '治疗附近战友，还会慢慢修塔' },
];
export const MAXRANK = 4, O = new THREE.Object3D();
export class Crew {
  constructor(scene, horde, fx) {
    this.h = horde; this.fx = fx; const inst = (k, n) => { const m = new THREE.InstancedMesh(geos[k], material({ scale: scaleOf[k] }), n); m.frustumCulled = false; scene.add(m); return m; }; this.guns = inst('rifle', 32); this.lan = inst('lantern', 32); this.kit = inst('medkit', 32); this.bags = inst('sandbag', 160);
    // 提灯的光：把脚下的地面按比例提亮，不增加光源计算
    this.pool = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 28).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'varying vec2 u;void main(){u=position.xz;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float d=max(0.,1.-dot(u,u));gl_FragColor=vec4(vec3(4.2,2.7,1.3)*d*d,1.);}' }), 32); this.pool.frustumCulled = false; this.pool.renderOrder = 4; scene.add(this.pool); this.reset();
  }
  reset() { this.n = CLASSES.map(() => 0); this.rank = CLASSES.map(() => 1); this.men = []; this.boost = 1; this.layout(); }
  get total() { return this.n.reduce((a, b) => a + b, 0); }
  stat(c) { const T = CLASSES[c], k = this.rank[c] - 1; return { hp: T.hp * (1 + k * .45), dmg: (T.dmg || 0) * (1 + k * .5) * this.boost, cd: (T.cd || 1) * .9 ** k, light: (T.light || 0) + k * 1.1, heal: (T.heal || 0) * (1 + k * .6), range: T.range * (1 + k * .06) }; }
  spot(c, i) { const T = CLASSES[c], a = c * 1.1 + i * 2.39996 + .3, r = T.r + (i % 3) * .55; return [sin(a) * r, cos(a) * r, a]; } // 黄金角：人越多越均匀
  post(c, i) { const [x, z] = this.spot(c, i), T = CLASSES[c], s = this.stat(c), g = this.h.guard(x, z, { hold: T.hold || 0, hp: s.hp, max: s.hp, cls: c, idx: i, tint: c + this.rank[c] * .1 }); if (!g) return null; g.gone = false; this.h.guards.push(g); this.fx.puff(x, 1, z, 1.8, 1.2); return g; }
  hire(c) { const i = this.n[c]++, g = this.post(c, i); this.layout(); return g; }
  promote(c) { this.rank[c]++; const s = this.stat(c); for (const g of this.h.guards) if (g.cls === c) { g.max = s.hp; g.hp = s.hp; g.tint = c + this.rank[c] * .1; this.fx.sparks([g.x, 2.6, g.z], 8, .8); } }
  muster() { for (let c = 0; c < CLASSES.length; c++) for (let i = 0; i < this.n[c]; i++) { const g = this.h.guards.find(q => q.cls === c && q.idx === i); if (g) { g.max = g.hp = this.stat(c).hp; } else this.post(c, i); } }
  layout() { let n = 0; for (let c = 0; c < 3; c++) for (let i = 0; i < this.n[c]; i++) { const [x0, z0, a] = this.spot(c, i), r = hypot(x0, z0) + 1.0; for (let j = 0; j < 5; j++) { const lo = j < 3, u = (lo ? j - 1 : j - 3.5) * .62, x = sin(a) * r + cos(a) * u, z = cos(a) * r - sin(a) * u; O.position.set(x, H(x, z) + .08 + (lo ? 0 : .19), z); O.rotation.set(0, a + sin(j * 9 + i) * .08, 0); O.scale.setScalar(1.3); O.updateMatrix(); this.bags.setMatrixAt(n++, O.matrix); } } this.bags.count = n; this.bags.visible = n > 0; this.bags.instanceMatrix.needsUpdate = true; }
  lit(x, z) { for (const l of this.lights || []) if ((l[0] - x) ** 2 + (l[1] - z) ** 2 < l[2]) return true; return false; }
  update(dt, live, play, cb) {
    this.lights = []; let ng = 0, nl = 0, nk = 0; const men = this.h.guards;
    for (const g of men) if (g.state === 'guard' && g.hold === 1) { const r = this.stat(g.cls).light; this.lights.push([g.x, g.z, r * r]); O.position.set(g.x, H(g.x, g.z) + .1, g.z); O.rotation.set(0, 0, 0); O.scale.set(r * 1.15, 1, r * 1.15); O.updateMatrix(); this.pool.setMatrixAt(nl, O.matrix); nl++; } this.pool.count = nl; this.pool.visible = nl > 0; this.pool.instanceMatrix.needsUpdate = true; nl = 0;
    for (const g of men) { if (g.state !== 'guard') continue; const T = CLASSES[g.cls], S = this.stat(g.cls), fast = this.lit(g.x, g.z) ? 1.3 : 1; g.cd -= dt * fast;
      if (T.range) { let b = null, bs = 1e9; for (const z of live) { if (z.state !== 'walk' || z.hp - (z.inc || 0) <= 0) continue; const d = hypot(z.x - g.x, z.z - g.z); if (d > S.range || (!z.lit && d > 9)) continue; const s = d - (T.id === 'snipe' ? (z.type === 'boss' ? 60 : z.type === 'fat' ? 40 : 0) : 0) - (z === g.t ? 1.5 : 0); if (s < bs) { bs = s; b = z; } } g.t = b;
        if (b) { const d = hypot(b.x - g.x, b.z - g.z), gy = H(g.x, g.z) + (g.gy || 1.36) * g.size; g.want = atan2(b.x - g.x, b.z - g.z); g.pit = damp(g.pit, atan2(gy - b.P[4], d), 10, dt); if (g.cd <= 0 && g.off < .14 && play) { g.cd = S.cd * R(.92, 1.08); g.kick = T.id === 'rifle' ? 1 : 1.8; cb.shoot(g, b, T, S, gy); } } else g.pit = damp(g.pit, .1, 4, dt); }
      else { if (T.heal && g.cd <= 0) { g.cd = 1; let w = null, wk = .98; for (const o of men) if (o.state === 'guard' && hypot(o.x - g.x, o.z - g.z) < 13 && o.hp / o.max < wk) { wk = o.hp / o.max; w = o; } if (w) { w.hp = min(w.max, w.hp + S.heal * 2.2); g.want = atan2(w.x - g.x, w.z - g.z); this.fx.sparks([w.x, 2.2, w.z], 2, .5); } if (play) cb.repair(S.heal * .11); } if (T.light) { let b = null, bd = 144; for (const z of live) { const q = (z.x - g.x) ** 2 + (z.z - g.z) ** 2; if (q < bd) { bd = q; b = z; } } if (b) g.want = atan2(b.x - g.x, b.z - g.z); } }
      const c = cos(g.h), s = sin(g.h), Z = g.size, gx = g.gx ?? 0, gz = g.gz ?? .1; O.position.set(g.x + (gx * c + gz * s) * Z, H(g.x, g.z) + (g.gy ?? 1.36) * Z, g.z + (-gx * s + gz * c) * Z); O.rotation.set(g.hold ? 0 : g.pit, g.h, 0, 'YXZ'); if (T.gun) { O.scale.set(Z * T.gun[0], Z * T.gun[0], Z * T.gun[1]); O.updateMatrix(); this.guns.setMatrixAt(ng++, O.matrix); } else { O.scale.setScalar(Z); O.updateMatrix(); T.light ? this.lan.setMatrixAt(nl++, O.matrix) : this.kit.setMatrixAt(nk++, O.matrix); } }
    for (const [m, n] of [[this.guns, ng], [this.lan, nl], [this.kit, nk]]) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; }
  }
}
