// 主动技能：每个伙伴一个，自己按或让他自动放。aim 为 1 的要指一个地方
const svg = d => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// cls：0 猎人 1 猎犬 2 猎鹰 3 女巫。每个伙伴请来时从自己的三个绝招里选一个，之后可以练强
export const ICON = { flare: svg('<circle cx="16" cy="16" r="5" fill="currentColor"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.9 2.9M22.3 22.3l2.9 2.9M25.2 6.8l-2.9 2.9M9.7 22.3l-2.9 2.9"/>'), bolt: svg('<path d="M18 3 7 18h7l-2 11L25 13h-8z" fill="currentColor"/>'), drum: svg('<ellipse cx="16" cy="12" rx="11" ry="4.5"/><path d="M5 12v9c0 2.5 5 4.5 11 4.500S27 23.5 27 21v-9M10 15.500l-1.5 8M16 16.500v9M22 15.500l1.5 8M4 3l7 7M28 3l-7 7"/>') };
export const SKILLS = [
  { id: 'deadeye', cls: 0, name: '处决一枪', text: '瞄准最硬的那只重重一击，盾和甲都挡不住。打倒它，赏金翻三倍', cd: 22, c: '#ffb45a', icon: svg('<circle cx="16" cy="16" r="9"/><path d="M16 3v8M16 21v8M3 16h8M21 16h8"/><circle cx="16" cy="16" r="1.8" fill="currentColor"/>') },
  { id: 'volley', cls: 0, name: '弹雨', text: '指一片地方，连落十四发', cd: 27, aim: 1, r: 4.4, c: '#ff8a4a', icon: svg('<path d="M8 4v11M16 7v13M24 4v11M12 17v7M20 17v7"/><path d="m5.500 13 2.500 4 2.500-4zM13.500 18l2.500 4 2.500-4zM21.500 13l2.500 4 2.500-4z" fill="currentColor"/>') },
  { id: 'oil', cls: 0, name: '火油罐', text: '往一片地方扔火油，烧上八秒', cd: 29, aim: 1, r: 4.2, c: '#ffa03a', icon: svg('<path d="M16 3c1 5 7.5 8 7.5 15.500a7.5 7.5 0 0 1-15 0c0-3 1.5-5 3-6.5.3 2 1 3 2.2 3.500C13 11 14 6.5 16 3z"/><path d="M16 19c1.5 2 2.5 3 2.5 4.500a2.5 2.5 0 0 1-5 0c0-1.5 1-2.5 2.5-4.500z" fill="currentColor"/>') },
  { id: 'rampage', cls: 1, name: '连环扑咬', text: '一口气扑倒七只，扑的时候谁也伤不着它', cd: 25, c: '#ff6a4a', icon: svg('<path d="M4 7c4 5 20 5 24 0M4 25c4-5 20-5 24 0"/><path d="m8 10 2.500 6 2.500-5zM19 11l2.500 5 2.500-6zM13.500 11.500 16 17l2.500-5.500zM9 22l2.500-5 2.500 4zM18 21l2.500-4 2.500 5z" fill="currentColor"/>') },
  { id: 'howl', cls: 1, name: '狼王怒吼', text: '吓退身边的丧尸，全队和灯塔八秒里出手快一半', cd: 42, c: '#ff7a5a', icon: svg('<path d="M4 20 12 5l5 5 7 1 4 4-6 3-5 .5L15 27H6z"/><path d="M22 23c2-1 3.500-1 5 0M20 27c3-1.500 5-1.500 8 0"/><circle cx="17" cy="13.500" r="1.200" fill="currentColor"/>') },
  { id: 'bulwark', cls: 1, name: '死守', text: '七秒里把丧尸都引到自己身上，几乎咬不动它', cd: 32, c: '#e8a05a', icon: svg('<path d="M16 3 5 7v8c0 7 4.500 11.500 11 14 6.500-2.500 11-7 11-14V7z"/><path d="M12 13a1.800 2.200 0 1 0 .01 0M20 13a1.800 2.200 0 1 0 .01 0M16 17c-3 0-4.500 2.500-4 4 .5 1.300 2.500.6 4 .6s3.500.7 4-.6c.5-1.500-1-4-4-4z" fill="currentColor"/>') },
  { id: 'bombrun', cls: 2, name: '轰炸航线', text: '指一个地方，沿路丢下七颗炸弹', cd: 30, aim: 1, r: 4.8, c: '#6ac0ff', icon: svg('<path d="M3 9c5-5 8-3 13 1 5-4 8-6 13-1-5-1-8 0-13 5-5-5-8-6-13-5z" fill="currentColor"/><path d="M8 20v3M16 20v6M24 20v3"/><circle cx="8" cy="26" r="1.800"/><circle cx="16" cy="28.500" r="1.200"/><circle cx="24" cy="26" r="1.800"/>') },
  { id: 'gale', cls: 2, name: '掀海狂风', text: '翅膀一扇，把岛上的丧尸全吹回海边', cd: 50, c: '#7fd8e8', icon: svg('<path d="M3 11h15c5 0 5-7 .5-7-2.500 0-3.500 1.700-3.500 3M3 16.500h22c5 0 5 7 .5 7-2.500 0-3.500-1.700-3.500-3M3 22h11c4.500 0 4.500 6.500.500 6.500-2 0-3-1.300-3-2.600"/>') },
  { id: 'flare', cls: 2, name: '照明弹', text: '全岛照亮几秒，丧尸晃得站不稳', cd: 28, c: '#ffd76a', icon: svg('<circle cx="16" cy="16" r="5" fill="currentColor"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.9 2.9M22.3 22.3l2.9 2.9M25.2 6.8l-2.9 2.9M9.7 22.3l-2.9 2.9"/>') },
  { id: 'frost', cls: 3, name: '冰封', text: '指一片地方，把丧尸全冻住', cd: 30, aim: 1, r: 5.4, c: '#7fe0ff', icon: svg('<path d="M16 3v26M4.7 9.500l22.6 13M27.3 9.5 4.7 22.500M12.5 5 16 8.5 19.5 5M12.5 27l3.5-3.5 3.5 3.500M5 14.500l4.5-1L8.3 9M27 17.500l-4.5 1 1.2 4.500M27 14.500l-4.5-1L23.7 9M5 17.500l4.5 1L8.3 23"/>') },
  { id: 'moon', cls: 3, name: '月光祝福', text: '塔身修好两成，伙伴回一大口血，还能扶起一个倒下的', cd: 52, c: '#a8e8a0', icon: svg('<path d="M21 4a12 12 0 1 0 7 17A10 10 0 0 1 21 4z"/><path d="M23 9v6M20 12h6" /><path d="M13 13v8M9 17h8"/>') },
  { id: 'stop', cls: 3, name: '时间停住', text: '所有丧尸定住几秒，首领只定一半', cd: 66, c: '#c79bff', icon: svg('<path d="M9 3h14M9 29h14M11 3c0 7 5 8 5 13s-5 6-5 13M21 3c0 7-5 8-5 13s5 6 5 13"/><path d="M13 26.500c1-2.5 2-3 3-3s2 .5 3 3z" fill="currentColor"/>') },
];
export const skill = id => SKILLS.find(s => s.id === id), skillCd = s => skill(s.id).cd * .8 ** (s.n - 1), skillK = s => 1 + (s.n - 1) * .4;
// 每个伙伴的绝招自己放还是等人按，换一局也记得
const AK = 'last-lighthouse-auto'; export const autoOn = (() => { try { const d = JSON.parse(localStorage.getItem(AK)); if (Array.isArray(d) && d.length === 4) return d; } catch {} return [1, 1, 1, 1]; })();
export const setAuto = (i, v) => { autoOn[i] = v ? 1 : 0; try { localStorage.setItem(AK, JSON.stringify(autoOn)); } catch {} };
/* 局内存档：每个白天记一次，刷新或关掉网页都能接着守 */
const KEY = 'last-lighthouse-run-1';
export const runSave = {
  get() { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.v === 1 && d.wave >= 0 ? d : null; } catch { return null; } },
  put(d) { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, ...d })); } catch {} },
  clear() { try { localStorage.removeItem(KEY); } catch {} } };
