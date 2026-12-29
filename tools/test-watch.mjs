// Node 24，无需安装依赖。保留游戏、模型解码和相机，仅替换浏览器界面及 WebGL。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { sample, paths } from '../js/watch.js';
import { SKILLS } from '../js/skills.js';

const blank = new Proxy(() => {}, { get: () => blank, apply: () => blank });
const ids = new Map(), storage = new Map();
function element(id) {
  if (!ids.has(id)) ids.set(id, new Proxy({ style: { setProperty() {} } },
    { get: (target, key) => key in target ? target[key] : blank }));
  return ids.get(id);
}
Object.assign(globalThis, {
  window: globalThis, document: { createElement: () => blank, getElementById: element, addEventListener: blank, body: blank },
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
  pause, useSkill, damage, camera, pressSkill, autoOn } = globalThis.__g;
function camp(duo = false) {
  start(false,duo);
  while (G.ask) choose(0);
  assert.equal(G.mode,'camp');
}
// 让某个伙伴在场，并带上指定的绝招
function give(i, id) {
  if (!crew.lv[i]) crew.hire(i);
  G.skills[i] = {id,n:1,cd:0};
}
autoOn.fill(0);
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
for (let i = 0; i < 4; i++) if (!crew.lv[i]) { buy(i); while (G.ask) choose(0); }
assert.equal(crew.total,2);
assert.equal(G.skills.filter(Boolean).length,2);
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
keep(); resume(); while (G.ask) choose(0); nextWave();
assert.equal(crew.g[0].hp/crew.g[0].max,.5);

play();
give(3,'frost');
pressSkill(3);
assert.equal(G.tgt,3);
pause(true);
assert.equal(G.tgt,-1);
assert.equal(useSkill(3,{x:0,z:14}),false);
pause(false);
give(2,'flare');
G.hold = 1; B0.wantA = 0; B0.wantD = 14;
const target = enemy('walk');
frames(120);
target.hp = 50000;
assert.ok(useSkill(2)); frames(1);
const before = target.hp;
damage(target,10,null,{soft:1});
assert.equal(before-target.hp,20.25);

play();
G.wave = 15;
give(3,'stop');
const frozen = enemy('boss');
frozen.beamT = 1.8; frozen.ba = 0;
const hp = G.hp;
assert.ok(useSkill(3)); frames(60);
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
// 旧档没有伙伴绝招：继续时补选，选完能玩
camp();
if (!crew.lv[0]) { crew.hire(0); while (G.ask) choose(0); }
{ const d = runSave.get(); d.crew = d.crew; d.skills = [{id:'fix',n:2},{id:'oil',n:1}]; runSave.put(d); }
resume(); while (G.ask) choose(1);
assert.equal(G.mode,'camp');
for (let i = 0; i < 4; i++) assert.equal(!!G.skills[i],crew.lv[i] > 0);

// 十二个绝招都放得出来，倒下的人放不了，自动能放、手动不会自己放
for (const S of SKILLS) for (const auto of [0,1]) {
  play(); give(S.cls,S.id); for (let i = 0; i < 4; i++) if (i !== S.cls) G.skills[i] = null;
  autoOn.fill(auto);
  const g = crew.g[S.cls], pack = [];
  if (S.id === 'moon') G.hp = G.maxHp*.3;
  for (let i = 0; i < 12; i++) { const z = enemy(i ? 'walk' : 'fat'); z.x = 4+(i%4)*.9; z.z = 4+(i>>2)*.9; pack.push(z); }
  if (!auto) {
    frames(60); assert.equal(G.skills[S.cls].cd,0,S.id+' 手动');
    if (S.cls !== 2) { crew.g[S.cls] = null; crew.down[S.cls] = 9; assert.equal(useSkill(S.cls,{x:5,z:5}),false); crew.g[S.cls] = g; }
    assert.ok(useSkill(S.cls,{x:5,z:5}),S.id);
    assert.equal(useSkill(S.cls,{x:5,z:5}),false);
    frames(180);
  } else { frames(120); assert.ok(G.skills[S.cls].cd > 0,S.id+' 自动'); }
  assert.ok(!Number.isNaN(G.hp) && pack.every(z => !Number.isNaN(z.x+z.hp)),S.id);
}
autoOn.fill(0);
console.log('通过：抽选、升级、远征名额、旧档六专长、伙伴归队、暂停、强光、时停、终夜打断与超时、十二个绝招的手动和自动');
