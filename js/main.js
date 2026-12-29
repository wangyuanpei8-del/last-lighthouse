import * as THREE from 'three';
import { loadAssets, detailTexture, model, U, LITE } from './assets.js';
import { buildPost, buildEnv } from './post.js';
import { buildWorld, beamMesh, H, shore } from './world.js';
import { Horde } from './horde.js';
import { FX } from './fx.js';
import * as A from './audio.js';
const $ = i => document.getElementById(i), { sin, cos, abs, min, max, hypot, atan2, PI } = Math, R = (a = 0, b = 1) => a + Math.random() * (b - a), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), wrap = a => ((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
const canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = LITE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; renderer.info.autoReset = false;
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x05090f, .0085); const cam = new THREE.PerspectiveCamera(30, 1, 1, 400);
const HALF = .205, LAMP = 7.3;
try { await loadAssets(k => $('bar').style.width = k * 60 + '%'); } catch (e) { $('load').textContent = '模型没有加载成功，请刷新页面再试。'; throw e; }
await new Promise(r => setTimeout(r)); U.tDet.value = detailTexture(); scene.environment = buildEnv(renderer); scene.environmentIntensity = 1.35; const world = buildWorld(scene); $('bar').style.width = '80%'; await new Promise(r => setTimeout(r));
/* 灯光：月光只烤一次影子，光柱的影子每帧更新 */
const moon = new THREE.DirectionalLight(0x8fb4e8, 2.3); moon.position.set(-21, 25, -23); moon.castShadow = true; moon.shadow.mapSize.setScalar(2048); Object.assign(moon.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 5, far: 75 }); moon.shadow.bias = -.0008; moon.shadow.normalBias = .04; scene.add(moon);
const spot = new THREE.SpotLight(0xffd29a, 430, 40, HALF * 1.12, .32, 1.35); spot.position.set(0, LAMP, 0); spot.castShadow = true; spot.shadow.mapSize.setScalar(LITE ? 1024 : 2048); spot.shadow.camera.near = 3.4; spot.shadow.camera.far = 32; spot.shadow.bias = -.0006; spot.shadow.normalBias = .025; scene.add(spot, spot.target);
const muzzle = new THREE.PointLight(0xffa040, 0, 13, 1.6); scene.add(muzzle);
const beam = new THREE.Group(); beam.position.y = LAMP; beam.rotation.order = 'YXZ'; const shaft = beamMesh(HALF); shaft.position.z = .5; beam.add(shaft); scene.add(beam); const lens = model('lens', { det: 0 }); lens.castShadow = false; scene.add(lens);
const mount = model('mount', { freq: 1.4 }), pivot = new THREE.Group(), gun = model('gun', { freq: 2.2, det: .7 }); pivot.position.set(0, 5.22, 1.72); pivot.add(gun); mount.add(pivot); scene.add(mount); mount.castShadow = gun.castShadow = false;
const horde = new Horde(scene), fx = new FX(scene); gun.add(...fx.flash); fx.flash.forEach((f, i) => f.position.set(i ? .14 : -.14, .015, 1.47));
const su = world.sea.material.uniforms, post = buildPost(renderer, scene, cam, LITE ? 2 : 4);

