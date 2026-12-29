// 每一局只选一条路线和该路线的一个专长。存档仅记录 id。
export const paths = [
  { id: 'prism', name: '棱镜灯塔', kind: '手动聚光', color: '#ffcf72', emblem: 'flare',
    text: '主炮优先打聚光目标，照出弱点只需六成时间。', foot: '未聚光的目标受到的主炮伤害少 15%',
    specs: [
      { id: 'split', name: '折射', text: '照出弱点时放出连锁闪电，最多击中四个敌人。每秒一次。' },
      { id: 'burn', name: '灼点', text: '持续聚光照住已暴露的弱点，目标受到的所有伤害再加 40%。' }
    ] },
  { id: 'storm', name: '风暴线圈', kind: '主动技能', color: '#82dcff', emblem: 'bolt',
    text: '每次有伙伴放绝招，塔顶向最近的敌人放电，最多连锁五个目标。', foot: '主炮伤害少 15%',
    specs: [
      { id: 'echo', name: '回雷', text: '首次放电半秒后，再对最近的敌人放电一次。' },
      { id: 'surge', name: '充能', text: '所有伙伴绝招的冷却时间缩短 25%。' }
    ] },
  { id: 'guild', name: '守夜同盟', kind: '伙伴协作', color: '#94e5a0', emblem: 'drum',
    text: '全体伙伴的伤害提高 25%。', foot: '主炮伤害少 20%',
    specs: [
      { id: 'aid', name: '战地救护', text: '有人放绝招时，在场伙伴各恢复 25% 生命。倒下的伙伴归队时间减半。' },
      { id: 'hunt', name: '围猎', text: '聚光时，全体伙伴的攻击速度提高 35%。' }
    ] }
];

export function sample(items, count, random = Math.random) {
  const pool = items.slice();
  for (let i = 0; i < count && i < pool.length; i++) {
    const j = i + Math.floor(random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export function overload(phase) {
  const node = x => ({ x, z: 0, charge: 0 });
  return phase === 1
    ? { nodes: [node(-9), {...node(0), z: -11}, node(9)], need: .75, time: 10, hit: .45 }
    : { nodes: [node(9)], need: 1.6, time: 9, hit: .75 };
}

// 进度保留，手指短暂离开目标或移动到另一个光环时不会清零。
export function charge(o, dt, focus, x, z) {
  o.time = Math.max(0, o.time - dt);
  if (o.nodes.length === 1) {
    const angle = (9 - o.time) * .42;
    o.nodes[0].x = 9 * Math.cos(angle);
    o.nodes[0].z = -7 * Math.sin(angle);
  }
  for (const p of o.nodes) {
    if (focus && Math.hypot(p.x - x, p.z - z) <= 3)
      p.charge = Math.min(1, p.charge + dt / o.need);
  }
  return o.nodes.every(p => p.charge >= 1) ? 'success' : o.time <= 0 ? 'timeout' : null;
}
