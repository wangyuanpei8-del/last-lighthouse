// 夜里要动脑子和动手的部分：来袭预告、特殊丧尸、突发事件、伙伴站位、伤害统计
import * as THREE from 'three';
import { model, geos, scaleOf, material } from './assets.js';
import { H, shore, props } from './world.js';
import { works } from './atlas.js';
import { AGES, SPEC, DIFF, dirOf, hpScale, clawScale } from './ages.js';
const { sin, cos, min, max, hypot, atan2, abs } = Math, R = (a = 0, b = 1) => a + Math.random() * (b - a);
export const EV = {
  rift: { need: 2.2, life: 17, r: 2.7, name: '尸巢', text: '按住光柱烧掉它，不然会一直爬出丧尸', c: '#ff9a3c' },
  jam: { need: 2.4, life: 26, r: 2.7, name: '哑炮图腾', text: '它立着，塔上的武器就全停火。按住光柱照碎它', c: '#c07aff' },
  supply: { need: 1.3, life: 13, r: 2.9, name: '漂来的补给', text: '按住光柱照一会儿就归你，晚了会沉', c: '#ffd76a' },
};
export const SRC = ['塔上的武器', '机关和改造'];
export function makeWar(c) {
  const { G, $, el, scene, horde, fx, lm, crew, cam, A, V, B0, later, pan } = c, D = () => DIFF[G.diff ?? 1];
  /* 身上的道具：背桶、铁壳、头罩、法杖、脓包，都是实例化的，一种只画一次 */
  const O = new THREE.Object3D(), q0 = new THREE.Quaternion(), up = V(), fw = V(), rt = V(), M = new THREE.Matrix4();
  const inst = (k, n) => { const m = new THREE.InstancedMesh(geos[k], material({ scale: scaleOf[k] }), n); m.frustumCulled = false; m.count = 0; m.castShadow = false; scene.add(m); return m; };
  const gearM = { e_bomb: inst('e_bomb', 48), e_iron: inst('e_iron', 64), e_helm: inst('e_helm', 64), e_staff: inst('e_staff', 6), e_sac: inst('e_sac', 48) };
  const put = (k, z, a, b, t, y, f, s) => { const m = gearM[k]; if (m.count >= m.instanceMatrix.count) return; const p = z.P; up.set(p[b * 3] - p[a * 3], p[b * 3 + 1] - p[a * 3 + 1], p[b * 3 + 2] - p[a * 3 + 2]).normalize(); fw.set(sin(z.h), 0, cos(z.h)); rt.crossVectors(up, fw).normalize(); fw.crossVectors(rt, up); M.makeBasis(rt, up, fw); q0.setFromRotationMatrix(M); O.quaternion.copy(q0); O.position.set(p[a * 3] + (p[b * 3] - p[a * 3]) * t, p[a * 3 + 1] + (p[b * 3 + 1] - p[a * 3 + 1]) * t, p[a * 3 + 2] + (p[b * 3 + 2] - p[a * 3 + 2]) * t).addScaledVector(up, y * z.size).addScaledVector(fw, f * z.size); O.scale.setScalar(s * z.size); O.updateMatrix(); m.setMatrixAt(m.count++, O.matrix); };
  function dress(dt) {
    for (const k in gearM) gearM[k].count = 0;
    for (const z of horde.list) { if (z.state !== 'walk' || !z.spec) continue;
      if (z.bomb) { put('e_bomb', z, 1, 2, .55, 0, -.06, .92); const on = sin(z.t * (8 + 10 * max(0, 1 - hypot(z.x, z.z) / 16))) > 0; if (on) fx.halo(z.P[6] - sin(z.h) * .4, z.P[7] + .1, z.P[8] - cos(z.h) * .4, 2.4, 1.1, .16, .06, .6); }
      if (z.iron) { put('e_iron', z, 1, 2, .62, 0, .012, .98); put('e_helm', z, 2, 3, 1, .02, .015, 1.02); }
      if (z.split) { put('e_sac', z, 1, 2, .55, 0, -.05, 1); fx.halo(z.P[6], z.P[7], z.P[8], 2.2, .22, .34, .05, .5); }
      if (z.priest) { const p = z.P; O.position.set(p[27], p[28] + .15, p[29]); O.rotation.set(0, z.h, 0); O.scale.setScalar(z.size * .95); O.updateMatrix(); const m = gearM.e_staff; if (m.count < 6) m.setMatrixAt(m.count++, O.matrix); }
      if (z.shade && Math.random() < dt * 7) fx.cloud({ x: z.P[3] + R(-.2, .2), y: z.P[4] + R(-.4, .5), z: z.P[5] + R(-.2, .2), vy: .5, s0: .5, s1: 1.4, l: .8, a: .45, c: [.09, .04, .16] }); }
    for (const k in gearM) { gearM[k].visible = gearM[k].count > 0; gearM[k].instanceMatrix.needsUpdate = true; }
  }
  /* 特殊丧尸的本事 */
  const seen = new Set(); try { for (const k of JSON.parse(localStorage.getItem('last-lighthouse-seen')) || []) seen.add(k); } catch {}
  function make(z, tag) { const T = SPEC[tag]; if (!T) return; z.spec = tag; z[tag] = 1; const s = v => { z.hp = z.max *= v; };
    if (tag === 'shade') s(.9); if (tag === 'bomb') { s(1.2); z.sp *= .92; } if (tag === 'iron') { s(1.5); z.sp *= .85; z.size *= 1.08; } if (tag === 'split') { s(1.5); z.size *= 1.14; z.sp *= .85; }
    if (tag === 'priest') { s(4); z.size *= 1.16; z.sp *= .95; z.T = { ...z.T, far: 11, claw: 1.2 }; z.wt = 0; }
    if (!seen.has(tag)) { seen.add(tag); try { localStorage.setItem('last-lighthouse-seen', JSON.stringify([...seen])); } catch {} c.tip(`${T.name}：${T.text}。${T.how}`); } }
  // 伤害打折：没照到的影子、祭司的护罩、铁壳。返回打折后的伤害
  function shield(z, dmg, o) { let k = 1; const open = z.exp >= 1;
    if (z.shade && !z.lit && !open) k *= .15; if (z.ward > G.t && !z.priest && !open) k *= .3;
    if (z.iron && !open && !(z.frz > 0) && dmg < z.max * .14) { k *= .25; if (!o.soft && Math.random() < .25) { fx.sparks([z.P[3], z.P[4], z.P[5]], 3, .6); A.play('clink', .1, pan(z.x), .12, 1.3); } }
    return dmg * k; }
  // 按住聚光照满：影子散掉、铁壳裂开、祭司的护罩断掉
  function exposed(z) { const y = H(z.x, z.z); if (z.iron) { z.iron = 0; fx.chips(z.P[6], z.P[7], z.P[8], 14, 4.5); fx.sparks([z.P[6], z.P[7], z.P[8]], 16, 1.3); A.play('clink', .6, pan(z.x), 0, .6); z.stun = max(z.stun || 0, .8); } if (z.shade) { z.shade = 0; fx.halo(z.x, y + 1.4, z.z, 5, .5, .3, 1, .6); A.play('cast', .2, pan(z.x), 0, 1.6); } if (z.priest) { z.quiet = 7; z.stun = max(z.stun || 0, 2); fx.ring(z.x, y + .2, z.z, 8, .6, .8, 1.4, .3, .4); A.play('zap', .4, pan(z.x), 0, .7); } }
  function think(z, dt, d, at) { if (z.priest && z.t > 2) { z.quiet = max(0, (z.quiet || 0) - dt); if (!z.quiet && (z.wt -= dt) <= 0) { z.wt = .4; let n = 0; for (const o of horde.list) if (o !== z && o.state === 'walk' && (o.x - z.x) ** 2 + (o.z - z.z) ** 2 < 46) { o.ward = G.t + .6; if (n++ < 5 && Math.random() < .3) fx.ray(V(z.P[27], z.P[28] + 1.2, z.P[29]), V(o.P[3], o.P[4], o.P[5]), [.6, 1.5, .25], .05, .3); } if ((z.wr = (z.wr || 0) + 1) % 2) fx.ring(z.x, H(z.x, z.z) + .2, z.z, 6.8, .8, .32, .62, .08, .14); } if (!z.quiet) lm.add(z.x, z.z, 5, .5, 1, .15); fx.halo(z.P[27], z.P[28] + .8, z.P[29], 2.2, .3, .6, .06, .6); }
    if (z.bomb && at && !(z.stun > 0) && !(z.frz > 0)) { z.fuse = (z.fuse || 0) + dt; if (z.fuse > .35) burst(z); } }
  // 冲到跟前自爆
  function burst(z) { const g = z.foe, k = clawScale(G.wave) * D().claw; z.bomb = 0; z.hp = 0; c.blastAt(z.x, z.z, 2.6); for (const o of [...horde.guards]) if (hypot(o.x - z.x, o.z - z.z) < 3.2) c.hurtAlly(o, 15 * k, z); if (!g && hypot(z.x, z.z) < 6) c.hurtTower(7.5 * k, z); z.dud = 1; c.die(z, [0, .5, 0], { gore: true, force: 5, up: 4 }, 1, [z.x, 1, z.z], 1); }
  function died(z, o) {
    if (z.bomb && !z.dud) { z.bomb = 0; const x = z.x, w = z.z; later(() => c.blast(x, w, 3.3, 7 * hpScale(G.wave), 0, o.ally ? { ally: o.ally, sk: o.sk } : {}), 90); }
    if (z.split && !(z.frz > 0) && G.mode === 'play') { for (let i = 0; i < 3; i++) { const a = R(0, 6.28), b = c.minion(z, 'run', z.x + sin(a) * .9, z.z + cos(a) * .9); if (b) { b.size *= .74; b.hp = b.max *= .5; b.t = 3; b.rose = 1; } } fx.cloud({ x: z.x, y: 1.2, z: z.z, s0: 1, s1: 4, l: .8, a: .7, c: [.6, .9, .15] }); A.play('tear', .3, pan(z.x), .1, .7); }
    if (z.priest) c.banner('祭司倒了'); }

  /* 突发事件：都要亲手按住光柱处理，自动追光不会管 */
  const mesh = {}; for (const k in EV) { const m = model(k, { freq: 1.5 }); m.visible = false; m.castShadow = false; scene.add(m); mesh[k] = m; }
  const marks = [0, 1, 2, 3, 4, 5].map(() => { const e = el('div', 'mark'); e.hidden = true; e.append(el('i'), el('b')); $('marks').append(e); return e; });
  function schedule() { G.ev = []; G.evq = []; const w = G.wave; if (w < 2) return; const boss = w % 3 === 0, n = max(boss ? 0 : 1, min(4, (w < 5 ? 1 : w < 10 ? 2 : 3) + D().ev + (G.expedition ? 1 : 0) - (boss ? 1 : 0))), len = G.fore.at(-1).t + 12; let last = '';
    for (let i = 0; i < n; i++) { const pool = ['rift', 'supply', ...(w > 3 ? ['jam', 'rift'] : [])].filter(k => k !== last); last = w === 2 ? 'supply' : pool[Math.random() * pool.length | 0]; G.evq.push([5 + (i + R(.15, .7)) / n * len, last]); } }
  function spot() { for (let i = 0; i < 40; i++) { const a = R(0, 6.28), r = R(9, 15), x = sin(a) * r, z = cos(a) * r; if (H(x, z) > -.3 && !G.ev.some(e => hypot(e.x - x, e.z - z) < 8) && !props.some(([px, pz, pr]) => hypot(px - x, pz - z) < pr + 2.6)) return [x, z]; } return [10, 4]; }
  function open(k) { if (G.ev.some(e => e.k === k)) return; const T = EV[k]; let [x, z] = spot(); if (k === 'supply') for (let i = 0; i < 12; i++) { const a = R(0, 6.28), r = min(22, shore(a) - 2.5); x = sin(a) * r; z = cos(a) * r; if (!G.ev.some(e => hypot(e.x - x, e.z - z) < 8)) break; } const e = { k, x, z, t: 0, q: 0, sp: 1.5, life: T.life }; G.ev.push(e); mesh[k].rotation.y = R(0, 6.28); c.banner(T.name); c.tip(`${T.name}：${T.text}`); A.play(k === 'supply' ? 'bell' : 'rumble', .45); fx.ring(x, H(x, z) + .2, z, 7, .9, 1.2, .7, .3, .3); if (k !== 'supply') { G.shake = max(G.shake, .2); fx.boom(x, .3, z, .6); } }
  function close(e, ok) { const y = H(e.x, e.z); e.done = 1; G.ev = G.ev.filter(o => o !== e); G.evN = (G.evN || 0) + (ok ? 1 : 0);
    if (ok) { fx.halo(e.x, y + 1.2, e.z, 12, 1, .75, .35, .8); fx.sparks([e.x, y + 1, e.z], 26, 1.5); fx.ring(e.x, y + .2, e.z, 9, .7, 1.5, 1, .4, .35); A.play('bell', .4, pan(e.x), 0, 1.3); }
    if (e.k === 'supply') { if (ok) { const r = Math.random(); if (r < .3 && G.hp < G.maxHp * .8) { G.hp = min(G.maxHp, G.hp + G.maxHp * .25); c.banner('补给：塔身修好两成半'); } else if (r < .5 && G.skills.some(s => s && s.cd > 5)) { for (const s of G.skills) if (s) s.cd = 0; c.banner('补给：绝招全部就绪'); } else { const n = 18 + G.wave * 4; G.gold += n; fx.coins(e.x, 1.4, e.z, 10); c.banner(`补给：${n} 金钱`); } } else c.banner('补给沉下去了'); }
    if (e.k === 'rift') { if (ok) { G.gold += 6 + G.wave * 2; fx.coins(e.x, 1, e.z, 7); c.blast(e.x, e.z, 4.2, 6 * hpScale(G.wave)); c.banner('尸巢烧掉了'); } else { c.banner('尸巢破了，精英爬出来了'); G.shake = .5; fx.boom(e.x, .5, e.z, 1.3); const z = c.minion({ age: G.age, x: e.x, z: e.z }, 'walk', e.x, e.z, 'elite'); if (z) z.t = 3; } }
    if (e.k === 'jam') { c.banner(ok ? '图腾碎了，武器恢复' : '图腾散了，武器恢复'); if (ok) { G.gold += 5 + G.wave * 2; fx.chips(e.x, 1.5, e.z, 16, 5); } } }
  function tick(dt) { const play = G.mode === 'play';
    if (play && !G.boss?.overload) { while (G.evq?.length && G.evq[0][0] < G.wt) open(G.evq.shift()[1]);
      const fx_ = sin(B0.aim) * B0.dist, fz = cos(B0.aim) * B0.dist, on = G.hold && G.foc > .6 && G.tgt < 0;
      for (const e of [...G.ev]) { const T = EV[e.k], y = H(e.x, e.z); e.t += dt; e.hot = on && hypot(e.x - fx_, e.z - fz) < T.r;
        if (e.hot) { e.q = min(1, e.q + dt / T.need); if (Math.random() < dt * 22) fx.sparks([e.x + R(-.6, .6), y + R(.4, 1.6), e.z + R(-.6, .6)], 2, .9); if (Math.random() < dt * 14) fx.ember(e.x + R(-.8, .8), y + .8, e.z + R(-.8, .8)); }
        if (e.k === 'rift') { lm.add(e.x, e.z, 5.5, 1.5, .5, .12); fx.halo(e.x, y + .8, e.z, 4.2, .5, .17, .03, .6); if (e.t > 1.4 && (e.sp -= dt) <= 0) { e.sp = 2.3; const a = R(0, 6.28), z = c.minion({ age: G.age, x: e.x, z: e.z }, 'run', e.x + sin(a) * 1.4, e.z + cos(a) * 1.4); if (z) { z.t = 2.6; z.rose = 1; fx.puff(z.x, y + .4, z.z, 1.4); A.play('groan', .25, pan(e.x), .2, 1.4); } } }
        if (e.k === 'jam') { lm.add(e.x, e.z, 5.5, .8, .25, 1.4); fx.halo(e.x, y + 2.7, e.z, 4, .45, .15, .8, .6); if ((e.rg = (e.rg || 0) - dt) <= 0) { e.rg = 1.1; fx.ring(e.x, y + .2, e.z, 9, 1.1, .5, .2, .9, .16); const g = c.era().guns[0]; fx.zap(V(e.x, y + 2.7, e.z), V(0, g.y, 0), [1.6, .6, 3]); } }
        if (e.k === 'supply') { lm.add(e.x, e.z, 4.5, 1.6, 1.1, .4); fx.halo(e.x, y + 1.7, e.z, 3.4, .55, .4, .14, .7); }
        if (e.q >= 1) close(e, true); else if (e.t > e.life) close(e, false); } }
    for (const k in mesh) { const e = (G.ev || []).find(o => o.k === k), m = mesh[k]; m.visible = !!e && G.mode !== 'title'; if (e) { const r = min(1, e.t * 1.6), y = k === 'supply' ? max(-.55, H(e.x, e.z)) + .06 * sin(G.t * 2) : H(e.x, e.z), sink = k === 'supply' ? max(0, e.t - e.life + 1.6) * .7 : 0; m.position.set(e.x + (e.hot ? R(-.03, .03) : 0), y - (1 - r) * (1 - r) * 2.6 - sink, e.z); if (k === 'supply') m.rotation.z = .05 * sin(G.t * 1.7); m.scale.setScalar(k === 'supply' ? 1.35 : k === 'jam' ? 1.25 : 1.35); } }
    dress(dt); posts(dt);
  }
  const jammed = () => !!G.ev?.some(e => e.k === 'jam' && e.t > .8);

  /* 站位 */
  const flag = [0, 1, 2, 3].map(() => { const m = model('post', { freq: 1.6 }); m.visible = false; m.castShadow = false; scene.add(m); return m; }), RGB = [[1.3, .8, .35], [1.4, .42, .25], [.35, .95, 1.5], [.95, .45, 1.5]];
  function posts(dt) { const show = G.mode === 'camp' || G.mode === 'play'; for (let i = 0; i < 4; i++) { const p = crew.post[i], m = flag[i]; m.visible = !!p && show && crew.lv[i] > 0; if (!m.visible) continue; m.position.set(p.x, H(p.x, p.z), p.z); m.scale.setScalar(.95); m.rotation.y = i + .15 * sin(G.t * .9 + i); lm.add(p.x, p.z, 2.6, ...RGB[i].map(v => v * .45)); if ((p.r = (p.r || 0) - dt) <= 0) { p.r = 1.6; fx.ring(p.x, H(p.x, p.z) + .15, p.z, i === 1 ? 5 : 3.6, 1.5, ...RGB[i].map(v => v * .5), .1); } }
    if (G.place >= 0 && show) { const p = c.spotAt(), i = G.place; if (p && (G.ringT = (G.ringT || 0) - dt) <= 0) { G.ringT = .09; fx.ring(p.x, H(p.x, p.z) + .25, p.z, 3.4, .16, ...RGB[i], .08); } } }
  function setPost(i, p) { const d = hypot(p.x, p.z) || 1, k = max(4.4, min(17, d)) / d; crew.post[i] = { x: +(p.x * k).toFixed(2), z: +(p.z * k).toFixed(2) }; const q = crew.post[i]; fx.ring(q.x, H(q.x, q.z) + .2, q.z, 6, .6, ...RGB[i], .3); A.play('clink', .4, pan(q.x), 0, .8); }

  /* 屏幕上的标记：来袭方向和突发事件 */
  const dirs = [0, 1, 2].map(() => { const e = el('div', 'dir'); e.hidden = true; e.append(el('i'), el('b')); $('marks').append(e); return e; }), v = V(), W = [0, 0];
  const proj = (x, y, z, pad, top, bot) => { v.set(x, y, z).project(cam); W[0] = max(pad, min(innerWidth - pad, (v.x * .5 + .5) * innerWidth)); W[1] = max(top, min(innerHeight - bot, (.5 - v.y * .5) * innerHeight)); return W; };
  let dockT = 0, bot = 170; const top_ = () => innerWidth < 701 ? 150 : 92;
  function markers(dt) { if ((dockT -= dt) <= 0) { dockT = .5; const h = $('crew').getBoundingClientRect(); bot = h.height ? innerHeight - h.top + 34 : 60; if (G.mode === 'camp') bot += innerWidth < 701 ? 60 : 0; }
    const F = G.fore || [], camp = G.mode === 'camp' && !G.ask, play = G.mode === 'play' && !G.ask;
    dirs.forEach((e, i) => { const f = F[i], left = f && f.t - G.wt, on = f && (camp || play && left < 5 && left > -5); if (e.hidden === !!on) e.hidden = !on; if (!on) return; const r = shore(f.a) - 1, [x, y] = proj(sin(f.a) * r, 0, cos(f.a) * r, 26, top_(), bot); const L = innerWidth < 701 ? 0 : !$('report').hidden ? 498 : camp ? 338 : 0, x0 = y > 120 && y < innerHeight - bot ? max(L, x) : x, y0 = y, [cx, cy] = proj(0, 1, 0, 0, 0, 0); e.style.transform = `translate(${x0 | 0}px,${y0 | 0}px) translate(-50%,-50%)`; e.firstChild.style.transform = `rotate(${atan2(cy - y0, cx - x0).toFixed(2)}rad) rotate(45deg)`; const s = String(i + 1), k = f.k ? SPEC[f.k].c : '#ffb39a'; if (e.s !== s + k) { e.s = s + k; e.lastChild.textContent = s; e.style.setProperty('--c', k); } });
    const far = play && !G.boss?.overload ? [...G.ev || [], ...c.marks()] : [];
    marks.forEach((e, i) => { const o = far[i]; if (e.hidden === !!o) e.hidden = !o; if (!o) return; const T = EV[o.k] || o, [x_, y_] = proj(o.x, .8, o.z, innerWidth < 701 ? 58 : 66, top_(), bot + (innerWidth < 701 ? 74 : 26)); let x = x_, y = y_; for (let q = 0; q < i; q++) if (!marks[q].hidden && hypot(marks[q].px - x, marks[q].py - y) < 88) { y = marks[q].py + (y > innerHeight * .4 ? -96 : 96); x = marks[q].px; } e.style.transform = `translate(${x | 0}px,${y | 0}px) translate(-50%,-50%)`; e.o = o; e.px = x; e.py = y; e.style.setProperty('--q', Math.round((o.q || 0) * 100) + '%'); e.style.setProperty('--c', T.c); const s = o.k ? `${T.name} ${Math.max(0, Math.ceil(o.life - o.t))}` : o.name; if (e.s !== s) { e.s = s; e.lastChild.textContent = s; } });
  }
  // 按在标记上就算照准了：它可能画在屏幕边上，真身在画面外
  function grab(nx, ny) { const x = (nx * .5 + .5) * innerWidth, y = (.5 - ny * .5) * innerHeight; for (const e of marks) if (!e.hidden && e.o && (!e.o.k || G.ev.includes(e.o)) && hypot(e.px - x, e.py - y) < 44) return e.o; return null; }
  function forecast() { const n = $('fore'); n.hidden = G.mode !== 'camp'; if (n.hidden || !G.fore) return; n.replaceChildren(el('strong', '', `第 ${G.wave + 1} 夜来敌`), ...G.fore.map((f, i) => { const d = el('div'), T = f.k && SPEC[f.k]; d.style.setProperty('--c', T ? T.c : '#ffb39a'); d.append(el('i', '', i + 1), el('b', '', `${dirOf(f.a)}边${T ? '，带着' + T.name : '，普通丧尸'}`)); if (T) d.append(el('small', '', `${T.text}。${T.how}`)); return d; }), ...((G.wave + 1) % 3 ? [] : [el('small', 'bs', '首领跟着最后一波上岸')])); }

  /* 伤害统计：0 塔上武器，1 机关和改造，2 到 5 伙伴平时出手，6 到 9 伙伴的绝招。每格是 [今晚, 整局, 打倒] */
  const blank = () => Array.from({ length: 20 }, () => [0, 0, 0]);
  const srcOf = o => o.channel != null ? o.channel : o.src === 'gun' ? 0 : o.ally && o.ally.cls >= 0 ? 2 + o.ally.cls + (o.sk ? 4 : 0) : 1;
  function count(o, n, kill) { 
    const source=srcOf(o), s=(G.ds ??= blank())[source];
    s[0]+=n; s[1]+=n; if(kill)s[2]++;
    // 只归入能明确追溯到武器或设施的有效伤害，不把中毒等后续伤害重复记账。
    const name=source===0 ? AGES[G.age].weapon.name : source===10 ? works[o.facility]?.[0] : null;
    if(name && G.v && n>0){
      const totals=G.v.equipment??={};
      totals[name]=(totals[name]||0)+n;
    }
  }
  return { dress, make, shield, exposed, think, died, schedule, tick, jammed, setPost, markers, grab, forecast, count, blank, D };
}
