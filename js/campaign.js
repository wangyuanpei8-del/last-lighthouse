import { maps,modes,towers,tech,trials,legends,classes,eras,risks,places,maxHp,medals,rewards,endings,randomFor,fresh,loadBook,target } from './atlas.js';
import { sample } from './watch.js';
import { RELICS } from './relics.js';
import { outpost,home } from './outpost.js';
import { front } from './coast.js';
import { stories } from './stories.js';
import { controls } from './harbor.js';
const {min,max,floor,round}=Math;
const once=(list,id)=>{if(!list.includes(id))list.push(id);};
export function campaign(c) {
  const {G,crew,scene,world,ask,banner,tip,setMax,$,V}=c;
  const F=front(c),view=outpost(scene,world,G,c.horde,c.fx,c.lm),book=loadBook();
  const options={map:0,mode:0,rank:0,tower:0,seed:''};
  const rng=k=>randomFor(G.v.seed+'/'+G.wave+'/'+k);
  function seeded(k,fn){
    const original=Math.random;
    try{Math.random=rng(k);return fn();}finally{Math.random=original;}
  }
  const count=()=>crew.total+G.v.team.length;
  function limit(){
    const v=G.v;
    if(F.has(6))return 0;
    if(v.mode===5)return 1;
    if(G.expedition)return 2;
    return v.tower===4?v.limit+1:v.limit;
  }
  function reset(loading){
    if(!loading)G.v=fresh({...options,lockReef:book.ach.length<2});
    const v=G.v;
    if(!loading){
      if(v.mode===3){G.diff=1;G.expedition=false;}
      if(v.mode===4)G.gold+=70;
      if(v.mode===6)G.tl=1;
      v.trim=v.mode!==3&&book.ach.length>0;
      if(v.tower===1){G.wmul*=1.35;G.gmul*=.75;}
      if(v.tower===3){G.gmul*=1.45;setMax(-30);G.hp=G.maxHp;}
      if(v.tower===7)v.power=3;
    }
    F.reset();view.reset(v.map);
    G.ds=Array.from({length:20},(_,i)=>G.ds?.[i]||[0,0,0]);
    ui.reset();
  }
  function prize(i){
    if(G.v.legends.includes(i)||i===6&&count())return;
    G.v.legends.push(i);if(i===10)G.maxHp=G.hp=1;
    banner(legends[i][0]);
  }
  const stock=()=>legends.map((_,i)=>i).filter(i=>!F.has(i)&&(i!==6||!count()));
  F.gift=()=>{const i=sample(stock(),1,rng('gift'+G.v.legends.length))[0];if(i!=null)prize(i);else G.gold+=100;};
  function upgrade(done) {
    const v=G.v,stage=G.age;
    const pick=(ids,db,title,go)=>ask(title,'本局永久生效',ids.map(i=>({name:db[i][0],text:db[i][1],kind:maps[v.map][0],color:'#f4bd68'})),n=>{go(ids[n]);upgrade(done);});
    if(v.research>(v.breakthrough||0)){
      const level=v.research;
      G.mode='pick';
      return ask(eras[level-1]+' · 远海科技','每一次突破都可选择新的航线',[
        {kind:'炮击',name:'深水齐射',text:'主炮威力再提高 25%。'},
        {kind:'供能',name:'潮汐电池',text:'入夜电力充满，持续自动补电。'},
        {kind:'舰队',name:'蜂群增援',text:'增派一架无人机，所有远航伙伴强化一级。'}
      ],i=>{
        v.breakthrough=level;
        if(!i)G.wmul*=1.25;
        if(i===1)v.cells=(v.cells||0)+1;
        if(i===2){v.swarm=(v.swarm||0)+1;for(const p of v.team)p.lv=min(5,p.lv+1);}
        upgrade(done);
      });
    }
    if(stage>=2&&!v.tech.some(i=>i<3))return pick([0,1,2],tech,'工业改造',i=>v.tech.push(i));
    if(stage>=4&&!v.tech.some(i=>i>=3))return pick(sample([3,4,5,6,7,8],3,rng('tech')),tech,'终极武装',i=>v.tech.push(i));
    if(stage>v.runs){
      v.runs=stage;
      if(stage===1||stage===3){
        const ids=sample(stock(),3,rng('legend'));
        if(ids.length)return pick(ids,legends,'失落的传说',prize);
      }
    }
    done();
  }
  function incident(done,old) {
    const v=G.v,events=stories(c,F);
    const available=events.map((_,i)=>i).filter(i=>!v.stories.includes(i)&&i!==20&&(i!==1||count()));
    if(!v.customs&&(!available.length||rng('old')()<.23))return old();
    const id=v.customs?20:sample(available,1,rng('event'))[0];v.customs=false;
    const [title,sub,...cards]=events[id];
    ask(title,sub,cards.map(p=>({...p,kind:'航海见闻',color:'#74d8d0'})),i=>{cards[i].go();once(v.stories,id);done();});
  }
  const rush=()=>G.v?.mode===4;
  const boss=w=>rush()&&!G.endless||w%3===0;
  const isFinal=z=>z.age===4&&!z.echo&&!z.hiddenBoss&&!G.endless&&(G.wave===15||G.wave===target(G.v));
  function forecast(list){
    const v=G.v;
    if(v.map===3)for(const f of list)f.a=Math.round(f.a/1.571)*1.571;
    if(rush()&&!G.endless)return [{t:2,a:rng('boss')()*6.28}];
    if(v.map===7)list.forEach((f,i)=>f.a=i%2?1.57:-1.57);
    return list;
  }
  function launch(){
    const v=G.v,w=G.wave,r=F.reset(),rand=rng('night');
    const add=(t,kind,tag='',age)=>G.plan.push([t,rand()*6.28,kind,tag,age]);
    if(rush()&&!G.endless){G.plan=[];add(2,'boss','',G.age);G.plan[0][1]=G.fore[0].a;G.evq=[];G.fore=[{t:2,a:G.plan[0][1]}];}
    if(v.rank===1)add(7,'walk','elite');
    if(v.rank===2||G.endless||v.mode===2&&w>15){r.risk=floor(rand()*risks.length);r.warning=risks[r.risk];}
    if(v.rank===5&&boss(w))add(6,'boss','echo',floor(rand()*4));
    if(v.hidden||v.clues>=3&&!v.visited){v.hidden=false;v.visited=true;add(8,'boss','secret',2);tip('海底密门已开 · 隐藏首领正在靠近');}
    if(v.invader){for(let i=0;i<8;i++)add(3+i,'run','iron',4);v.invader=false;}
    if(v.extra){add(5,'fat','elite');v.extra=0;}
    if(v.map===3)for(const p of G.plan)p[1]=round(p[1]/1.571)*1.571;
    G.plan.sort((a,b)=>a[0]-b[0]);G.left=G.plan.length;
    if(v.cells)v.energy=100;
    if(v.flame){G.flare=8;v.flame=false;}
    if(v.rescue||(!rush()&&[4,8,11,14].includes(w))){r.boat={a:rand()*6.28,progress:0};v.rescue=false;tip('海上有人求救！按住照那艘小船一秒半，18 秒后就沉了');}
    for(const [i,p] of v.team.entries()){
      Object.assign(p,home(i));p.off=false;
      if(!p.hp&&v.rank!==3)p.hp=p.max*.5;
      else if(p.hp)p.hp=min(p.max,p.hp+p.max*.45);
      if(p.id===7&&p.hp){if(G.gold>=18)G.gold-=18;else p.off=true;}
    }
    r.mine=v.trap;v.trap=false;
    v.relicRoll=0;ui.reset();
  }
  function dawn(){
    const v=G.v;
    if(F.r.boat){v.missed++;F.r.boat=null;}
    v.wood+=2;
    if(v.grid)v.energy=min(100,v.energy+35);
    if(v.isolate)v.isolate--;
    for(const b of v.slots)if(b?.hp){
      if(v.smith)b.hp=min(maxHp(b),b.hp+15);
      b.wet=false;
    }
    G.gold+=v.slots.filter(b=>b?.hp&&b.id===12).map(b=>12*b.lv).sort((a,b)=>b-a).slice(0,2).reduce((a,n)=>a+n,0);
    G.gold+=(F.tech(1)?45:0)+12*min(3,v.recruits)+(rush()?180+G.wave*100:0);
    if(v.rank===6)v.resist=G.ds.reduce((best,s,i)=>s[0]>G.ds[best][0]?i:best,0);
    F.r.tide=v.map===8?min(1,G.wave*.07):0;
    F.r.markers=[];F.r.souls=[];F.r.radar=[];F.r.drones=0;
    if(v.mode===1&&G.wave>=15&&G.wave%3===0&&G.wave<30){
      v.research++;setMax(24);G.gold+=120;
      banner(eras[v.research-1]);tip('远征突破 · 设施、远航伙伴和舰队火力提升');
    }
    if(v.mode===2&&G.wave>=15)G.endless=true;
  }
  function record(win) {
    const v=G.v;
    const key=[v.mode,v.mode===3?v.seed:v.map,G.diff,v.rank,+G.expedition].join('/');
    const total=G.ds.reduce((a,s)=>a+s[1],0);
    const mvp=classes.map((name,i)=>[name,i<4?G.ds[i+2][1]+G.ds[i+6][1]:G.ds[i+8][1]]).sort((a,b)=>b[1]-a[1]);
    const pct=n=>round(100*n/max(1,total))+'%';
    const tall=[['主炮',G.ds[0][1]],['机关改造',G.ds[1][1]],['设施',G.ds[10][1]],['传说科技',G.ds[11][1]]].sort((a,b)=>b[1]-a[1]);
    const bestItem=Object.entries(v.equipment||{}).sort((a,b)=>b[1]-a[1])[0];
    const earnedBefore=book.ach.length;
    const flags=[win&&!count()&&!v.everRecruited,win&&!v.auto,win&&G.hp<=1,G.kills>=3000,win&&Object.keys(G.rel).length&&Object.keys(G.rel).every(k=>RELICS.find(r=>r.id===k)?.tag==='火'),v.legends.length>=3,G.endless&&G.wave>=50,v.rescued>=4&&!v.missed,v.secret,G.interrupts>=(v.mode===1?4:2)];
    const unlocked=[];
    flags.forEach((yes,i)=>{if(yes&&!book.ach.includes(i)){book.ach.push(i);unlocked.push(medals[i]);}});
    const ending=v.mode===1?4:v.secret?2:v.rescued>=3?1:!count()?3:0;
    if(win){once(book.end,ending);once(book.won,v.rank);book.unlocked=min(6,max(book.unlocked,v.rank+1));}
    for(const i of v.legends)once(book.seen,i);
    const score=G.kills+G.wave*100+v.rescued*200+G.interrupts*150+(win?1500:0);
    book.best[key]=max(book.best[key]||0,score);
    const build=[towers[v.tower][0],...({prism:['棱镜'],storm:['风暴'],guild:['同盟']}[G.path]||[]),...v.tech.map(i=>tech[i][0]),...v.legends.map(i=>legends[i][0])].join(' · ');
    book.scores.unshift({seed:v.seed,mode:v.mode,map:v.map,w:G.wave,k:G.kills,score,win,build});
    book.scores.length=min(30,book.scores.length);
    try{localStorage.setItem('lighthouse-journal-2',JSON.stringify(book));}catch{tip('本机存储不可用，成绩只保留到离开页面。');}
    $('summary').textContent=[
      win?'结局 · '+endings[ending]+'    '+['雾散了，归港的汽笛穿过礁石。','获救者接过灯钥匙，下一班守夜人已就位。','海底的来信只有一句话，别再点亮那座塔。','岛上只剩你和那束光。','第五次跃迁后，海图上出现了另一片星空。'][ending]:'失守 · '+maps[v.map][0],
      build, '总伤害 '+round(total)+' · 主炮 '+pct(G.ds[0][1])+' · 伙伴 '+pct(mvp.reduce((a,p)=>a+p[1],0)),
      '塔身承伤 '+round(v.taken)+' · 获得 '+floor(v.earned)+' 金 · 营救 '+v.rescued+' 艘',
      '伙伴 MVP '+(mvp[0][1]?mvp[0][0]:'无')+' · 最强火力 '+(tall[0][1]?tall[0][0]:'无'),
      bestItem?'最强装备 · '+bestItem[0]+'  '+round(bestItem[1])+' 直接伤害':'',
      '得分 '+score+' · 同组最佳 '+book.best[key]+' · 种子 '+v.seed,
      unlocked.length?'新成就 · '+unlocked.join('、'):'',
      ...rewards.slice(earnedBefore,book.ach.length).map(s=>'解锁 · '+s)
    ].filter(Boolean).join('\n');
  }
  const ui=controls(c,F,options,book,limit,count,stock,prize);
  function paint(dt){
    if(!G.v||G.mode==='title')return;
    ui.update();
    if((F.r.draw=(F.r.draw||0)-dt)<=0||G.mode==='camp'&&ui.dirty){
      F.r.draw=0;view.draw(G.v,F.r);ui.dirty=false;if(view.stale())c.bake();
    }
  }
  return {glow:dt=>view.glow(G.v,F.r,dt),marks:()=>[...F.r?.boat?[F.r.boat]:[],...F.r?.markers||[]].filter(p=>p.x!=null),F,ui,book,options,reset,limit,count,paint,incident,upgrade,seeded,rng,forecast,launch,dawn,record,boss,rush,isFinal,
    end:()=>target(G.v),black:()=>F.r&&(F.r.dark||F.has(1)||G.v.rank===4&&G.v.fuel<=0)&&!G.hold&&!G.boss?.overload};
}
