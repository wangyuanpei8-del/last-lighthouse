// 新事件与旧岛的八个事件共存。以营地为边界保存后续影响。
export function stories(c,F) {
  const {G,crew,setMax,banner}=c,v=G.v;
  const cash=n=>()=>{G.gold+=n;}, kit=i=>()=>v.items[i]++, flag=k=>()=>v[k]=true;
  const hint=()=>v.clues++, wood=()=>v.wood+=3;
  const pick=(name,text,go,off=false)=>({name,text,go,off});
  const take=(n,f)=>()=>{G.gold-=n;f();};
  const buy=(name,text,n,f)=>pick(name,text+' · '+n+' 金',take(n,f),G.gold<n);
  const no=pick('拆取物资','获得 25 金',cash(25));
  const map=pick('记录坐标','海图线索 +1，集齐三份可探索深海。',hint);
  const supplies=pick('救生箱','获得应急维修包',kit(0));
  const cell=pick('拆电池','电力充满',()=>v.energy=100);
  const hull=pick('加固','塔身上限 +10',()=>setMax(10));
  const fire=pick('拾取木材','获得 3 木材，可造栅栏或换燃料。',wood);
  const scout=pick('潜入','下一夜有精英增援，获得 85 金。',()=>{G.gold+=85;G.extra++;});
  const first=v.team[0];
  const trade=pick('献祭契约','送走第一位新招募的远航伙伴，抽一件传说。',()=>{v.team.shift();F.gift();},!first);
  return [
    ['岸边的红灯','海上有人发出短促的求救信号。',pick('回应','下一夜引导一艘救援船。',flag('rescue')),no],
    ['病舱','一名队员开始发烧。',buy('血清','清除感染',30,()=>v.infected=false),pick('隔离','两夜伙伴输出降低 25%，随后康复。',()=>{v.isolate=2;v.infected=false;}),pick('共生','伙伴伤害 +35%，每十秒可能误伤塔身。',flag('infected'))],
    ['明日的电报','尚未发明的武器蓝图正在传来。',pick('接收','获得未来激光，下一夜出现未来敌人。',()=>{v.future=v.invader=true;}),map],
    ['深海祭坛','石碑接受生命作为交换。',pick('献血','损失 20 点生命上限，抽取一件传说。',()=>{setMax(-20);F.gift();},G.maxHp<=21),trade,map],
    ['废弃地下室','一扇锈门通往海底。',pick('开门','下一夜迎战隐藏首领，胜利改变结局。',flag('hidden')),fire],
    ['幽灵商船','货物上还沾着海盐。',buy('神秘货箱','抽取一件传说',85,F.gift),trade,no],
    ['破碎的航标','灯罩还能用。',cell,map],
    ['沉船的保险柜','撬锁声可能引来尸群。',scout,no],
    ['漂浮的木筏','木板之间夹着一个信封。',fire,map],
    ['搁浅油轮','浓烟下有完好的油桶。',pick('抽油','燃料补至 100',()=>v.fuel=100),pick('灌装','获得燃烧弹',kit(3))],
    ['雾中的修船匠','他想留在岛上。',buy('招为工匠','此后每天修复所有在用设施 15 点',55,flag('smith')),hull],
    ['潮汐电站','最后一块电芯可以拆走。',cell,buy('重启','每个白天获得 35 电力',35,flag('grid'))],
    ['冰窖','货舱仍在零度以下。',pick('取出冷媒','获得冰冻弹',kit(1)),supplies],
    ['伤兵营','一个信号兵递来呼号。',buy('请求支援','获得一次空袭',20,kit(2)),map],
    ['深井异响','井底传来敲击声。',scout,fire],
    ['铜钟','钟口刻着先人的名字。',map,hull],
    ['旧日粮仓','粮食足够撑过一季。',buy('收容幸存者','多一位工人，每夜 +12 金，最多三位',38,()=>v.recruits=Math.min(3,v.recruits+1)),no],
    ['塔顶鸽巢','腿环上有一串编号。',map,pick('带路','呼叫海上救援',flag('rescue'))],
    ['雷击残骸','线圈还在嗡鸣。',cell,pick('拆弹','获得电磁脉冲',kit(4))],
    ['缺页的日志','下一页在海关仓库。',pick('追查','下一次事件前往海关。',flag('customs')),no],
    ['海关密令','仓库里存着一批违禁品。',pick('走私','获得两次空袭，多一名精英',()=>{v.items[2]+=2;G.extra++;}),map],
    ['钟表匠','用一夜换取一只怀表。',buy('修复怀表','获得一次全体紧急召回',15,kit(5)),supplies],
    ['修道院','潮雾里只剩半面墙。',pick('祈祷','清除感染并恢复四分之一塔血',()=>{v.infected=false;F.heal(G.maxHp*.25);}),map],
    ['信标阵列','光束在海面交错。',pick('接通','下夜开场全岛照明八秒',flag('flame')),cell]
  ];
}
