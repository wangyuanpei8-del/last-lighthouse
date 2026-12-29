// 营地设施、远航伙伴、船、桥和海域地标：全是雕好的模型，走和岛上一样的光照。每种模型一批实例，没用到的不画
import * as T from 'three';
import { H, SEA, reshape } from './world.js';
import { geos, scaleOf, material } from './assets.js';
import { HOLD } from './allies.js';
import { places, maxHp } from './atlas.js';
const { sin, cos, min, max, hypot, atan2, abs, PI } = Math;
// 会转头的设施：转轴高度、开火时往后坐多少
const HEAD = { 0: [1.24, .1], 1: [1.04, .1], 2: [1.8, 0], 5: [1.2, .03], 9: [1.06, .16], 11: [.16, .12] }, S = 1.42;
const GLOW = { 5: [2.6, .7, .3, .08], 6: [4, .7, .6, .4], 7: [3, .25, .5, .8], 8: [3, .8, .25, .08], 9: [3, .2, .6, .9], 12: [3.2, .7, .5, .25], 13: [4, .8, .5, .2] };
const LIGHTS = [[2.2, .5, .35, .18], [2.2, .28, .14, .56], [2.2, .14, .35, .35], [2.2, .2, .5, .1], [2.2, .42, .28, .1], [2.2, .42, .28, .07], [2.8, .5, .42, .28], [1.8, .35, .1, .07]];
const RUINS = [[13.6, 7.9], [-13.6, 7.9], [13.6, -7.9], [-13.6, -7.9]], SWAMP = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.283 + .22, r = 19 + (i % 3) * 1.6; return [sin(a) * r, cos(a) * r]; });
export const home = i => { const a = .5 + i * 2.15; return { x: 5.7 * sin(a), z: 5.7 * cos(a) }; };

