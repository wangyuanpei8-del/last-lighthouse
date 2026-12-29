// 肉鸽部分：开局祝福、塔的改造、随机事件、永久的余烬。att 是装上后塔上多出来的模型
export const TAGS = { 火: ['#ff7a34', '着火的丧尸死时会炸开'], 冰: ['#7ad8ff', '冻慢的丧尸多挨三成伤'], 电: ['#8aa4ff', '武器每一发都可能跳电'], 毒: ['#9ae04a', '毒伤翻倍'], 械: ['#c8ccd0', '武器射速再快两成'], 伴: ['#e0a060', '伙伴伤害和血量多两成半'], 金: ['#ffd05a', '每晚多得 30 金钱，头一次换一批不要钱'], 塔: ['#d88a70', '塔身上限加 80'], 灵: ['#c88aff', '灵类的本事快三分之一'] };
export const RARE = ['普通', '稀有', '传说'];
const p = (a, b) => n => n ? b : a;
export const RELICS = [
  { id: 'fire', tag: '火', r: 0, max: 3, name: '四角火盆', att: 'a_fire', text: p('塔檐挂上四只火盆，走近塔的丧尸会着火', '火盆烧得更远更疼') },
  { id: 'napalm', tag: '火', r: 0, max: 3, name: '燃烧弹头', text: () => '武器有两成机会把丧尸点着' },
  { id: 'boom', tag: '火', r: 1, max: 2, name: '爆裂弹', text: () => '武器打倒的丧尸有三成机会爆炸' },
  { id: 'ice', tag: '冰', r: 0, max: 2, name: '霜晶簇', att: 'a_ice', text: p('塔身结满冰晶，走近塔的丧尸变慢', '寒气铺得更远') },
  { id: 'freeze', tag: '冰', r: 1, max: 2, name: '寒冰弹', text: () => '武器有一成机会把丧尸冻住一秒半' },
  { id: 'tesla', tag: '电', r: 0, max: 3, name: '塔尖电圈', att: 'tesla', text: p('塔尖放电，在丧尸之间连着跳', '电弧更疼，多跳两只') },
  { id: 'static', tag: '电', r: 0, max: 2, name: '带电外壳', text: () => '谁抓塔，谁挨电' },
  { id: 'poison', tag: '毒', r: 0, max: 3, name: '毒液罐', att: 'a_poison', text: p('塔身挂两只毒罐，武器打中就中毒', '毒性更猛') },
  { id: 'plague', tag: '毒', r: 1, max: 1, name: '疫病', text: () => '中毒的丧尸死时，把毒传给旁边的' },
  { id: 'saw', tag: '械', r: 0, max: 3, name: '旋转锯刃', att: 'saws', text: p('塔脚装四片锯刃，靠近的会被切开', '锯刃转得更快，切得更狠') },
  { id: 'mortar', tag: '械', r: 0, max: 3, name: '露台迫击炮', att: 'mortar', text: p('露台上架一门迫击炮，专炸扎堆的', '装填更快，炸得更疼') },
  { id: 'rate', tag: '械', r: 0, max: 4, name: '黄铜齿轮', att: 'a_gear', text: () => '塔上的武器射速快一成八' },
  { id: 'dmg', tag: '械', r: 0, max: 4, name: '重弹头', text: () => '塔上的武器伤害多两成二' },
  { id: 'nest', tag: '械', r: 0, max: 2, name: '鹰巢弩', att: 'a_nest', text: p('塔后加一座自动小弩，看得见暗处', '小弩射得更快') },
  { id: 'scythe', tag: '灵', r: 1, max: 1, name: '死神双镰', att: 'a_scythe', text: () => '血量不到一成五的丧尸，挨一下就倒，首领除外' },
  { id: 'skull', tag: '械', r: 0, max: 1, name: '战利颅骨', att: 'a_skull', text: () => '每打倒 30 只丧尸，武器伤害多 4%，最多多六成' },
  { id: 'flags', tag: '伴', r: 0, max: 3, name: '战旗', att: 'a_flags', text: () => '四个伙伴的伤害多两成' },
  { id: 'pact', tag: '伴', r: 0, max: 3, name: '野性契约', text: () => '伙伴血量多三成五，倒下后回来更快' },
  { id: 'blood', tag: '伴', r: 1, max: 1, name: '血盟', text: () => '伙伴打出伤害时给自己回血' },
  { id: 'rune', tag: '伴', r: 1, max: 2, name: '符文石阵', att: 'a_rune', text: () => '伙伴的本事准备得快四分之一' },
  { id: 'gold', tag: '金', r: 0, max: 3, name: '黄金饰带', att: 'a_gold', text: () => '打倒丧尸的金钱多两成' },
  { id: 'bounty', tag: '金', r: 1, max: 1, name: '通缉令', text: () => '猎人的赏金翻倍，精英和首领也值钱一倍' },
  { id: 'bank', tag: '金', r: 0, max: 2, name: '存钱罐', text: () => '每晚结束，手里的金钱多出一成半，最多 60' },
  { id: 'stone', tag: '塔', r: 0, max: 4, name: '加固塔身', text: () => '塔身上限加 35，并补满这 35' },
  { id: 'mend', tag: '塔', r: 0, max: 3, name: '自修泥浆', text: () => '塔身每秒自己修好一点' },
  { id: 'lens', tag: '塔', r: 0, max: 3, name: '大透镜', text: () => '光柱更宽，一次照住更多丧尸' },
  { id: 'wings', tag: '塔', r: 2, max: 1, name: '守护之翼', att: 'a_wings', text: () => '每晚一次，塔快倒时震飞四周，并修好四成' },
  { id: 'orb', tag: '灵', r: 0, max: 3, name: '环绕魂珠', att: 'a_orb', text: p('一颗魂珠绕着塔飞，自己找丧尸打', '再多一颗魂珠') },
  { id: 'mirror', tag: '灵', r: 1, max: 2, name: '审判之镜', att: 'a_mirror', text: () => '光柱照到的丧尸一直受伤' },
  { id: 'bell', tag: '灵', r: 1, max: 1, name: '警钟', att: 'a_bell', text: () => '每隔一阵敲响，近处的丧尸全定住' },
  { id: 'hour', tag: '灵', r: 2, max: 1, name: '时之沙漏', att: 'a_hour', text: () => '每隔一阵，全岛丧尸慢下来四秒' },
];
export const relic = id => RELICS.find(r => r.id === id), tagOf = (h, t) => RELICS.reduce((a, r) => a + (r.tag === t ? h[r.id] || 0 : 0), 0);
export function offer(have, n = 3, luck = 0) { const pool = RELICS.filter(r => (have[r.id] || 0) < r.max), out = []; const w = r => (r.r === 0 ? (luck > 2 ? 0 : 1) : r.r === 1 ? .34 * (1 + luck * 1.6) : .12 * (1 + luck * 1.6)) * (1 + .22 * Math.min(3, tagOf(have, r.tag))); while (out.length < n && pool.length) { let s = pool.reduce((a, r) => a + w(r), 0); if (!s) { luck = 0; continue; } s *= Math.random(); let i = 0; while (i < pool.length - 1 && (s -= w(pool[i])) > 0) i++; out.push(pool.splice(i, 1)[0]); } return out; }
// 开局祝福
export const BLESS = [
  { id: 'dog', name: '忠犬', kind: '伙伴', text: '布鲁诺一开始就跟着你' }, { id: 'hunter', name: '老猎人', kind: '伙伴', text: '韦德一开始就守在塔下' }, { id: 'falcon', name: '猎鹰', kind: '伙伴', text: '斯凯一开始就在天上盘旋' }, { id: 'witch', name: '林中女巫', kind: '伙伴', text: '莫雯娜一开始就站在你这边' },
  { id: 'rich', name: '沉甸甸的钱袋', kind: '金', text: '多带 70 金钱上岛' }, { id: 'wall', name: '厚墙', kind: '塔', text: '塔身上限加 60' }, { id: 'steel', name: '磨利的箭头', kind: '械', text: '这一局武器伤害多三成' }, { id: 'curio', name: '古怪的箱子', kind: '改造', text: '随机得到一样稀有改造' }, { id: 'greed', name: '赌命', kind: '险', text: '塔身上限只有 60，金钱一直多三成' }, { id: 'ember', name: '火种', kind: '火', text: '开局就有四角火盆和燃烧弹头' },
];
// 天亮后可能遇到的事
export const EVENTS = [
  { id: 'trader', name: '流浪商人', text: '小船靠岸，船上挂满零碎。', a: ['买一只旧箱子', '花 45 金钱，得一样随机改造', 45], b: ['买止血绷带', '花 20 金钱，塔身修好 40', 20] },
  { id: 'well', name: '古井', text: '井底有东西在发光。', a: ['伸手去捞', '一半机会得稀有改造，一半机会塔身掉 25'], b: ['扔一枚硬币许愿', '花 10 金钱，下一次改造更容易出稀有', 10] },
  { id: 'altar', name: '血祭坛', text: '石头上刻着：给一点，得一点。', a: ['献上塔身', '塔身上限减 25，得一样稀有改造'], b: ['推倒祭坛', '捡到 30 金钱'] },
  { id: 'smith', name: '流亡铁匠', text: '他想用手艺换一顿热饭。', a: ['让他磨武器', '花 40 金钱，武器伤害永久多一成五', 40], b: ['让他补墙', '塔身修好 50'] },
  { id: 'dice', name: '赌徒', text: '他把骰子倒扣在桶上。', a: ['押上一半身家', '一半机会翻倍，一半机会输光这一半'], b: ['请他喝一杯', '他留下 20 金钱走了'] },
  { id: 'chest', name: '沉船宝箱', text: '潮水退了，泥里露出一角铁皮。', a: ['撬开它', '得 60 金钱，但今晚多来一只精英'], b: ['埋回去', '夜里安静些，塔身修好 25'] },
  { id: 'keeper', name: '老灯匠', text: '他年轻时守过这座塔。', a: ['请教光的学问', '这一局光柱更宽'], b: ['请他照看伙伴', '伙伴血量这一局多两成'] },
  { id: 'child', name: '走失的孩子', text: '她怀里抱着一只发光的瓶子。', a: ['护送她上船', '她送你一颗环绕魂珠'], b: ['给她钱和干粮', '花 15 金钱，得 1 点余烬', 15] },
];
// 余烬：每局结束留下来的，永久有效
export const EMBER = [{ id: 'gold', name: '压箱钱', text: n => `开局金钱多 ${n * 15}`, max: 5 }, { id: 'hp', name: '老墙根', text: n => `塔身上限多 ${n * 8}`, max: 5 }, { id: 'dmg', name: '旧手艺', text: n => `武器伤害多 ${n * 4}%`, max: 5 }, { id: 'ally', name: '老交情', text: n => `伙伴伤害多 ${n * 4}%`, max: 5 }, { id: 'roll', name: '好眼光', text: n => `每局可免费换 ${n} 次改造`, max: 3 }];
export const emberCost = n => 4 + n * 5;
const KEY = 'last-lighthouse-1'; export const save = (() => { let d = {}; try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {} return { ember: d.ember || 0, up: d.up || {}, best: d.best || 0, wins: d.wins || 0, clears: d.clears || {} }; })(); export const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