/* 状态 */
const G = { mode: 'title', t: 0, hp: 100, kills: 0, aim: 2.4, dist: 10, wantA: 2.4, wantD: 10, yaw: 2, pitch: .3, cd: 0, barrel: 0, shake: 0, hurt: 0, lamp: 1, dawn: 0, zoom: 1, camK: 0, plan: [], total: 0, slowmo: 0 };
function plan() { const p = [], a0 = R(0, 6.28), add = (t0, n, len, as, w) => { for (let i = 0; i < n; i++) p.push([t0 + i / n * len + R(0, .6), as[i % as.length] + R(-w, w)]); }; add(1, 13, 11, [a0], .5); add(21, 20, 13, [a0 + 2.6, a0 - 1.9], .42); add(45, 28, 19, [0, 1.26, 2.51, 3.77, 5.03].map(v => v + a0), .5); return p.sort((x, y) => x[0] - y[0]); }
function start() { A.unlock(); A.play('horn', .55); horde.clear(); fx.clear(); Object.assign(G, { mode: 'play', t: 0, hp: 100, kills: 0, lamp: 1, dawn: 0, hurt: 0, plan: plan() }); G.total = G.plan.length; for (const i of ['title', 'end']) $(i).hidden = true; $('hud').hidden = false; $('tip').classList.add('on'); setTimeout(() => $('tip').classList.remove('on'), 6500); hud(); }
function finish(win) { G.mode = win ? 'win' : 'lose'; if (win) A.play('bell', .5); else A.play('horn', .4, 0, 0, .6); setTimeout(() => { $('endT').textContent = win ? '天亮了' : '灯灭了'; $('endS').textContent = win ? `你守住了灯塔，打倒 ${G.kills} 只丧尸，塔身还剩 ${Math.ceil(G.hp)}%。` : `丧尸攻破了灯塔。你打倒了 ${G.kills} 只，还差 ${G.total - G.kills} 只。`; $('end').hidden = false; $('end').className = win ? 'sheet win' : 'sheet'; $('hud').hidden = true; }, win ? 2600 : 2000); }
let hudK = ''; function hud() { const k = Math.ceil(G.hp) + '|' + G.kills; if (k === hudK) return; hudK = k; $('hp').style.transform = `scaleX(${max(0, G.hp) / 100})`; $('hpn').textContent = Math.ceil(max(0, G.hp)); $('left').textContent = G.total - G.kills; $('hud').classList.toggle('low', G.hp < 35); }
const W = { onClaw(z, dt) { if (G.mode !== 'play') return; z.claw = (z.claw ?? R(.3, .9)) - dt * (z.lit ? .6 : 1); if (z.claw <= 0) { z.claw = R(.9, 1.3); G.hp -= 1.9; G.shake = max(G.shake, .1); G.hurt = min(1, G.hurt + .35); A.play('claw', .5, pan(z.x), .07); fx.puff(z.x * .8, 1.2, z.z * .8, .7); if (G.hp <= 0) finish(false); } } };
const pan = x => x / 14;

