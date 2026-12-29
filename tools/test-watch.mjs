// Node 24，无需安装依赖。保留游戏、模型解码和相机，仅替换浏览器界面及 WebGL。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { sample, paths } from '../js/watch.js';

const blank = new Proxy(() => {}, { get: () => blank, apply: () => blank });
const ids = new Map(), storage = new Map();
function element(id) {
  if (!ids.has(id)) ids.set(id, new Proxy({ style: { setProperty() {} } },
    { get: (target, key) => key in target ? target[key] : blank }));
  return ids.get(id);
}
Object.assign(globalThis, {
  window: globalThis, document: { createElement: () => blank, getElementById: element, addEventListener: blank },
  localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k,v) => storage.set(k,v), removeItem: k => storage.delete(k) },
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, addEventListener: blank, requestAnimationFrame: blank,
  matchMedia: () => ({matches: false}), location: { search: '?sim&bot&q=1' }, blank,
  fetch: async url => ({ ok: true, json: () => JSON.parse(readFileSync(url, 'utf8')) })
});
const three = new URL('../vendor/three/build/three.module.min.js',import.meta.url);
const stub = 'data:text/javascript,' + encodeURIComponent(`export * from '${three}';
  export class WebGLRenderer { constructor() { return globalThis.blank; } }`);
registerHooks({ resolve(name, ctx, next) {
  return name === 'three' ? { shortCircuit: true, url: stub } : next(name,ctx);
} });
let seed = 43;
Math.random = () => (seed = (Math.imul(1664525,seed) + 1013904223) >>> 0) / 4294967296;
await import('../js/main.js');
const { G, B0, start, choose, step, nextWave, crew, horde, buy, keep, resume, runSave,
  pause, useSkill, damage, camera, pressSkill } = globalThis.__g;
function camp(duo = false) {
  start(false,duo);
  while (G.ask) choose(0);
  assert.equal(G.mode,'camp');
}
function play(duo = false) {
  camp(duo);
  nextWave();
  G.plan = [[300,0,'walk','']];
}
function enemy(type, hp = 50000) {
  const z = horde.walker(0,type,hp,1,4);
  Object.assign(z,{x:0,z:14,t:6,sp:0});
  return z;
}
function frames(n) { for (let i = 0; i < n; i++) step(1/60); }
const original = [1,2,3,4];
assert.deepEqual(sample(original,3,()=>.999),[4,1,2]);
assert.deepEqual(original,[1,2,3,4]);

camp(true);
G.gold = 999;
assert.ok(buy(-1));
assert.equal(runSave.get().gold,G.gold);
assert.equal(runSave.get().tl,G.tl);
for (let i = 0; i < 4; i++) if (!crew.lv[i]) buy(i);
assert.equal(crew.total,2);
resume();
assert.ok(G.expedition);
assert.equal(crew.total,2);
assert.equal(buy(crew.lv.findIndex(n => !n)),false);

// 旧档补选路线和专长，不改变已经生成的夜晚选项。
for (const [i,path] of paths.entries()) for (const [j,spec] of path.specs.entries()) {
  camp();
  const d = runSave.get();
  delete d.path; delete d.spec; delete d.crewHp;
  d.wave = 9; d.routes = ['blood','fog'];
  runSave.put(d);
  resume(); choose(i); choose(j);
  assert.equal(G.mode,'camp');
  assert.equal(G.path,path.id);
  assert.equal(G.spec,spec.id);
  resume();
  assert.equal(G.spec,spec.id);
  assert.deepEqual(G.routes,d.routes);
}
camp();
if (!crew.lv[0]) crew.hire(0);
crew.g[0] = null; crew.down[0] = 8;
keep(); resume(); nextWave();
assert.equal(crew.g[0].hp/crew.g[0].max,.5);

play();
G.skills = [{id:'frost',n:1,cd:0}];
pressSkill(0);
assert.equal(G.tgt,0);
pause(true);
assert.equal(G.tgt,-1);
assert.equal(useSkill(0,{x:0,z:14}),false);
pause(false);
G.skills = [{id:'flare',n:1,cd:0}];
G.hold = 1; B0.wantA = 0; B0.wantD = 14;
const target = enemy('walk');
frames(120);
assert.ok(useSkill(0)); frames(1);
const before = target.hp;
damage(target,10,null,{soft:1});
assert.equal(before-target.hp,20.25);

play();
G.wave = 15;
G.skills = [{id:'stop',n:1,cd:0}];
const frozen = enemy('boss');
frozen.beamT = 1.8; frozen.ba = 0;
const hp = G.hp;
assert.ok(useSkill(0)); frames(60);
assert.equal(frozen.beamT,1.8);
assert.equal(G.hp,hp);

for (const manual of [true,false]) {
  play(true); G.wave = 15; G.camK = 1; G.focus = 0;
  const boss = enemy('boss');
  for (const fraction of [.6,.25]) {
    damage(boss,1e8,null,{soft:1});
    damage(boss,1e8,null,{soft:1});
    assert.equal(boss.hp,boss.max*fraction);
    for (let i = 0; boss.overload && i < 650; i++) {
      const p = boss.overload.nodes.find(p => p.charge < 1);
      if (manual) {
        G.hold = 1;
        B0.wantA = Math.atan2(p.x,p.z);
        B0.wantD = Math.hypot(p.x,p.z);
      }
      step(1/60);
      if (i === 1) {
        camera(1/60);
        assert.ok(!element('aim0').style.transform.includes('NaN'));
      }
    }
    assert.ok(!boss.overload);
  }
  assert.equal(G.interrupts,manual ? 2 : 0);
  assert.equal(G.mode,manual ? 'play' : 'lose');
}
console.log('通过：抽选、升级、远征名额、旧档六专长、伙伴归队、暂停、强光、时停、终夜打断与超时');
