import { maps,modes,towers,tech,trials,legends,classes,eras,risks,places,maxHp,medals,rewards,endings,randomFor,works,jobs,links,cost,crewCap,crewCost } from './atlas.js';
import { sample } from './watch.js';
import { home } from './outpost.js';
import { AGES,hpScale } from './ages.js';
import { RELICS } from './relics.js';
const labels=['维修包','冰冻弹','舰炮支援','燃烧弹','电磁脉冲','紧急召回'];
const {floor,ceil,min,max}=Math;
export function controls(c,F,opts,book,limit,count,stock,prize){
  const {G,$,crew,el,keep,bar,horde,refresh,gain,hud}=c;
  const panel=$('harbor'),body=$('pages'), tabs=$('ports');
  let v,tab=0,slot=0,moving=-1,open=false,stamp='',begin=false;
  const status=()=>maps[v.map][0]+' · '+floor(G.gold)+' 金 · '+count()+'/'+limit()+' 人 · 木材 '+v.wood+' · 电 '+floor(v.energy)+' · 燃料 '+ceil(v.fuel);
  const button=(title,fn,off=false,active=false)=>{
    const b=el('button',active?'chosen':'',title);b.type='button';b.disabled=!!off;b.onclick=fn;return b;
  };
  function close(){
    if(!open)return;
    panel.close();open=G.chart=false;
    if(begin) $('chart').textContent=modes[opts.mode][0]+' · '+(opts.mode===3?'今日海域':maps[opts.map]?.[0]||'随机海域')+'  ›';
  }
  function show(first,i=0){
    if(!first&&(G.ask||G.paused||!['camp','play'].includes(G.mode)))return;
    begin=first;tab=i;moving=-1;G.chart=open=true;G.hold=0;G.tgt=G.place=-1;
    render();panel.showModal();
  }
  const add=(...a)=>body.append(...a);
  const text=s=>add(el('p','',s));
  const title=s=>add(el('h3','',s));
  const row=()=>{const q=el('div','portgrid');add(q);return q;};
  // 实物小图：0 到 14 是设施，15 起是伙伴
  const shot=i=>{const e=el('i','shot');e.style.backgroundPosition=i%6*20+'% '+floor(i/6)*100/3+'%';return e;};
  function card(row,name,desc,fn,off=false,active=false,pic=-1){
    const b=fn?button('',fn,off,active):el('div','infocard');
    b.append(el('strong','',name),el('small','',desc));if(pic>=0){b.classList.add('pic');b.prepend(shot(pic));}row.append(b);
  }
  function act(fn,price=0){
    if(!open||G.gold<price)return;
    G.gold-=price;v.spent+=price;fn();
    refresh();bar();hud(true);keep();ui.dirty=true;render(true);
  }
  function catalog(){
    title('守塔手册 · '+book.ach.length+' / '+medals.length+' 成就');
    text('三夜一战。第 3、6、9、12 夜后分别选路线、工业改造、专长和终极武装。聚光照亮海上求救船及首领机关。');
    let q=row();
    medals.forEach((s,i)=>card(q,(book.ach.includes(i)?'★ ':'☆ ')+s,['零伙伴通关','不买自动追光通关','剩 1 血通关','单局击杀 3000','只持火系改造通关','集齐三件传说','无尽存活 50 夜','救四船且无遗漏','击败隐藏首领','成功打断两次'][i]));
    title('结局');text(endings.map((s,i)=>book.end.includes(i)?s:'未发现').join(' · '));
    title('传说图鉴');q=row();legends.forEach(([n,d],i)=>card(q,(book.seen.includes(i)?'◆ ':'◇ ')+n,d));
    text('第一枚勋章解锁'+rewards[0]+'，第二枚解锁'+rewards[1]+'。每日挑战统一开放雇佣兵及全部海域，不带塔饰和备用电池。');
    title('伙伴组合');q=row();for(const [a,b,n,d] of links)card(q,n+' · '+classes[a]+'＋'+classes[b],d);
    title('岛上改造');q=row();RELICS.forEach(p=>card(q,p.tag+' · '+p.name,p.text(0)));
    title('最近航程');if(!book.scores.length)text('尚无战报');
    for(const s of book.scores)text(modes[s.mode][0]+' · '+maps[s.map][0]+' · 第 '+s.w+' 夜 · '+(s.win?'归航':'失守')+' · '+s.score+' 分 · 种子 '+s.seed+'\n'+s.build);
  }
  function setup(){
    if(tab===4)return catalog();
    const key=['mode','map','tower','rank'][tab], db=[modes,maps,towers,trials][tab];
    text('更改仅对新局生效。关闭本页后按「点燃火光」或「重新开一局」。');
    if(opts.mode===3&&tab)return text('每日挑战固定海域、塔型与标准难度。每天 UTC 零时更新。');
    if(tab===3)text('先完成困难，此后每通关一级解锁下一级。挑战规则与标题难度叠加。');
    const q=row();
    function option(i,n,d,off=false){card(q,n+(off?' · 未解锁':''),d,()=>{opts[key]=i;render(true);},off,opts[key]===i);}
    if(tab===1)option(-1,'随航抽取','由种子决定地图。');
    db.forEach(([n,d],i)=>{
      const reef=tab===1&&i===8&&book.ach.length<2;
      option(i,n,reef?'获得两枚勋章解锁。'+d:d,reef||(tab===3&&i>book.unlocked));
    });
    if(!tab&&opts.mode!==3){
      title('航程种子 · 留空随机');
      const field=el('input');field.placeholder='输入相同种子可重玩同一组遭遇';field.maxLength=30;field.value=opts.seed;
      field.oninput=()=>opts.seed=field.value.trim();add(field);
    }
  }
  function build(){
    title('十二工位 · 上北下南');
    text('选工位后建造。内圈 1–6，外圈 7–12。涨潮时外圈停机，残骸可重建。');
    const diagram=el('div','compass');add(diagram);
    diagram.append(el('b','','灯塔'));
    places.forEach(({x,z},i)=>{
      const b=v.slots[i],label=(i+1)+' '+(F.wet(i)?'水淹':b?b.hp?works[b.id][0]:'废墟':'空地');
      const btn=button(b?.hp?'':label,()=>{
        if(moving>=0&&i!==moving&&!b&&!F.wet(i))return act(()=>{v.slots[i]=v.slots[moving];v.slots[moving]=null;moving=-1;slot=i;});
        slot=i;render(true);
      },false,i===slot);
      if(b?.hp)btn.append(shot(b.id),label);
      btn.style.left=50+x*2.56+'%';btn.style.top=50+z*2.45+'%';diagram.append(btn);
    });
    if(moving>=0){add(button('取消移动',()=>{moving=-1;render(true);}));return text('点一个空地完成迁移。');}
    const b=v.slots[slot],wet=F.wet(slot);
    title('工位 '+(slot+1)+(wet?' · 潮水覆盖':''));
    if(b){
      const price=works[b.id][1],restore=cost(b);
      text(works[b.id][0]+' Lv.'+b.lv+' · 耐久 '+ceil(b.hp)+' / '+maxHp(b)+' · '+works[b.id][2]);
      add(button('维修 '+restore,()=>act(()=>b.hp=maxHp(b),restore),wet||b.hp>=maxHp(b)||G.gold<restore),
        button(b.lv>=3?'已满级':'升级 '+price,()=>act(()=>{b.lv++;b.hp=maxHp(b);},price),wet||!b.hp||b.lv>=3||G.gold<price),
        button('移动',()=>{moving=slot;render(true);},wet||!b.hp),
        button('拆除 +'+floor(price*.4*b.lv*b.hp/maxHp(b)),()=>act(()=>{G.gold+=floor(price*.4*b.lv*b.hp/maxHp(b));v.slots[slot]=null;}),wet));
      if(b.hp&&b.lv<3)text('升到 Lv.'+(b.lv+1)+'：'+upText(b)+'，并修满。');
    }else if(!wet){
      const q=row();
      works.forEach(([n,price,d],id)=>{
        const timber=id===10&&v.wood>0,fee=timber?0:price;
        card(q,n+' · '+(timber?'1 木':fee+' 金'),d,()=>act(()=>{
          if(timber)v.wood--;const b=v.slots[slot]={id,lv:1,hp:0};b.hp=maxHp(b);
        },fee),G.gold<fee,false,id);
      });
    }
  }
  // 升一级前后的数字，算法和 coast.js、campaign.js 里一致
  const upKind=id=>[0,1,3,4,5,9,11].includes(id)?n=>'伤害 '+n*100+'%':id===6?n=>'每秒回血 '+n*2.5+'%':id===7?n=>'每秒电力 '+n*4:id===12?n=>'每夜金钱 '+n*12:null;
  const after=(f,n)=>f(n)+' → '+f(n+1).replace(/^[^\d]*/,'');
  const upText=b=>[upKind(b.id)&&after(upKind(b.id),b.lv),'耐久 '+maxHp(b)+' → '+maxHp({...b,lv:b.lv+1})].filter(Boolean).join('，');
  const power=n=>Math.round(100+(n-1)*55)+'%';
  function roster(){
    title('远航伙伴 · '+count()+' / '+limit());
    text('原班四位在底栏招募。以下八位与他们共用名额，自主作战，在此升级。');
    const q=row();
    jobs.forEach(([n,d,price],id)=>{
      const p=v.team.find(t=>t.id===id),fee=!p?price:!p.hp?40:45*p.lv;
      if(!p&&id===7&&v.mode!==3&&!book.ach.length){
        card(q,n+' · 未解锁','获得首枚勋章解锁。'+d,()=>{},true,false,15+id);return;
      }
      const full=p&&p.hp&&p.lv>=5;
      const label=!p?'招募':!p.hp?'复活':full?'已满级':'升级';
      card(q,n+(p?' Lv.'+p.lv+' · '+ceil(p.hp)+' 血':'')+' · '+label+(full?'':' '+fee),p&&p.hp&&!full?(id===6?'治疗和伤害 ':id===0?'伤害和修理 ':'伤害 ')+power(p.lv)+' → '+power(p.lv+1)+'，血量上限 '+p.max+' → '+(p.max+60)+'，并回满。':d,()=>act(()=>{
        if(!p){v.everRecruited=true;v.team.push({id,lv:1,...home(v.team.length),hp:110,max:110});}
        else{if(p.hp){p.lv++;p.max+=60;}p.hp=p.max;}
      },fee),full||(!p&&count()>=limit())||fee>G.gold,!!p,15+id);
    });
    const present=i=>i<4?crew.lv[i]:v.team.some(p=>p.id===i-4);
    for(const [a,b,n,d] of links)text((present(a)&&present(b)?'◆ ':'◇ ')+classes[a]+'＋'+classes[b]+' · '+n+' · '+d);
    crew.lv.forEach((n,i)=>{
      if(n&&crew.down[i]>0)add(button('救回'+classes[i]+' · 40 金',()=>act(()=>{crew.down[i]=0;crew.spawn(i,4,1,.5);},40),G.gold<40));
    });
  }
  function supply(){
    title('补给箱 · 战时在指令页使用');
    const q=row();
    labels.forEach((n,i)=>card(q,n+' ×'+v.items[i]+' · 30 金',['修复 20% 塔身','冻结普通敌人 3 秒','轰击最近一群','在最近敌群引燃火油','解除护盾并麻痹','召回队友，解除驻守'][i],()=>act(()=>v.items[i]++,30),G.gold<30));
    title('幽灵商店');
    const pool=sample(stock(),2,randomFor(v.seed+'shop'+G.wave+'/'+(v.shuffle||0)));
    const b=row();
    for(const i of pool)card(b,legends[i][0]+' · 160 金',legends[i][1],()=>act(()=>prize(i),160),G.gold<160);
    add(button('换一批 · 15 金',()=>act(()=>v.shuffle=(v.shuffle||0)+1,15),G.gold<15));
    title('营地勤务');
    add(button(v.recruits>=crewCap?'工人已满':'安置工人 · '+crewCost(v)+' 金',()=>act(()=>v.recruits++,crewCost(v)),v.recruits>=crewCap||G.gold<crewCost(v)),button('探查海底 · 25 金',()=>act(()=>{v.clues++;v.sent=G.wave+1;v.isolate=Math.max(1,v.isolate||0);},25),!count()||v.sent===G.wave+1||G.gold<25));
    text('工人 '+v.recruits+' / '+crewCap+'，每人每夜带回 12 金。探查获得一份线索，下夜原班伙伴伤害降低 25%。三份线索引来隐藏首领。');
    if(v.map===1)add(button('抢修断桥 · 35 金',()=>act(()=>v.bridge=100,35),v.bridge>=100||G.gold<35));
    title('装备工坊');
    const next=RELICS.filter(t=>G.rel[t.id]&&G.rel[t.id]<t.max);
    if(!next.length)text('持有可叠加的改造后，可在这里再强化一级。');
    for(const t of next)add(button(t.name+' +1 · 95 金',()=>act(()=>gain(t.id),95),G.gold<95));
    if(book.ach.length>=2&&v.mode!==3)add(button('勋章装备 · 备用电池 25 金',()=>act(()=>v.energy=100,25),v.energy>=100||G.gold<25));
    title('已有传说');for(const i of v.legends)text(legends[i].join(' · '));
  }
  function orders(){
    const r=F.r;
    title(maps[v.map][0]+' · '+modes[v.mode][0]+' · '+trials[v.rank][0]);
    text(maps[v.map][1]+' '+trials[v.rank][1]+'\n种子 '+v.seed+(r.risk!=null?' · '+risks[r.risk]:''));
    if(v.tech.length)text('当前武装 · '+v.tech.map(i=>tech[i][0]).join(' / '));
    if(v.research)text('远征科技 · '+eras[v.research-1]);
    if(v.resist!=null)text('敌人获得抗性 · '+c.srcName(v.resist));
    text('海图线索 '+v.clues+' / 3 · 救援 '+v.rescued+' · 电量 '+floor(v.energy)+' / 100');
    if(v.map===1)text('桥梁耐久 '+ceil(v.bridge)+' / 100');
    if(G.age>=2||v.tower===7){
      title('配电 · 运行消耗 2 点/秒，每座发电机补充 4 点/秒');
      ['断开','主灯增宽','主炮加速','塔下电网'].forEach((s,i)=>add(button(s,()=>act(()=>v.power=i),false,v.power===i)));
    }
    add(button('木材换燃料 +35',()=>act(()=>{v.wood--;v.fuel=min(100,v.fuel+35);}),!v.wood||v.fuel>=100));
    if(G.mode==='camp'){
      add(button('购买情报 · 20 金',()=>act(()=>{
        v.intel=G.wave+1;
      },20),v.intel===G.wave+1||G.gold<20));
      if(v.intel===G.wave+1)text('侦查获得敌情 · '+c.intel());
      add(button('篝火陷阱 · 2 木',()=>act(()=>{v.wood-=2;v.trap=true;}),v.trap||v.wood<2));
      if(G.age>=3)add(button('无线电空投',()=>act(()=>{v.items[G.age===3?2:4]++;v.drop=G.wave;}),v.drop===G.wave));
      return;
    }
    title('灯塔指令 · 选择后继续战斗');
    function execute(fn){fn();close();}
    add(button(r.dark?'点亮主灯':'熄灯充能',()=>execute(()=>r.dark=!r.dark)),
      button('超载照明 · 40 电',()=>execute(()=>{v.energy-=40;G.flare=5;}),v.energy<40),
      button('末日炸弹',()=>execute(()=>{r.bomb=true;F.splash({x:0,z:0},40,10);for(const b of v.slots)if(b)b.hp=max(0,b.hp-maxHp(b)*.3);}),!F.has(11)||r.bomb));
    labels.forEach((name,i)=>add(button(name+' ×'+v.items[i],()=>execute(()=>{
      v.items[i]--;const z=F.nearest({x:0,z:0});
      if(i===0)F.heal(G.maxHp*.2);
      if(i===1||i===4)for(const p of horde.list)if(p.state==='walk'){
        if(i===1&&p.type!=='boss')p.frz=3;
        if(i===4){p.sh=p.es=0;p.stun=p.type==='boss'?.5:2;}
      }
      if(i===2)F.splash(z,7,4);
      if(i===3)crew.ignite(z.x,z.z,{fr:5,ft:8,dmg:2.6*hpScale(G.wave)});
      if(i===5){for(const [j,p] of crew.g.entries())if(p){crew.post[j]=null;p.x=3;p.z=j;}for(const p of v.team){p.x=3;p.z=2;}}
    }),!v.items[i]||([2,3].includes(i)&&!F.nearest({x:0,z:0})))));
    for(const p of v.team)text(jobs[p.id][0]+' · '+ceil(p.hp)+' / '+p.max+(p.off?' · 欠薪停火':''));
  }
  function render(stay=false){
    const y=stay?body.scrollTop:0;
    $('portTitle').textContent=begin?'航海图 · 新航程':status();
    const names=begin?['模式','海域','初始塔','进阶','图鉴与记录']:['建造','招募','补给','指令','图鉴'];
    tabs.replaceChildren(...names.map((s,i)=>button(s,()=>{tab=i;moving=-1;render();},!begin&&G.mode==='play'&&i<3,tab===i)));
    body.replaceChildren();if(begin)setup();else [build,roster,supply,orders,catalog][tab]();
    body.scrollTop=y;
  }
  $('chart').onclick=()=>show(true);$('portClose').onclick=close;
  panel.oncancel=e=>{e.preventDefault();close();};
  $('orders').onclick=()=>show(false,G.mode==='camp'?0:3);
  $('home').onclick=()=>location.reload();
  $('fold').onclick=()=>document.body.classList.toggle('expandCrew');
  const ui={show,close,dirty:true,reset(){v=G.v;slot=0;stamp='';ui.dirty=true;},update(){
    const day=G.mode==='camp',show=(day||G.mode==='play')&&!G.ask&&!G.paused;
    $('harborBar').hidden=!show;
    if(!show)return;
    $('fold').hidden=day;
    const r=F.r;
    const s=day?'建造 · 招募 · 补给':r.boat?'救援船 '+max(0,ceil(18-G.wt))+' 秒':r.final?'终潮 · 护盾停充':r.tide>.3&&v.slots.some((b,i)=>b?.hp&&F.wet(i))?'涨潮 · '+v.slots.filter((b,i)=>b?.hp&&F.wet(i)).length+' 处停机':r.dark?'主灯已关':v.rank===4?'燃料 '+ceil(v.fuel):'战术指令';
    if(s!==stamp){$('orders').textContent=s;stamp=s;}
  }};
  return ui;
}