/* 开火 */
const mp = V(), tp = V(), dir = V();
function lit(z) { const x = z.x, y = z.P[4] - LAMP, w = z.z, d = hypot(x, y, w), cp = cos(G.pit); return (x * sin(G.aim) * cp - y * sin(G.pit) + w * cos(G.aim) * cp) / d > cos(HALF * .98); }
function hit(z, part) {
  if (z.state !== 'walk') return; z.hp--; z.flash = 1; z.stag = min(1, z.stag + .34); z.push = 1.1; const j = part === 'head' ? 3 : [2, 1, 1, 4, 5][Math.random() * 5 | 0], p = [z.P[j * 3], z.P[j * 3 + 1], z.P[j * 3 + 2]], d = hypot(z.x, z.z), n = [z.x / d, 0, z.z / d]; fx.burst(p, LITE ? 4 : 7, n); A.play('hit', .32, pan(z.x), .03);
  if (z.hp > 0) { if (z.hp <= 4 && Math.random() < .3) { const q = ['foreL', 'foreR', 'armL', 'armR'][Math.random() * 4 | 0]; if (horde.sever(z, q, n[0] * R(2, 4), R(2, 3.5), n[2] * R(2, 4))) { fx.burst(p, 9, n, 5); A.play('tear', .4, pan(z.x), .08); } } return; }
  G.kills++; const f = R(2.2, 4.6); if (Math.random() < .3) { horde.sever(z, 'head', n[0] * 3, R(3, 5), n[2] * 3); fx.burst([z.P[6], z.P[7], z.P[8]], LITE ? 10 : 18, n, 3); A.play('tear', .5, pan(z.x), .08); } else if (Math.random() < .3) { horde.sever(z, Math.random() < .5 ? 'legL' : 'legR', n[0] * 3, 2, n[2] * 3); }
  horde.ragdoll(z, n[0] * f, R(.3, 1.8), n[2] * f); z.lit = 0; setTimeout(() => A.play('fall', .3, pan(z.x), .1), 380); if (H(z.x, z.z) > -.5) fx.splat(z.x + n[0] * .5, z.z + n[2] * .5, R(.5, .85)); hud();
}
function shoot(dt) {
  let best = null, bd = 1e9; for (const z of horde.list) { if (z.state !== 'walk') continue; const d = hypot(z.x, z.z); z.lit = G.lamp > .5 && lit(z) ? 1 : 0; const near = d < 3.9; if ((!z.lit && !near) || z.hp - (z.inc || 0) <= 0) continue; const s = d + (z.lit ? (near ? -4 : 0) : 30) + abs(wrap(atan2(z.x, z.z) - G.yaw)) * 1.3; if (s < bd) { bd = s; best = z; } }
  let ty = G.aim, tpz = .35; if (best) { ty = atan2(best.x, best.z); tpz = atan2(5.22 - best.P[4], max(.4, hypot(best.x, best.z) - 1.72)); } const dy = wrap(ty - G.yaw), sp = best ? 5.5 : 2.2; G.yaw += max(-sp * dt, min(sp * dt, dy)); G.pitch = damp(G.pitch, min(1.25, tpz), 14, dt); G.cd -= dt;
  if (best && abs(dy) < .09 && G.cd <= 0 && G.mode === 'play') {
    G.cd = best.lit ? .115 : .62; const b = G.barrel ^= 1; fx.flash[b].visible = true; fx.flash[b].rotation.z = R(0, 6); fx.flash[b].scale.setScalar(R(.75, 1.15)); G.fl = .04; fx.flash[b].getWorldPosition(mp); gun.position.z = -.07; muzzle.position.copy(mp); muzzle.intensity = 46; best.inc = (best.inc || 0) + 1; const head = Math.random() < .3, q = head ? 9 : 3; tp.set(best.P[q] + R(-.08, .08), best.P[q + 1] + R(-.12, .1), best.P[q + 2] + R(-.08, .08)); const z = best; fx.tracer(mp, tp, () => { z.inc--; hit(z, head ? 'head' : 'body'); }); if (Math.random() < .5) fx.puff(mp.x, mp.y, mp.z, .5); const s = b ? 1 : -1; dir.set(cos(G.yaw) * s, 0, -sin(G.yaw) * s); if (b || !LITE) fx.eject(V(sin(G.yaw) * 1.7 + dir.x * .3, 5.25, cos(G.yaw) * 1.7 + dir.z * .3), dir.x, dir.z); A.play('shot', .34, pan(best.x), .03); if (Math.random() < .3) setTimeout(() => A.play('clink', .07, 0, .05), 700); G.shake = max(G.shake, .018);
  }
}
/* 操作 */
const ray = new THREE.Raycaster(), plane = new THREE.Plane(V(0, 1, 0), -.3), ptr = new THREE.Vector2(), hitP = V(), keys = {}; let hasP = false;
const aimAt = e => { ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); hasP = true; }; addEventListener('pointermove', aimAt); addEventListener('pointerdown', e => { aimAt(e); A.unlock(); });
addEventListener('wheel', e => { G.zoom = min(1.12, max(.42, G.zoom * (1 + e.deltaY * .0009))); }, { passive: true }); addEventListener('keydown', e => { keys[e.key.toLowerCase()] = 1; if (e.key.startsWith('Arrow') || 'ad'.includes(e.key.toLowerCase())) hasP = false; }); addEventListener('keyup', e => { keys[e.key.toLowerCase()] = 0; });
$('go').onclick = $('again').onclick = start; let snd = true; $('snd').onclick = () => { A.unlock(); A.sound(snd = !snd); $('snd').textContent = snd ? '声音开' : '声音关'; $('snd').setAttribute('aria-pressed', snd); }; document.addEventListener('visibilitychange', () => { A.pause(document.hidden); prev = 0; });
function aim(dt) {
  if (G.mode === 'title') G.wantA = 1.9 + sin(G.t * .35) * 1.1, G.wantD = 10.5; else { const k = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0); if (k) G.wantA += k * dt * 2.1; const u = (keys.arrowup || keys.w ? 1 : 0) - (keys.arrowdown || keys.s ? 1 : 0); if (u) G.wantD = min(13, max(5.2, G.wantD + u * dt * 9)); if (hasP) { ray.setFromCamera(ptr, cam); if (ray.ray.intersectPlane(plane, hitP)) { const d = hypot(hitP.x, hitP.z); if (d > .8) G.wantA = atan2(hitP.x, hitP.z); G.wantD = min(13, max(5.2, d)); } } }
  const da = wrap(G.wantA - G.aim); G.aim += da * (1 - Math.exp(-7.5 * dt)); G.dist = damp(G.dist, G.wantD, 7, dt); G.pit = atan2(LAMP - .9, G.dist); beam.rotation.set(G.pit, G.aim, 0); lens.rotation.y = G.aim; spot.target.position.set(sin(G.aim) * G.dist, .9, cos(G.aim) * G.dist);
  const fl = G.lamp * (.97 + .03 * sin(G.t * 41)) * (G.hp < 35 && G.mode === 'play' ? (Math.random() < .06 ? .55 : 1) : 1), on = fl * (1 - G.dawn * .85); spot.intensity = 430 * on; shaft.material.uniforms.k.value = on; su.bK.value = on; U.lampK.value = max(.12, on); su.bD.value.set(sin(G.aim) * cos(G.pit), -sin(G.pit), cos(G.aim) * cos(G.pit)); su.bP.value.set(0, LAMP, 0); su.bC.value.set(cos(HALF * 1.12), cos(HALF * .8));
}
const c0 = V(), c1 = V(), l0 = V(), l1 = V();
function camera(dt) {
  G.camK = damp(G.camK, G.mode === 'title' ? 0 : 1, 1.6, dt); const k = G.camK * G.camK * (3 - 2 * G.camK), asp = cam.aspect, ta = .5 + sin(G.t * .06) * .35, tl = asp < 1 ? 1.75 : 1; c0.set(sin(ta) * 15.5 * tl, 3.6, cos(ta) * 15.5 * tl); l0.set(asp > 1.2 ? -cos(ta) * 2.6 : 0, asp < 1 ? 5.4 : 4.6, asp > 1.2 ? sin(ta) * 2.6 : 0); const D = max(31, 10.2 / (Math.tan(cam.fov * PI / 360) * asp)) * G.zoom; const pi = .93 - (1 - min(1, G.zoom)) * .55; c1.set(sin(G.aim) * .5, sin(pi) * D + 1.2, cos(pi) * D + cos(G.aim) * .3); l1.set(sin(G.aim) * .5, 1.6 + (1 - min(1, G.zoom)) * 2.6, cos(G.aim) * .3);
  cam.position.lerpVectors(c0, c1, k); l0.lerp(l1, k); if (G.shake > .001) { cam.position.x += R(-1, 1) * G.shake; cam.position.y += R(-1, 1) * G.shake; G.shake *= Math.exp(-dt * 9); } cam.lookAt(l0);
}
const moonC = new THREE.Color(0x8fb4e8), sunC = new THREE.Color(0xffb07a);
function step(dt) {
  G.t += dt; U.uT.value += dt; aim(dt);
  if (G.mode === 'play') { while (G.plan.length && G.plan[0][0] < G.t) { const z = horde.walker(G.plan.shift()[1], 5); if (z && Math.random() < .5) A.play('groan', .3, pan(z.x), .5); } if (Math.random() < dt * .7) { const z = horde.list[Math.random() * horde.list.length | 0]; if (z && z.state === 'walk') A.play('groan', .34 * max(.3, 1 - hypot(z.x, z.z) / 22), pan(z.x), .4); } if (!G.plan.length && G.kills >= G.total) finish(true); }
  shoot(dt); G.fl -= dt; if (G.fl <= 0) fx.flash[0].visible = fx.flash[1].visible = false; muzzle.intensity *= Math.exp(-dt * 34); gun.position.z = damp(gun.position.z, 0, 22, dt); mount.rotation.y = G.yaw; pivot.rotation.x = G.pitch;
  horde.update(dt, W); fx.update(dt, horde.list); G.hurt = max(0, G.hurt - dt * 1.4); hud(); if (G.mode === 'lose') G.lamp = damp(G.lamp, 0, 3, dt); G.dawn = damp(G.dawn, G.mode === 'win' ? 1 : 0, .7, dt); su.dawn.value = G.dawn; moon.color.lerpColors(moonC, sunC, G.dawn); moon.intensity = 2.3 + G.dawn * 2.1; scene.environmentIntensity = 1.35 + G.dawn * 1.6; scene.fog.color.setRGB(.012 + G.dawn * .4, .022 + G.dawn * .24, .038 + G.dawn * .2); post.fin.hurt.value = G.hurt + (G.hp < 35 && G.mode === 'play' ? .25 + .12 * sin(G.t * 5) : 0); post.fin.time.value = G.t; camera(dt);
}
function draw() { renderer.info.reset(); post.composer.render(); }
/* 清晰度只在开场定一次，玩的时候不变 */
let ratio = min(devicePixelRatio || 1, 2);
function resize() { const w = innerWidth, h = innerHeight; cam.aspect = w / h; cam.updateProjectionMatrix(); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); post.composer.setPixelRatio(ratio); post.composer.setSize(w, h); post.fin.px.value.set(1 / (w * ratio), 1 / (h * ratio)); } addEventListener('resize', resize);
resize(); aim(.016); step(.016); for (let i = 0; i < 3; i++) horde.walker(i, 7); for (const k in horde.mesh) horde.mesh[k].userData.x.castShadow = false; horde.update(.016, W); fx.burst([0, -5, 0], 1, [0, 0, 0]); fx.sparks([0, -5, 0], 1); fx.puff(0, -9, 0, 1); fx.trace.m.visible = fx.flash[0].visible = true;
renderer.compile(scene, cam); draw(); moon.shadow.autoUpdate = false; scene.traverse(o => { if (o.isMesh && o.geometry === model0()) o.castShadow = false; }); for (const k in horde.mesh) horde.mesh[k].userData.x.castShadow = true; draw(); $('bar').style.width = '95%'; await new Promise(r => setTimeout(r));
function model0() { return world.tower; }
const Q = new URLSearchParams(location.search), px = new Uint8Array(4), gl = renderer.getContext(), time = () => { const t = performance.now(); for (let i = 0; i < 3; i++) { draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t) / 3; };
if (!Q.has('q')) { time(); const base = max(1, devicePixelRatio || 1); for (const r of [min(base * (base < 1.5 ? 1.75 : 1), LITE ? 2.5 : 2), min(base, 1.5), 1]) { ratio = r; resize(); time(); if (time() < 9) break; } } else { ratio = +Q.get('q') || 1; resize(); }
horde.clear(); fx.clear(); fx.flash[0].visible = false; G.t = 0; $('bar').style.width = '100%'; $('load').hidden = true; $('title').hidden = false;
let prev = 0, slow = 0, half = false, odd = 0; const stat = { n: 0, bad: 0, js: 0 };
function frame(now) { if (!Q.has('bot')) requestAnimationFrame(frame); if (!prev) { prev = now; return; } const raw = now - prev, dt = min(.05, raw / 1000); prev = now; const a = performance.now(); step(dt); stat.js += performance.now() - a; stat.n++;
  if (G.mode === 'play' && !document.hidden) { slow = slow * .985 + (raw > 21 ? 1 : 0) * .015; if (slow > .45 && !half) { half = true; spot.shadow.mapSize.setScalar(1024); spot.shadow.map?.dispose(); spot.shadow.map = null; spot.shadow.autoUpdate = false; } } if (half) spot.shadow.needsUpdate = (odd ^= 1) === 0; draw(); }
window.__g = { G, horde, step, draw, start, renderer, stat, fx, cam, A, get ratio() { return ratio; } }; document.title = Q.has('bot') ? 'ok' : document.title; requestAnimationFrame(frame);
