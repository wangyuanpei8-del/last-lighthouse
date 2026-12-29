// Node 24 · 复用真实游戏初始化与原回归用例。此文件不需要第三方测试框架。
import assert from 'node:assert/strict';
await import('./test-watch.mjs'); // 它登记了 three 的查找方式，下面几个模块要等它跑完再载入
import { fresh, modes, maps, towers, trials, works, tech, legends, jobs, target, places, maxHp } from '../js/atlas.js';
const { H } = await import('../js/world.js'), { stories } = await import('../js/stories.js');
const { voyage, G, crew, horde, step, choose, start, keep, resume, nextWave, runSave, damage, buy, has, nightEnd }=globalThis.__g;
const {ui,F,options}=voyage;
function optionsFor(mode=0,map=0,tower=0,rank=0){
  Object.assign(options,{mode,map,tower,rank,seed:'port-test'});
}
function pick(){
  for(let k=0;G.ask;k++){assert.ok(k<15);choose(G.ask.cards.findIndex(c=>!c.off));}
}
function camp(){start();pick();assert.equal(G.mode,'camp');}
function unit(x,z,age=0,type='walk'){
  const q=horde.walker(0,type,10000,1,age);
  Object.assign(q,{x,z,t:5,sp:0});
  return q;
}
function wait(n){for(let i=0;i<n;i++)step(1/60);}
function battle(){
  nextWave();G.plan=[[500,0,'walk','']];G.hp=G.maxHp=20000;
}
assert.deepEqual(fresh({mode:3,map:1,tower:5,rank:6},new Date('2026-12-30T00:00Z')),fresh({mode:3},new Date('2026-12-30T14:00Z')));
assert.equal(target(fresh({mode:4})),5);
assert.equal(target(fresh({mode:1})),30);
assert.equal(target(fresh({mode:2})),Infinity);
for(let i=0;i<5;i++){ui.show(true,i);ui.close();}
assert.equal(fresh({map:8,lockReef:true}).map,0);
for(let i=0;i<100;i++)assert.notEqual(fresh({map:-1,lockReef:true,seed:String(i)}).map,8);
const medalsBefore=voyage.book.ach;
voyage.book.ach=[0,1];
for(let i=0;i<maps.length;i++){
  optionsFor(i%modes.length,i,i%towers.length,i%trials.length);camp();
  if(G.v.mode!==3)assert.equal(G.v.map,i);
  assert.ok(Number.isFinite(H(13,8)));
  for(let j=0;j<5;j++){ui.show(false,j);ui.close();}
  nextWave();ui.show(false,3);const t=G.wt;step(1/60);assert.equal(G.wt,t);ui.close();
  wait(60);voyage.paint(.1);assert.ok(Number.isFinite(G.hp));
}
voyage.book.ach=medalsBefore;
optionsFor(3);
function daily(){camp();nextWave();return JSON.stringify([G.v.seed,G.v.map,G.fore,G.plan,G.evq]);}
assert.equal(daily(),daily());
optionsFor(6);camp();assert.equal(has('auto'),false);assert.ok(G.tl>=1);
optionsFor(5);camp();assert.equal(voyage.limit(),1);
optionsFor(0,0,4);camp();assert.equal(voyage.limit(),5);optionsFor(0,0,0);camp();assert.equal(voyage.limit(),4);
optionsFor(0,1,0,3);camp();
if(!crew.lv[0])crew.hire(0);
crew.g[0]=null;crew.down[0]=9;keep();resume();pick();battle();wait(90);
assert.equal(crew.g[0],null);
G.v.bridge=0;
const rerouted=unit(14,0);wait(8);assert.ok(rerouted.z<-10);
optionsFor(0,3);camp();
G.v.slots[6]={id:7,hp:95,lv:1};G.v.energy=0;
G.v.team=[{id:1,hp:87,max:110,lv:2,x:0,z:0}];G.v.legends=[8];G.v.tech=[1,6];
keep();resume();pick();
assert.equal(G.v.team[0].hp,87);assert.equal(G.v.slots[6].id,7);assert.deepEqual(G.v.legends,[8]);
battle();G.wt=12;unit(0,12);wait(10);assert.ok(G.v.slots[6].wet);
G.wt=24;wait(10);assert.ok(!G.v.slots[6].wet&&G.v.energy>0);
for(let i=0;i<jobs.length;i++){
  const p={x:2,z:4,id:i,hp:100,max:110,lv:3};G.v.team=[p];
  unit(2,5);wait(20);voyage.paint(.1);assert.ok(Number.isFinite(p.hp));
}
for(let i=0;i<works.length;i++){
  const b=G.v.slots[0]={id:i,lv:2};b.hp=maxHp(b);F.r.cd.b0=0;
  const p=places[0];unit(p.x,p.z+.5);wait(10);voyage.paint(.1);
  assert.ok(Number.isFinite(b.hp));if(i===4)assert.equal(b.hp,0);
}
assert.ok(G.v.equipment['自动弩炮']>0);
assert.ok(G.v.equipment['地雷']>0);
G.v.tech=tech.map((_,i)=>i);G.v.legends=legends.map((_,i)=>i);
for(let i=0;i<5;i++)unit(5+i*2,5,i,'boss');
wait(80);voyage.paint(.1);
assert.equal(F.r.drones,9);
assert.ok(G.ds.flat().every(Number.isFinite));
const events=stories({G,crew},F);assert.equal(events.length,24);
assert.ok(events.every(([, ,...choices])=>choices.some(x=>!x.off)));
optionsFor(0,0,0,5);camp();G.wave=2;nextWave();
assert.equal(G.plan.filter(p=>p[2]==='boss').length,2);
optionsFor(1);camp();G.wave=14;G.age=4;nextWave();nightEnd();
G.hp=G.maxHp*.4;voyage.paint(.2);
assert.equal(G.v.research,1);assert.notEqual(G.mode,'win');
optionsFor(2);camp();G.wave=14;G.age=4;nextWave();nightEnd();
G.hp=G.maxHp*.4;voyage.paint(.2);
assert.ok(G.endless);assert.notEqual(G.mode,'win');
optionsFor(1);camp();G.wave=29;G.age=4;nextWave();nightEnd();
assert.equal(G.mode,'win');assert.equal(runSave.get(),null);
assert.equal(voyage.book.scores[0].w,30);
console.log('通过：种子、航海图、难度、营地读档、断桥、潮汐、远航伙伴、设施、科技、事件、双首领、无尽与远征结局');

