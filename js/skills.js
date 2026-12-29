// 主动技能：每局选三个，战斗里自己按。aim 为 1 的要指一个地方
const svg = d => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const SKILLS = [
  { id: 'flare', name: '强光爆发', text: '全岛照亮几秒，丧尸晃得站不稳', cd: 26, c: '#ffd76a', icon: svg('<circle cx="16" cy="16" r="5" fill="currentColor"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.9 2.9M22.3 22.3l2.9 2.9M25.2 6.8l-2.9 2.9M9.7 22.3l-2.9 2.9"/>') },
  { id: 'fix', name: '紧急抢修', text: '修好两成五的塔身，伙伴也回一大口血', cd: 55, c: '#8fe08a', icon: svg('<path d="M20.5 4.5a7 7 0 0 0-7.8 9.6L4.6 22.2a3.4 3.4 0 0 0 4.9 4.9l8.1-8.1a7 7 0 0 0 9.6-7.8l-4.3 4.1-4.6-1.6-1.6-4.6z"/>') },
  { id: 'strike', name: '炮火覆盖', text: '指一个地方，八发炮弹砸下来', cd: 34, aim: 1, r: 4.6, c: '#ff8a4a', icon: svg('<path d="M21 3 13 11M27 9l-8 8M14 5l-4 4"/><path d="m16 14 2.2 4.8 5.2.5-4 3.5 1.2 5.2-4.6-2.8L11.4 28l1.2-5.2-4-3.5 5.2-.5z" fill="currentColor"/>') },
  { id: 'frost', name: '冰封', text: '指一个地方，那一片全冻住', cd: 32, aim: 1, r: 5.4, c: '#7fe0ff', icon: svg('<path d="M16 3v26M4.7 9.500l22.6 13M27.3 9.5 4.7 22.500M12.5 5 16 8.5 19.5 5M12.5 27l3.5-3.5 3.5 3.500M5 14.500l4.5-1L8.3 9M27 17.500l-4.5 1 1.2 4.500M27 14.500l-4.5-1L23.7 9M5 17.500l4.5 1L8.3 23"/>') },
  { id: 'oil', name: '倒火油', text: '指一个地方，烧上八秒', cd: 30, aim: 1, r: 4.2, c: '#ffa03a', icon: svg('<path d="M16 3c1 5 7.5 8 7.5 15.500a7.5 7.5 0 0 1-15 0c0-3 1.5-5 3-6.5.3 2 1 3 2.2 3.500C13 11 14 6.5 16 3z"/><path d="M16 19c1.5 2 2.5 3 2.5 4.500a2.5 2.5 0 0 1-5 0c0-1.5 1-2.5 2.5-4.500z" fill="currentColor"/>') },
  { id: 'stop', name: '时间停住', text: '所有丧尸定住几秒，首领只定一半', cd: 70, c: '#c79bff', icon: svg('<path d="M9 3h14M9 29h14M11 3c0 7 5 8 5 13s-5 6-5 13M21 3c0 7-5 8-5 13s5 6 5 13"/><path d="M13 26.500c1-2.5 2-3 3-3s2 .5 3 3z" fill="currentColor"/>') },
  { id: 'rage', name: '战鼓', text: '八秒里，武器和伙伴出手都快一半', cd: 46, c: '#ff6a5a', icon: svg('<ellipse cx="16" cy="12" rx="11" ry="4.5"/><path d="M5 12v9c0 2.5 5 4.5 11 4.500S27 23.5 27 21v-9M10 15.500l-1.5 8M16 16.500v9M22 15.500l1.5 8M4 3l7 7M28 3l-7 7"/>') },
  { id: 'tide', name: '大浪', text: '海浪把岸边的丧尸冲回去', cd: 56, c: '#4fc0d8', icon: svg('<path d="M3 24c3 0 3-2 6.5-2s3.5 2 6.5 2 3-2 6.5-2 3.5 2 6.5 2"/><path d="M4 18c1-9 7-13 13-13 5 0 8 3 8 6.5 0 3-2.5 4.5-4.5 4.500S17 14.5 17.5 12.500c-3.5 1-5 3.5-5 6"/>') },
];
export const skill = id => SKILLS.find(s => s.id === id), skillCd = s => skill(s.id).cd * .75 ** (s.n - 1), skillK = s => 1 + (s.n - 1) * .5;
/* 局内存档：每个白天记一次，刷新或关掉网页都能接着守 */
const KEY = 'last-lighthouse-run-1';
export const runSave = {
  get() { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.v === 1 && d.wave >= 0 ? d : null; } catch { return null; } },
  put(d) { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, ...d })); } catch {} },
  clear() { try { localStorage.removeItem(KEY); } catch {} } };
