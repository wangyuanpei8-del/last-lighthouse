import { places,maxHp,risks,randomFor,classes } from './atlas.js';
import { H,props,shore,SEA } from './world.js';
import { home } from './outpost.js';
import { gearScale,hpScale } from './ages.js';
const {sin,cos,min,max,hypot,atan2,abs}=Math;
const range=(a,b)=>hypot(a.x-b.x,a.z-b.z), origin={x:0,z:0};
export function front(c) {
  const {G,crew,horde,damage,fx,V,B0,lm,banner,tip,hurtTower,minion,arc}=c;
  let v,r;
  const has=i=>v.legends.includes(i), tech=i=>v.tech.includes(i);
  const crewed=i=>v.team.some(p=>p.id===i&&p.hp>0&&!p.off);
  const due=(id,t)=>{if(r.cd[id]>G.wt)return false;r.cd[id]=G.wt+t;return true;};
  const live=z=>z.state==='walk'&&z.t>.8&&!z.overload;
  const light=(p,radius=3)=>p.hot=G.hold&&G.foc>.6&&G.tgt<0&&(p.sea?B0.dist>18&&cos(B0.aim-atan2(p.x,p.z))>.992:hypot(p.x-B0.dist*sin(B0.aim),p.z-B0.dist*cos(B0.aim))<radius);
  // 海上的位置：离岸两米半
  const offshore=a=>{const d=v.map===7?min(19.8/max(.01,abs(sin(a))),24.6/max(.01,abs(cos(a))))+2.6:max(27.5,shore(a)+2);return {x:sin(a)*d,z:cos(a)*d,sea:true};};
  function reset(){
    v=G.v;
    r={cd:{},markers:[],souls:[],clouds:[],drones:0,tide:0,ice:1,lava:false,round:0,radar:[],rand:randomFor(v.seed+'/'+G.wave),clock:0};
    crew.permadeath=v.rank===3;
    for(const [i,b] of v.slots.entries())if(b)b.wet=wet(i);
    return r;
  }
  // 水真的淹过地面才算淹
  function wet(i) {const p=places[i];return SEA+r.tide>H(p.x,p.z)+.1||(v.map===1&&p.x>11&&!v.bridge);}
  // 传说和科技白送的伤害跟得慢；花钱建的设施、招的伙伴跟得紧一些
  const scale=(src=11)=>(src===11?gearScale(max(1,G.wave)):1.5*hpScale(max(1,G.wave))**.86)*(1+v.research*.16);
  const hit=(z,k,src=10,facility)=>{if(live(z))damage(z,k*scale(src),null,{soft:1,quiet:true,channel:src,facility});};
  function nearest(p,d=40) {
    let best=null;
    for(const z of horde.list)if(live(z)){const q=range(z,p);if(q<d){d=q;best=z;}}
    return best;
  }
  function ray(p,z,col=[1.7,1,.36],y=1.8) {
    fx.ray(V(p.x,y,p.z),V(z.x,1,z.z),col,.08,.16);
  }
  // 设施开火从枪口出，不从地基中间出
  function shot(p,b,z,col,y=2) {
    fx.ray(V(p.x+sin(b.dir)*1.7,H(p.x,p.z)+y,p.z+cos(b.dir)*1.7),V(z.x,1.2,z.z),col||[1.7,1,.36],b.id===1?.05:.08,.13);
    if(b.id<2)fx.halo(p.x+sin(b.dir)*2,H(p.x,p.z)+y,p.z+cos(b.dir)*2,1.6,.8,.5,.2,.5);
  }
  const throw_=(p,z,col)=>{const m=p.muz||[p.x,1.8,p.z];fx.ray(V(...m),V(z.x,1.2,z.z),col||[1.7,1,.36],.07,.14);};
  function splash(p,d,k,src=10,facility) {
    fx.ring(p.x,.5,p.z,d,.6,1.6,.55,.16,.16);
    for(const z of [...horde.list])if(range(z,p)<d)hit(z,k,src,facility);
  }
  function heal(n) {if(!has(5)&&G.hp>0)G.hp=min(G.maxHp,G.hp+n);}
  function attack(b,i,dt) {
    const p=places[i],id=b.id,l=b.lv;
    b.wet=wet(i);
    if(!b.hp)return;
    if(b.wet){b.hp=max(0,b.hp-dt*(r.final?3:.35));return;}
    if(r.lava&&abs(p.z)<4)b.hp=max(0,b.hp-dt*5);
    if(r.risk===1)b.hp=max(0,b.hp-dt*.5);
    if(!b.hp)return;
    if(crewed(0)&&crewed(4))b.hp=min(maxHp(b),b.hp+dt*2);
    if(id===7)v.energy=min(100,v.energy+dt*l*4);
    if(id===2)r.radar.push(p);
    if(id===6)for(const g of [...crew.g,...v.team])if(g&&g.hp>0&&range(p,g)<8)g.hp=min(g.max,g.hp+dt*l*g.max*.025);
    const z=nearest(p,[10,8,0,3,2.6,5,0,0,7,12,3,19,0,3,4][id]||2);
    if(!z)return;
    const dist=range(p,z);b.dir=atan2(z.x-p.x,z.z-p.z);
    if(G.stop<=0&&(dist<2.4||([10,13].includes(id)&&dist<3))){
      b.hp=max(0,b.hp-dt*(z.type==='boss'?65:8+G.wave*.9));b.hitT=G.t+.15;
      if(z.type!=='boss')z.stun=max(.21,z.stun||0);
    }
    if(id===8&&z.type!=='boss'&&dist>1) {
      z.x+=sin(b.dir)*-dt*3;z.z+=cos(b.dir)*-dt*3;
    }
    if(!due('b'+i,[1,.24,2,.6,1,.55,2,2,2,2,2,3,2,1,.5][id]))return;
    b.fired=G.t;
    if(id===0||id===1){shot(p,b,z);hit(z,(id===0?.55:.15)*l,10,id);}
    if(id===3||id===14)for(const q of horde.list)if(live(q)&&range(p,q)<4){q.cold=1.1;q.rush=0;if(id===3)hit(q,.12*l,10,id);}
    if(id===4){b.hp=0;splash(p,5,3*l,10,id);}
    if(id===5){shot(p,b,z,[3,.36,.1],2.1);splash(z,3,.32*l,10,id);}
    if(id===9){z.es=z.sh=0;z.stun=z.type==='boss'?.2:1.3;shot(p,b,z,[.3,2,3],1.9);hit(z,1.2*l,10,id);}
    if(id===11){const q={x:z.x,z:z.z},m=V(p.x+sin(b.dir)*1.4,2.2,p.z+cos(b.dir)*1.4);fx.puff(m.x,m.y,m.z,1.3);fx.lob(m,V(q.x,H(q.x,q.z)+.3,q.z),.9,()=>{if(G.mode==='play'){fx.boom(q.x,.6,q.z,1);splash(q,4,1.26*l,10,id);}});}
    if(id===13&&dist>0){z.x+=sin(b.dir);z.z+=cos(b.dir);}
  }
  function raise(z){
    if(r.souls.length<9)r.souls.push({x:z.x,z:z.z,life:8});
  }
  function died(z,o) {
    if(o.channel===14)G.gold+=2;
    if(z.hiddenBoss)v.secret=true;
    if(z.type==='boss'&&!v.bossLog.includes(z.age))v.bossLog.push(z.age);
    if(has(3))heal(1);
    if((crewed(1)&&G.kills%6===0)||(v.tower===5&&G.kills%12===0)||(tech(8)&&G.kills%5===0)||(has(4)&&r.rand()<.25))raise(z);
    if(z.corroded&&tech(7)&&r.clouds.length<8)r.clouds.push({x:z.x,z:z.z,life:2});
  }
  function revive() {
    const i=crew.lv.findIndex((n,i)=>n&&!crew.g[i]&&i!==2);
    if(i>=0){crew.down[i]=0;crew.spawn(i,3,1,.55);return true;}
    const p=v.team.find(p=>!p.hp);
    if(p){p.hp=p.max*.55;Object.assign(p,home(v.team.indexOf(p)));return true;}
    return false;
  }
  function squad(p,dt) {
    if(!p.hp||p.off)return;
    const id=p.id,src=id+12,l=1+(p.lv-1)*.55;
    const z=nearest(p);
    if(id===6){
      v.infected=false;
      if(!r.revive&&revive())r.revive=true;
      for(const q of [...crew.g,...v.team])if(q?.hp>0)q.hp=min(q.max,q.hp+q.max*dt*.014*l);
    }
    if(id===0&&due('repair',2)){
      const b=v.slots.filter(b=>b&&b.hp>0&&b.hp<maxHp(b)).sort((a,b)=>a.hp-b.hp)[0];
      if(b)b.hp=min(maxHp(b),b.hp+12*l);
    }
    if(!z)return;
    const d=range(p,z),a=p.dir=atan2(z.x-p.x,z.z-p.z);
    if(d<2.3&&G.stop<=0){p.hp=max(0,p.hp-dt*(9+G.wave*1.15));if(z.type!=='boss')z.stun=.2;}
    if(id===5&&d>1.8){p.x+=sin(a)*dt*6;p.z+=cos(a)*dt*6;return;}
    if(!due('s'+id,[.6,1.7,3,3,1.2,.85,2,.42][id]))return;
    p.act=(p.act||0)+1;
    if(id===2){const q={x:z.x,z:z.z},s=offshore(-1.57);fx.lob(V(s.x,1.6,s.z),V(q.x,H(q.x,q.z)+.3,q.z),1.1,()=>{if(G.mode==='play'){fx.boom(q.x,.6,q.z,1.2);splash(q,5,l*1.55,src);}});}
    else if(id===3){const q={x:z.x,z:z.z};fx.lob(V(...(p.muz||[p.x,2,p.z])),V(q.x,H(q.x,q.z)+.2,q.z),.7,()=>{if(G.mode==='play')r.clouds.push({...q,life:4,l,src});});}
    else if(id===5){splash(p,4.5,l*(p.hp<p.max*.5?2:.84),src);if(p.hp)p.hp=min(p.max,p.hp+4);}
    else {throw_(p,z,id===1?[1,.3,2]:id===6?[2,1.7,.9]:undefined);hit(z,l*[.44,.64,0,0,.65,0,.38,.6][id],src);}
  }
  function beforeDamage(z,o,d) {
    if(!v)return d;
    const source=o.channel??(o.src==='gun'?0:o.ally?2+o.ally.cls+(o.sk?4:0):1);
    if(source===v.resist&&v.rank===6)d*=.55;
    if(source===1&&v.tower===2)d*=1.35;
    if(source===3)z.bitten=G.wt+2;
    if(source===2&&z.bitten>G.wt)d*=2;
    if(source===4&&crewed(2)&&due('broadside',3))r.volley={x:z.x,z:z.z};
    if(o.ally&&v.infected)d*=1.35;
    if(z.type==='boss'){
      if(z.guardNodes?.length)d*=.65;
      if(z.age===1&&!(z.rear>G.wt)&&!z.b0&&!(z.exp>=1))d*=.33;
      if(z.ship)d*=.45;
      if(z.parts?.includes('甲'))d*=.68;
    }
    if(has(5))d*=1+min(.96,G.gold*.0012);
    return d;
  }
  const t0=()=>G.wt*.03;
  function boss(z,dt) {
    if(z.overload||dt<=0)return;
    const a=atan2(z.x,z.z), d=hypot(z.x,z.z);
    if(z.hiddenBoss){
      if(due('void',6)){G.emp=1.5;minion(z,'run',z.x+2,z.z,'shade');banner('深渊回声 · 熄灯');}
      return;
    }
    if(!z.intro&&z.t>1.2){
      z.intro=true;
      if(z.age===2)z.ship={...offshore(a+(r.boat&&cos(r.boat.a+t0()-a-.9)>.5?-1.4:.9)),kind:'ghost',name:'照沉幽灵船',c:'#c797ff'};
      if(z.age===3)z.parts=['甲','弹','刃'];
      if(z.age===4&&!z.phase)z.guardNodes=[-1,0,1].map(k=>({x:sin(a+k*.6)*14,z:cos(a+k*.6)*14,kind:'gen',name:'照掉发生器',c:'#85d4ff'}));
      tip(['巨人会冲锋，撞上路障就晕','按住照骑士背后的金圈，正面才打得动','海上有艘幽灵船护着它，按住照沉','按住照三个圈，依次拆掉护甲、弹仓和刀刃','三台蓝色发生器替它挡伤害，按住照掉'][z.age]);
    }
    function expose(p,need){
      r.markers.push(p);
      if(light(p))p.progress=(p.progress||0)+dt;
      p.q=min(1,(p.progress||0)/need);
      return p.progress>=need;
    }
    if(z.age===0){
      if(z.casting>0)ray(z,origin,[3,.35,.12],.6);
      if(z.rush>0&&(props.some(([x,w,q])=>hypot(z.x-x,z.z-w)<q+1.4)||places.some((p,i)=>v.slots[i]?.hp>0&&range(z,p)<3.5))){
        z.rush=0;z.stun=3;banner('巨人撞晕了');
      }
    }
    if(z.age===1&&!(z.rear>G.wt)){
      const p=z.back??={kind:'sigil',name:'照骑士背后',c:'#ffd36a'};p.x=sin(a)*min(22,d+3);p.z=cos(a)*min(22,d+3);
      if(expose(p,.8)){z.rear=G.wt+7;p.progress=0;z.sh=0;z.stun=1.5;}
    }
    if(z.ship&&expose(z.ship,1.25)){z.ship=null;z.stun=3;banner('幽灵船沉没');}
    if(z.parts?.length){
      for(const part of [...z.parts]){
        const angle=a+['甲','弹','刃'].indexOf(part)*1.8;
        const p=(z.panels??={})[part]??={x:sin(angle)*10,z:cos(angle)*10,kind:'sigil',name:'照'+{甲:'护甲',弹:'弹仓',刃:'刀刃'}[part],c:part==='甲'?'#9aeeff':part==='弹'?'#ff9933':'#ef5465'};
        if(expose(p,.7)){z.parts.splice(z.parts.indexOf(part),1);banner('击毁部件 · '+part);}
      }
    }
    if(z.guardNodes?.length)z.guardNodes=z.guardNodes.filter(p=>!expose(p,.55));
    if(z.age===4&&!z.phase&&due('mech',9))minion(z,'walk',z.x-2,z.z,'iron');
  }
  function spawn(z,tag) {
    if(tag==='secret'){z.hiddenBoss=true;z.size*=1.22;z.hp=z.max*=1.18;}
    if(z.type==='boss')return;
    if(v.map===5&&r.rand()<.24){z.x*=.52;z.z*=.52;}
    if(v.map===7&&r.rand()<.22){z.x=r.rand()>.5?9:-9;z.z=r.rand()*20-10;}
    if(v.map===1&&z.x>11){z.x=26;z.z=r.rand()*2-1;}
    if(v.map===2&&abs(z.x)>12){z.x=26*r.ice;z.z=r.rand()*3-1;}
    if(r.risk===4)z.sp*=1.22;
  }
  function boundary(z,dt) {
    if(v.map===1&&z.x>11&&abs(z.z)<5){
      if(!v.bridge){z.x=7;z.z=-22;z.t=min(z.t,.4);}
      else {z.z*=.7;v.bridge=max(0,v.bridge-dt*3);if(due('bridge',.65)){ray({x:20,z:0},z);hit(z,.6);}}
    }
    if(v.map===2&&abs(z.x)>11&&abs(z.z)<4){
      if(z.x*r.ice<0)z.z+=dt*7;else z.haste=.35;
    }
    if(r.lava&&abs(z.z)<2&&abs(z.x)>8){hit(z,.4*dt);z.cold=.4;}
    if(v.map===7&&abs(z.x)>19){z.x=Math.sign(z.x)*19;z.z=max(-24,min(24,z.z));}
    if(v.map===8&&range(origin,z)>20-r.tide*7&&!z.surfaced&&z.type!=='boss'){
      z.surfaced=true;const a=atan2(z.x,z.z);
      z.x=sin(a)*(20-r.tide*7);z.z=cos(a)*(20-r.tide*7);
    }
    if(v.map===3&&range(origin,z)>10){
      if(abs(z.x)>abs(z.z))z.z*=.88;else z.x*=.88;
    }
    if(has(1)&&!z.lit)hit(z,.13*dt,11);
    if(has(0)){
      const a=atan2(z.x,z.z)-B0.aim;
      if(cos(6*a)>.84){z.split=G.wt+.22;hit(z,.12*dt,11);}
    }
    if(tech(5)&&z.beam)hit(z,.37*dt,11);
    if(v.power===3&&v.energy>0&&range(z,origin)<7){z.cold=.45;hit(z,.08*dt);}
    if(has(8)&&z.type!=='boss'){
      const old=z.history??=[];old.push([G.wt,z.x,z.z]);
      while(old.length>1&&old[1][0]<G.wt-3)old.shift();
      if(r.rewind){z.x=old[0][1];z.z=old[0][2];}
    }
  }
  function tick(dt) {
    if(!v||G.mode!=='play')return;
    r.clock+=dt;
    if(r.clock<.099)return;
    dt=r.clock;r.clock=0;r.markers=[];r.radar=[];
    const t=G.wt;
    r.final=horde.list.some(z=>live(z)&&z.phase===2||z.overload&&z.phase===2);
    r.tide=max(0,(r.final?1:v.map===3?.5-.5*cos(t*Math.PI/12):v.map===8?min(1,G.wave*.07):0)-(v.tower===6?.25:0));
    r.lava=v.map===4&&t%10<4;r.ice=t%24<12?1:-1;
    if(v.rank===4&&!r.dark)v.fuel=max(0,v.fuel-dt*.72);
    if(r.dark)v.energy=min(100,v.energy+dt*4);
    if(v.cells)v.energy=min(100,v.energy+v.cells*dt*2.5);
    if(v.power||v.tower===7)v.energy=max(0,v.energy-dt*((v.power?2:0)+(v.tower===7?1:0)));
    if(r.risk===3&&t%12<1.2)G.emp=.22;
    if(r.risk===0||v.map===5)G.fog=.28;
    if(r.boat){
      const p=r.boat; Object.assign(p,offshore(p.a+t*.03));p.name='照救援船 '+max(0,Math.ceil(18-t));p.c='#ffa642';p.sink=max(0,t-16)*.6;
      if(light(p,3.5))p.progress+=dt;
      p.q=min(1,p.progress/1.45);
      if(p.progress>=1.45){v.rescued++;v.clues++;G.gold+=65;r.boat=null;banner('获救者带来一张海图 · +65');}
      else if(t>18){r.boat=null;v.missed++;banner('求救信号消失了');}
    }
    for(const z of [...horde.list])if(z.state==='walk'&&z.type==='boss'&&G.stop<=G.stop0/2)boss(z,dt);
    r.rewind=has(8)&&t>10&&due('rewind',10);
    if(G.stop<=0)for(const z of [...horde.list])if(live(z))boundary(z,dt);
    for(const [i,b] of v.slots.entries())if(b)attack(b,i,dt);
    for(const p of v.team)squad(p,dt);
    if(r.volley){splash(r.volley,4,1.55,14);r.volley=null;}
    r.clouds=r.clouds.filter(p=>{
      if(Math.random()<.5){const a=Math.random()*6.28,d=Math.random()*3;fx.cloud({x:p.x+sin(a)*d,y:.5,z:p.z+cos(a)*d,vy:.35,s0:1.2,s1:2.8,l:1.3,a:.3,c:[.35,.75,.22]});}lm.add(p.x,p.z,4,.2,.7,.15);
      for(const z of horde.list)if(live(z)&&range(p,z)<4){z.es=0;z.corroded=true;hit(z,dt*.34*(p.l||1),p.src??11);}
      return (p.life-=dt)>0;
    });
    r.souls=r.souls.filter(p=>{
      const z=nearest(p);if(z){const a=atan2(z.x-p.x,z.z-p.z);
        if(range(z,p)>1.6){p.x+=dt*5*sin(a);p.z+=dt*5*cos(a);}
        else {hit(z,dt*.65,11);z.cold=.4;}
      }
      if((p.life-=dt)>0)return true;
      if(crew.lv[3]&&crewed(1))splash(p,4,1.1,11);
      return false;
    });
    const z=nearest(origin);
    r.drones=(v.swarm||0)+(has(7)?6:0)+(tech(4)?3:0)+(crewed(4)?1:0)+(v.research>=2?2:0);
    if(z){
      if(crewed(4)&&due('robot',5)||tech(1)&&due('factory',7))raise(origin);
      if(tech(0)&&due('pierce',1)){z.sh=0;ray(origin,z);hit(z,.6,11);}
      if(tech(2)&&due('tesla',2))arc(z,V(0,7,0),scale()*.65,5,{channel:11});
      if(tech(3)&&due('missiles',4))for(const q of horde.list.filter(live).slice(0,2)){ray(origin,q);splash(q,4,1.1,11);}
      if((tech(6)||v.research>=3)&&due('pulse',6))for(const q of horde.list)if(live(q)){q.es=0;if(q.age===4)q.stun=1;hit(q,.4,11);}
      if(tech(7)&&due('toxin',4))r.clouds.push({x:z.x,z:z.z,life:4});
      if((v.tower===6||has(9))&&due('squid',6)){const q=horde.list.find(q=>live(q)&&range(q,origin)>14)||z;r.squid={x:q.x,z:q.z,t:G.t};fx.splash(q.x,q.z,2);splash(q,6,2,11);}
      if(r.drones&&due('swarm',.52))for(let i=0;i<r.drones;i++){
        const a=G.t*1.6+6.28*i/r.drones,p={x:sin(a)*7,z:cos(a)*7},q=nearest(p);
        if(q){ray(p,q,[.3,2,1.6],4);hit(q,.24,crewed(4)&&i===0?16:11);}
      }
      if(v.future&&due('radio',3)){ray(origin,z,[.6,2,3],9);hit(z,1.5,11);}
      if(v.infected&&due('fever',10)&&r.rand()<.4)hurtTower(8);
      if(r.mine&&range(z,origin)<6){r.mine=false;splash(z,6,2);}
    }
    if(has(0))for(let i=1;i<6;i++){const a=B0.aim+Math.PI*i/3;fx.ray(V(0,7,0),V(24*sin(a),0,24*cos(a)),[1.2,.76,.3],.13,.13);}
    if(r.dark)for(const q of horde.list)if(!q.lit&&q.type==='walk'&&q.t<3)q.cold=.4;
  }
  return {reset,tick,spawn,died,beforeDamage,wet,has,tech,heal,splash,revive,nearest,
    get r(){return r;},get v(){return v;}};
}