// 用面板实际生成的按钮验证购买、升级、移动、招募和存档，而非直接写结果。
const {controls}=await import('../js/harbor.js');
const nodes=new Map();
function node(tag,cls='',content=''){
  return {tag,cls,textContent:content,style:{},children:[],classList:{add(){},remove(){},toggle(){}},append(...x){this.children.push(...x);},
    prepend(...x){this.children.unshift(...x);},
    replaceChildren(...x){this.children=x;},showModal(){},close(){}};
}
function $(name){if(!nodes.has(name))nodes.set(name,node(name));return nodes.get(name);}
function click(label,where='pages'){
  const all=p=>[p,...(p.children||[]).flatMap(all)];
  const button=all($(where)).find(p=>p.tag==='button'&&(p.textContent||p.children.find(c=>c.textContent)?.textContent||'').startsWith(label));
  assert.ok(button&&!button.disabled,label);button.onclick();
}
optionsFor();camp();G.gold=600;
const noop=()=>{}, overlay=controls({G,crew,horde,$,el:node,keep,bar:noop,hud:noop,refresh:__g.refresh},F,options,voyage.book,voyage.limit,voyage.count,()=>[],noop);
overlay.reset();overlay.show(false);click('自动弩炮');
assert.equal(G.gold,560);assert.equal(runSave.get().voyage.slots[0].id,0);
click('升级');assert.equal(G.v.slots[0].lv,2);
click('移动');click('2 空地');
assert.equal(G.v.slots[0],null);assert.equal(G.v.slots[1].lv,2);
G.v.slots[1].hp=0;overlay.close();overlay.show(false);click('2 废墟');click('维修');assert.equal(G.v.slots[1].hp,190);
click('拆除');assert.equal(G.v.slots[1],null);
click('招募','ports');click('工程师');click('工程师');assert.equal(G.v.team[0].lv,2);
click('补给','ports');for(const label of ['维修包','冰冻弹','舰炮支援','燃烧弹','电磁脉冲','紧急召回'])click(label);overlay.close();
resume();pick();assert.equal(G.v.team[0].id,0);assert.deepEqual(G.v.items,[1,1,1,1,1,1]);
battle();overlay.reset();overlay.show(false,3);click('电磁脉冲');assert.equal(G.v.items[4],0);assert.ok(!G.chart);
console.log('通过：工位买卖、维修、移动、远航伙伴招募升级、补给与指令按钮');

optionsFor();camp();G.gold=500;overlay.reset();
voyage.book.ach=[];
overlay.show(false,1);
assert.throws(()=>click('雇佣兵'),assert.AssertionError);overlay.close();
voyage.book.ach=[3];
overlay.show(false,1);click('雇佣兵');overlay.close();
assert.ok(G.v.team.some(p=>p.id===7));assert.ok(G.v.everRecruited);
overlay.show(true,1);assert.throws(()=>click('深海孤礁'),assert.AssertionError);overlay.close();
voyage.book.ach=[3,5];overlay.show(true,1);click('深海孤礁');overlay.close();
camp();assert.equal(G.v.map,8);
battle();const dummy=unit(5,0);
damage(dummy,15,null,{src:'gun',soft:true});
assert.ok(G.v.equipment['长矛弩']>0);
nightEnd();for(let i=0;G.mode!=='camp'&&i<300;i++){pick();step(1/60);}assert.equal(G.mode,'camp');const total=G.v.equipment['长矛弩'];keep();resume();pick();
assert.equal(G.v.equipment['长矛弩'],total);
console.log('通过：勋章奖励、海域与伙伴解锁、武器和设施伤害归属及存读档');
