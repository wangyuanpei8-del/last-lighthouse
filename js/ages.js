// 五个时代：塔、武器、光的颜色、岛上摆什么、天气、首领。改数值都在这里
export const AGES = [
  { name: '原始时代', intro: '篝火点着了，部落的首领正从海里走来', tower: 'tower1', lens: 'lens1', mount: 'mount1', gun: 'wpn1', top: 10.1, beam: [1.05, .66, .3], lamp: [1.5, .74, .26], tint: [.8, 1.12, .95], grass: [1.0, 1.35, .75], fire: 1,
    pal: [0x47401f, 0x272816, 0x4a6030, 0x97804f, 0x37331f, 0x5c5a50], set: { big: 'ribs', house: 'tent', tree: 'tree1', stone: 'menhir', bar: 'stakes', fence: 'bones', keg: 'pot', box: 'logs', lamp: 'torch1', wall: 'block', wallS: 1.15, extra: 'totem' }, wx: { v: -.25, sway: 1.6, st: 1, s: .055, c: [.75, 1.5, .3], self: .9, n: 90, blink: 1 },
    weapon: { name: '长矛弩', kind: 'spear', dmg: 5.2, cd: .62, pierce: 0, muz: 1.5, spd: 42, snd: ['shot', .32, 1.5] }, boss: { name: '骨角巨人', hp: 190, skill: 'charge', cd: 9, held: 'club' } },
  { name: '中世纪', intro: '石墙砌起来了，黑骑士举着火把上岸', tower: 'tower2', lens: 'lens2', mount: 'mount1', gun: 'wpn2', top: 11.3, beam: [1.05, .74, .4], lamp: [1.45, .85, .36], tint: [1.12, 1, .84], grass: [1.75, 1.15, .5], fire: 1,
    pal: [0x54412a, 0x32251a, 0x6b5a2a, 0x857456, 0x3a332b, 0x66625a], set: { big: 'chapel', house: 'ruin', tree: 'tree2', stone: 'grave', bar: 'cart', fence: 'pal', keg: 'barrel', box: 'crate', lamp: 'torch2', wall: 'block', wallS: 1.15 }, wx: { v: 1.1, sway: 2.2, st: 1, s: .1, c: [1.1, .5, .14], self: .03, n: 130, blink: 0 },
    weapon: { name: '重弩', kind: 'spear', dmg: 12, cd: .72, pierce: 3, muz: 1.6, spd: 52, snd: ['shot', .36, 1.15] }, boss: { name: '黑甲骑士', hp: 800, skill: 'wave', cd: 7, held: 'sword' } },
  { name: '工业时代', intro: '灯塔有了机枪，溺亡船长的号角响了', tower: 'tower', lens: 'lens', mount: 'mount', gun: 'gun', top: 9.2, beam: [1, .82, .55], lamp: [1.2, .8, .42], tint: [1, 1, 1], grass: [1, 1, 1], fire: 0,
    pal: [0x4a3f30, 0x2c271f, 0x4b5530, 0x857456, 0x3a352b, 0x5c5a54], set: { big: 'wreck', house: 'hut', tree: 'tree', stone: 'grave', bar: 'hedgehog', fence: 'wire', keg: 'barrel', box: 'crate', lamp: 'lamp', wall: 'sandbag' }, wx: { v: 15, sway: .15, st: 11, s: .045, c: [.4, .5, .62], self: .07, n: 420, blink: 0 },
    weapon: { name: '双管机枪', kind: 'mg', dmg: 3.6, cd: .125, pierce: 0, muz: 1.4, spd: 75, snd: ['shot', .27, 1] }, boss: { name: '溺亡船长', hp: 5200, skill: 'fog', cd: 13 } },
  { name: '现代', intro: '雪落下来，军队的残部跟着屠夫冲锋', tower: 'tower4', lens: 'lens4', mount: 'mount', gun: 'wpn4', top: 8.6, beam: [.82, .94, 1.08], lamp: [.8, .92, 1.08], tint: [.86, 1, 1.24], grass: [1.1, 1.35, 1.7], fire: 0,
    pal: [0x566068, 0x343a40, 0x707b84, 0x83837e, 0x4a4e50, 0x64686a], set: { big: 'truck', house: 'bunker', tree: 'pine', stone: 'jersey', bar: 'hedgehog', fence: 'wire', keg: 'drum', box: 'ammo', lamp: 'flood', wall: 'sandbag' }, wx: { v: 1.5, sway: 1.1, st: 1, s: .075, c: [.8, .92, 1.1], self: .12, n: 420, blink: 0 },
    weapon: { name: '六管加特林', kind: 'gat', dmg: 5.2, cd: .062, pierce: 0, muz: 1.62, spd: 85, snd: ['shot', .2, 1.25] }, boss: { name: '重装屠夫', hp: 18000, skill: 'rocket', cd: 8, held: 'cleaver' } },
  { name: '高科技时代', intro: '灯塔飘起光环，机械主宰醒了', tower: 'tower5', lens: 'lens5', mount: 'mount5', gun: 'wpn5', top: 10.4, beam: [.45, .92, 1.15], lamp: [.33, .9, 1.2], tint: [.98, .88, 1.3], grass: [.4, 1.15, 1.5], fire: 0,
    pal: [0x34304a, 0x1a1828, 0x2c4a5c, 0x514c6c, 0x26243a, 0x4c4a62], set: { big: 'pod', house: 'dome', tree: 'crystal', stone: 'slab', bar: 'node', fence: 'lfence', keg: 'cell', box: 'cube', lamp: 'lamp5', wall: 'panel', wallS: 1 }, wx: { v: -.7, sway: .5, st: 1.6, s: .05, c: [.35, .95, 1.4], self: .8, n: 130, blink: 1 },
    weapon: { name: '等离子炮', kind: 'laser', dmg: 27, cd: .3, pierce: 9, muz: 1.62, spd: 0, snd: ['zap', .3, 1.7] }, boss: { name: '机械主宰', hp: 66000, skill: 'laser', cd: 8 } },
];
// 灯塔每个时代能花钱装两样东西，每一样都看得见
export const TOWER = [
  { id: 'auto', age: 0, cost: 40, name: '自动追光', text: '灯塔自己找丧尸照，不用再动鼠标' },
  { id: 'spikes', age: 0, cost: 60, name: '尖木栅', text: '塔脚围一圈尖木，扑上来的都会被扎伤' },
  { id: 'gun2', age: 1, cost: 90, name: '第二座武器', text: '塔身再装一座，单独瞄准' },
  { id: 'beam2', age: 1, cost: 110, name: '第二束光', text: '多一束光，两边分头照' },
  { id: 'armor', age: 2, cost: 140, name: '装甲板', text: '塔身加挂钢板，上限加 60，挨打少掉两成' },
  { id: 'ring', age: 2, cost: 170, name: '塔下灯圈', text: '塔周围立起八盏灯' },
  { id: 'radar', age: 3, cost: 290, name: '雷达', text: '塔上的武器能打到暗处的丧尸' },
  { id: 'missile', age: 3, cost: 390, name: '导弹巢', text: '每隔几秒齐射六枚追踪导弹' },
  { id: 'shield', age: 4, cost: 560, name: '能量护盾', text: '护盾先替塔挨打，一会儿不挨打就自己充满' },
  { id: 'orbital', age: 4, cost: 740, name: '轨道炮', text: '天上的光柱定时落下，专打最硬的敌人' },
];
export const NIGHTS = 15, ageOf = w => Math.min(4, Math.floor((w - 1) / 3)), isBoss = w => w % 3 === 0;
// 生命随夜晚变长；首领的生命写在各时代里
export const hpScale = w => 1.0 * (1 + (w - 1) * .4 + Math.max(0, w - 2) ** 2.2 * .66) * (1 + Math.max(0, w - 3) * .24) * (1 + Math.max(0, w - 12) * .08), spScale = w => Math.min(1.35, 1 + (w - 1) * .025), clawScale = w => 1 + (w - 1) * .3;
// 今晚是什么夜晚：二选一，越险赏得越多
export const MODS = {
  calm: { name: '平静的夜', text: '和平常一样', win: '没有额外的赏', n: 1 },
  blood: { name: '血月', text: '丧尸多三成', win: '今晚打倒丧尸，金钱多一半', n: 1.3, gold: 1.5, min: 2 },
  fog: { name: '浓雾', text: '光照不远，光柱变窄', win: '天亮得 50 金钱', n: .95, pay: 50, min: 2 },
  storm: { name: '雷暴', text: '闪电乱劈，谁挨上算谁的', win: '天亮得 25 金钱', n: 1.15, pay: 25, min: 2 },
  horde: { name: '兽潮', text: '来的全是跑得快的小个子', win: '改造多一个选项', n: 1.35, more: 1, min: 4 },
  giants: { name: '巨人夜', text: '数量减半，个头和血量翻倍', win: '天亮得 60 金钱', n: .5, pay: 60, min: 5 },
  siege: { name: '围城', text: '从四面八方一起来', win: '塔身修好一半', n: 1.1, heal: .5, min: 4 },
  gold: { name: '宝藏夜', text: '混进几只金丧尸，跑掉就没了', win: '打倒一只金丧尸得 25 金钱', n: 1.1, min: 2 },
  dark: { name: '无月之夜', text: '月亮没了，只剩灯光', win: '改造更容易出稀有的', n: 1.05, luck: 1, min: 4 },
  elite: { name: '精英来袭', text: '三只带光环的精英领头', win: '改造必出稀有', n: 1, luck: 3, min: 5 },
};
export function plan(w, mod = 'calm') { // [时刻, 方向, 种类, 附加]
  const R = (a, b) => a + Math.random() * (b - a), a = ageOf(w), k = MODS[mod].n, boss = isBoss(w), n = Math.round(Math.min(150, 11 + w * 9.2) * k * (boss ? .8 : 1)), len = Math.min(46, 17 + w * 2), sides = mod === 'siege' ? 9 : Math.min(6, 1 + Math.floor(w / 2)), a0 = R(0, 6.28), p = [];
  for (let i = 0; i < n; i++) { const r = Math.random(); let t = 'walk'; if (mod === 'horde') t = 'run'; else if (a > 1 && r < .06 + a * .012) t = 'fat'; else if (a > 2 && r < .2) t = 'spit'; else if (w > 1 && r > .72 - Math.min(.14, w * .012)) t = 'run'; p.push([1 + i / n * len + R(0, .7), a0 + (i % sides) / sides * 6.283 + R(-.42, .42), t, mod === 'giants' ? 'giant' : '']); }
  if (mod === 'gold') for (let i = 0; i < 5; i++) p.push([3 + i * len / 6, R(0, 6.28), 'run', 'gold']); if (mod === 'elite') for (let i = 0; i < 3; i++) p.push([4 + i * len / 4, a0 + i * 2.1, 'walk', 'elite']);
  if (w > 6 && mod !== 'elite') for (let i = 0; i < Math.floor((w - 4) / 4); i++) p.push([len * R(.3, .8), R(0, 6.28), 'walk', 'elite']);
  if (boss) p.push([len * .35, a0, 'boss', '']); return p.sort((x, y) => x[0] - y[0]);
}