export function outpost(scene, world, G, horde, fx, lm) {
  const pool = {}, o = new T.Object3D(); o.rotation.order = 'YXZ';
  // 用到时才建；材质的着色器和岛上摆设是同一个，不会中途编译
  const get = k => pool[k] ??= (() => { const src = k === 'n7i' ? 'sniper' : k, item = /^n\di$/.test(k), m = new T.InstancedMesh(geos[src], material({ scale: scaleOf[src], ...(item ? { freq: 2.4, det: .5 } : {}) }), item ? 1 : k === 'deck' ? 120 : 26); m.frustumCulled = false; m.count = 0; m.visible = false; m.receiveShadow = true; m.castShadow = /^(u6|u10|u12|u13|ruinc|watch|gen)$/.test(k); m.userData.st = /^u\d+$|^(rubble|ruinc|watch|mangrove|mast|gunwale|plank)$/.test(k); if (item) m.renderOrder = 2.5; scene.add(m); return m; })();
  const put = (k, x, y, z, a = 0, s = 1, rx = 0, rz = 0) => { const m = get(k); if (m.count >= m.instanceMatrix.count) return; o.position.set(x, y, z); o.rotation.set(rx, a, rz); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(m.count++, o.matrix); };
  const men = new Map(), ghosts = new Map(), sea = world.sea.material.uniforms.sea; let last = 0, seen = 0, key = '', stale = false, tide = 0;

  function station(b, i) {
    const { x, z } = places[i], y = H(x, z), a = atan2(x, z);
    if (!b) { if (G.mode === 'camp') put('pad', x, y, z, a, S * .95); return; }
    if (!b.hp) return put('rubble', x, y - .05, z, i * 1.7, S);
    const h = HEAD[b.id], kick = max(0, 1 - (G.t - (b.fired ?? -9)) * 6), shake = b.hitT > G.t ? .03 * sin(G.t * 60) : 0;
    put('u' + b.id, x + shake, y - .04, z, a, S);
    if (h) { b.yaw ??= a; const d = (((b.dir ?? a) - b.yaw + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; b.yaw += d * .25; const k = kick * h[1] * S; put('u' + b.id + 'h', x + shake - sin(b.yaw) * k, y - .04 + h[0] * S, z - cos(b.yaw) * k, b.yaw, S); }
    const wide = [3, 10, 13, 14].includes(b.id) ? 3.15 : 1.75;
    for (let j = 1; j < b.lv; j++) { const s = j === 1 ? 1 : -1; put('trim', x + cos(a) * wide * s, y - .02, z - sin(a) * wide * s, a, .8); } // 每升一级，旁边多一根星杆
    if (!b.wet && b.hp < maxHp(b) * .4 && Math.random() < .12) fx.puff(x, y + 1.8, z, 1.1, .9);
  }
  // 真人：和猎人、女巫同一套骨架。不进 horde.guards，挨打由 coast.js 的 squad 算
  function man(p, map, make, tick) {
    let g = map.get(p); if (g && !horde.list.includes(g)) g = null;
    if (!g) { g = horde.guard(p.x, p.z, make(p)); if (!g) return null; map.set(p, g); }
    const dt = last, dx = p.x - g.x, dz = p.z - g.z, d = hypot(dx, dz);
    if (d > 9) { g.x = p.x; g.z = p.z; g.mv = 0; } else { const k = min(1, dt * 9); g.x += dx * k; g.z += dz * k; g.wx = dx; g.wz = dz; g.mv += (min(1, d * 1.6) - g.mv) * min(1, dt * 8); g.ph += dt * min(14, d * k / max(dt, .01) / .55); }
    g.want = p.dir ?? atan2(g.x, g.z); tick?.(g, dt); return g;
  }
  const gone = (map, keep) => { for (const [p, g] of map) if (!keep.includes(p)) { map.delete(p); const i = horde.list.indexOf(g); if (i < 0) continue; if (map === men && G.mode === 'play' && p.hp <= 0) { fx.mech = false; horde.ragdoll(g, -sin(g.h) * 2, 1.5, -cos(g.h) * 2); } else horde.drop(i); } };
  function crew(p) {
    const g = man(p, men, () => ({ kind: 'n' + p.id, size: p.id === 7 ? 1.58 : 1.5, tint: .3 + p.id * .05, hold: p.id === 7 ? 0 : 1, arm: p.id === 7 ? HOLD[3] : null, mv: 0 }), (g, dt) => {
      g.castT = max(0, (g.castT || 0) - dt); if (p.act !== g.act) { g.act = p.act; g.castT = .6; g.kick = 1; g.spin = p.id === 5 ? .3 : 0; }
      if (g.spin > 0) { g.spin -= dt; g.h += dt * 21; }
    }); if (!g) return;
    const c = cos(g.h), s = sin(g.h), Z = g.size, x = g.gx ?? 0, z = g.gz ?? .1, y = H(g.x, g.z), at = (x, h, z) => [g.x + (x * c + z * s) * Z, y + h * Z, g.z + (-x * s + z * c) * Z], q = at(x, g.gy ?? 1.36, z);
    put('n' + p.id + 'i', ...q, g.h, Z, p.id === 5 ? .35 + (g.castT || 0) * 1.6 : 0); p.muz = g.mz ? at(...g.mz) : at(x, (g.gy ?? 1.36) + (p.id === 5 ? .3 : .75), z);
  }
  const afloat = (k, p, s) => put(k, p.x, sea.value + SEA + .06 * sin(G.t * 1.4) - (p.sink || 0), p.z, atan2(p.x, p.z) + PI / 2, s, .04 * sin(G.t * 1.1), .05 * sin(G.t * 1.6));

  function draw(v, r) {
    const t = G.t; last = min(.1, max(0, t - seen)); seen = t;
    for (const k in pool) pool[k].count = 0;
    v.slots.forEach(station);
    if (v.map === 1) { put('watch', 21.5, H(21.5, 0) - .1, 0, -PI / 2, 1.05); for (let i = 0; i < 4; i++) if (v.bridge > i * 25) put('plank', 10.95 + i * 1.18, .24 - (v.bridge < 40 ? .05 * (i % 2) : 0), 0, 0, 1, 0, v.bridge < 60 ? (i % 2 - .5) * .1 : 0); }
    if (v.map === 2) for (const i of [-1, 1]) for (let j = 0; j < 6; j++) { const x = i * (12.9 + j * 2.7), ok = i === r.ice; put(ok ? 'floe' : 'floeb', x, ok ? -.14 : -.42 + .05 * sin(t * 1.5 + j), 0, (j % 2) * PI + .03 * j, 1); }
    if (v.map === 3) for (const [x, z] of RUINS) put('ruinc', x, H(x, z) - .2, z, atan2(x, z) + PI, 1.1);
    if (v.map === 4) for (const i of [-1, 1]) for (let j = 0; j < 8; j++) { const x = i * (9.4 + 2.15 * j); if (abs(x) > 14 && abs(x) < 18) continue; put(r.lava ? 'crackh' : 'crack', x, H(x, 0) - .05, .5 * sin(j * 1.3), (j % 2) * PI, 1.02); }
    if (v.map === 5) SWAMP.forEach(([x, z], i) => put('mangrove', x, H(x, z) - .15, z, i * 2.3, .95 + (i % 3) * .14));
    if (v.map === 7) { for (let i = -5; i < 5; i++) for (let j = -6; j < 6; j++) { const x = i * 4 + 2, z = j * 4 + 2; if (hypot(x, z) > 4) put('deck', x, .3, z); } for (let j = -5; j < 5; j++) for (const s of [-1, 1]) put('gunwale', s * 19.8, .3, j * 4.95 + 2.5, s > 0 ? PI : 0, .99); put('mast', 0, .3, 19, 0, 1.1); put('mast', 0, .3, -19.5, 0, 1); }
    const live = v.team.filter(p => p.hp > 0); gone(men, live); live.forEach(crew);
    gone(ghosts, r.souls); for (const p of r.souls) { const g = man(p, ghosts, () => ({ kind: 'z5', size: 1.5, shade: 1, hold: 1, mv: 0 })); if (g) fx.halo(g.x, H(g.x, g.z) + 1.5, g.z, 2.4, .22, .1, .42, .3); }
    for (let i = 0; i < r.drones; i++) { const a = t * 1.6 + 6.283 * i / r.drones; put('drone', 7 * sin(a), 4 + .15 * sin(t * 2.3 + i), 7 * cos(a), a + PI / 2, 1.1, .16); }
    if (v.tower) for (const a of [.52, 3.66]) { const x = 3.5 * sin(a), z = 3.5 * cos(a); put('t' + v.tower, x, H(x, z) - .02, z, a, .95); }
    if (v.trim) for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, x = 3.05 * sin(a), z = 3.05 * cos(a); put('trim', x, H(x, z), z, a, 1); }
    v.tech.forEach((k, i) => { const a = PI / 6 + i * PI * 2 / 3, x = 7 * sin(a), z = 7 * cos(a); put('c' + k, x, H(x, z) - .03, z, a, 1.15); });
    if (r.squid) { const q = r.squid, k = (t - q.t) / 1.5; if (k > 1) r.squid = null; else put('tentacle', q.x, H(q.x, q.z) - 5 + 5 * sin(min(1, k * 1.3) * PI), q.z, atan2(-q.x, -q.z), .95, .25 * sin(k * 5)); }
    if (r.boat) afloat('boat', r.boat, 1.3);
    if (G.mode === 'win') afloat('boat', { x: 7, z: 28 }, 1.5);
    for (const p of r.markers) { if (p.kind === 'ghost') afloat('ghost', p, 1.25); else if (p.kind) put(p.kind, p.x, max(H(p.x, p.z), SEA) + .05 + (p.hot ? .04 * sin(t * 50) : 0), p.z, p.kind === 'gen' ? t * .6 : atan2(p.x, p.z) + PI, p.kind === 'gen' ? 1.35 : 1.3); }
    for (const k in pool) { const m = pool[k]; m.visible = m.count > 0; if (m.visible) m.instanceMatrix.needsUpdate = true; }
    const s = v.map + '|' + v.slots.map(b => b ? b.hp > 0 ? b.id : 'x' : '-').join(); if (s !== key) { key = s; stale = true; }
  }
  // 每一步都要重新登记的光，和海面高度
  function glow(v, r, dt) {
    tide += ((r?.tide || 0) - tide) * min(1, dt * 1.2); sea.value = tide;
    if (G.mode === 'title' || !v || !r) return;
    v.slots.forEach((b, i) => { if (!b?.hp || b.wet) return; const g = GLOW[b.id], p = places[i]; if (b.id === 2) lm.add(p.x, p.z, 9, 1, 1, .6); if (g) lm.add(p.x, p.z, ...g); });
    for (const p of v.team) if (p.hp > 0) lm.add(p.x, p.z, ...LIGHTS[p.id]);
    if (v.map === 4 && r.lava) for (const i of [-1, 1]) for (const x of [10, 14, 19, 23]) lm.add(i * x, 0, 4.4, 1.7, .5, .1);
    if (v.map === 1) lm.add(21.5, 0, 5, .9, .6, .3); if (v.map === 5) for (const [x, z] of SWAMP) lm.add(x, z, 2.2, .2, .36, .1);
    for (const p of r.markers) if (p.kind === 'ghost') fx.halo(p.x, 2.4, p.z, 8, .3, .12, .6, .5); else if (p.kind) lm.add(p.x, p.z, 4, .8, .7, .5);
    if (r.boat) fx.halo(r.boat.x, 2.2, r.boat.z, 5, .6, .36, .1, .6);
  }
  return { draw, glow, stale: () => { const s = stale; stale = false; return s; }, reset(map) { gone(men, []); gone(ghosts, []); reshape(world, map, map === 3 ? RUINS.map(([x, z]) => [x, z, 2.2]) : map === 5 ? SWAMP.map(([x, z]) => [x, z, .6]) : map === 7 ? [[0, 19, .5], [0, -19.5, .5]] : [], places.map(p => [p.x, p.z, .9])); tide = 0; key = ''; for (const k in pool) { pool[k].count = 0; pool[k].visible = false; } } };
}
