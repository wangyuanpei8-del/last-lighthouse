// 每波后三选一。max 是能选几次，need 是前置，text 按已有级数给出说明
export const UPS = [
  { id: 'auto', kind: '灯', name: '自动追光', max: 1, first: 1, text: () => '灯塔自己找最近的丧尸照。你动鼠标时听你的，停手就自动。' },
  { id: 'lamp', kind: '灯', name: '加一盏灯', max: 2, need: 'auto', text: n => n ? '再多一束自动光柱，三束各照各的。' : '多一束自动光柱，和主灯分头照。' },
  { id: 'wide', kind: '灯', name: '大透镜', max: 3, text: () => '所有光柱变宽，一次能照住更多丧尸。' },
  { id: 'flood', kind: '灯', name: '岛灯', max: 3, text: n => ['塔周围立起一圈路灯，圈里一直算照亮。', '再往外立一圈路灯，照亮半座岛。', '路灯铺到岸边，整座岛几乎都亮。'][n] },
  { id: 'rate', kind: '枪', name: '加快射速', max: 3, text: () => '塔上所有机枪打得更快。' },
  { id: 'dmg', kind: '枪', name: '穿甲弹', max: 3, text: () => '机枪子弹更疼，对胖丧尸和首领最管用。' },
  { id: 'gun2', kind: '枪', name: '第二座机枪', max: 1, text: () => '塔身下层再装一座双联机枪，单独瞄准。' },
  { id: 'mortar', kind: '炮', name: '迫击炮', max: 3, text: n => n ? '迫击炮装填更快，炸得更疼。' : '露台上架一门迫击炮，专炸扎堆的丧尸。' },
  { id: 'tesla', kind: '电', name: '塔尖电圈', max: 3, text: n => n ? '电弧更疼，多跳两只。' : '塔尖放电，在被照亮的丧尸之间连着跳。' },
  { id: 'saw', kind: '近身', name: '旋转锯刃', max: 2, text: n => n ? '锯刃转得更快，切得更狠。' : '塔脚装四片锯刃，靠近的丧尸会被切开。' },
  { id: 'camp', kind: '招募', name: '扩建营房', max: 3, text: () => '士兵上限加 6，并白送两名步枪手。' },
  { id: 'loot', kind: '招募', name: '搜刮队', max: 3, text: () => '打倒丧尸得到的补给多三成。' },
  { id: 'ammo', kind: '招募', name: '精良弹药', max: 3, text: () => '所有士兵的伤害提高三成。' },
  { id: 'wall', kind: '塔', name: '加固塔身', max: 4, text: () => '塔身上限加 40，并立刻补满这 40。' },
  { id: 'heal', kind: '塔', name: '抢修', max: 99, fill: 1, text: () => '立刻修回 60 点塔身。' },
];
export function offer(lv, wave, hpK) {
  const can = UPS.filter(u => (lv[u.id] || 0) < u.max && (!u.need || lv[u.need]) && (!u.fill || hpK < .75)), out = [];
  if (!lv.auto) out.push(UPS[0]); // 没拿自动追光之前，每次都有它
  const pool = can.filter(u => !out.includes(u)); while (out.length < 3 && pool.length) { const i = Math.random() * pool.length | 0, u = pool.splice(i, 1)[0]; if (out.length === 2 && pool.length && out.every(o => o.kind === u.kind)) continue; out.push(u); }
  if (out.length < 3) out.push(UPS.at(-1)); return out;
}
// 第 w 波（从 1 数）来多少、什么敌人。返回 [时刻, 方向, 种类]
export const LAST = 12;
export function wavePlan(w) {
  const R = (a, b) => a + Math.random() * (b - a), n = Math.min(110, 11 + w * 7), len = Math.min(34, 13 + w * 1.9), sides = Math.min(6, 1 + Math.floor(w / 1.6)), a0 = R(0, 6.28), p = [];
  for (let i = 0; i < n; i++) { const r = Math.random(), type = w >= 3 && r < Math.min(.12, .02 + w * .012) ? 'fat' : w >= 2 && r < Math.min(.5, .16 + w * .035) ? 'run' : 'walk'; p.push([1 + i / n * len + R(0, .7), a0 + (i % sides) / sides * 6.283 + R(-.45, .45), type]); }
  if (w % 6 === 0) for (let i = 0; i < w / 6; i++) p.push([len * .45 + i * 3, a0 + i * 2.6, 'boss']);
  return p.sort((x, y) => x[0] - y[0]);
}
export const hpScale = w => 1 + (w - 1) * .17 + Math.max(0, w - 4) ** 1.35 * .15, spScale = w => Math.min(1.45, 1 + (w - 1) * .028);
