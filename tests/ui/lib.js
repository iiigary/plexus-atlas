// 界面走查脚本共用的几何判断（tests/ui/<页面>-ui.js 引用）。在浏览器里运行，不依赖 Node。
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
export const shown = el => !!el && el.offsetParent !== null && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
export const box = el => el.getBoundingClientRect();
export const hit = (a, b, pad = 0) => a.left < b.right + pad && b.left < a.right + pad && a.top < b.bottom + pad && b.top < a.bottom + pad;
export const inside = (r, c) => r.left >= c.left - 1 && r.right <= c.right + 1 && r.top >= c.top - 1 && r.bottom <= c.bottom + 1;

// 走查时把「减少动态效果」打开：镜头、演示直接跳到终态，避免拿到过渡中的画面。返回还原函数
export function reduceMotion() {
  const mm = window.matchMedia.bind(window);
  window.matchMedia = q => (q.includes('reduce') ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q));
  return () => { window.matchMedia = mm; };
}

// 按钮、标签的文字：被裁切，或折成多行（量文字本身的高度，按钮可以故意做高）
export function textFit(elements, say) {
  for (const el of elements) {
    if (!shown(el)) continue;
    const name = el.textContent.trim();
    if (!name) continue;
    if (el.scrollWidth > el.clientWidth + 1) say(`「${name}」被裁切`);
    const rg = document.createRange(); rg.selectNodeContents(el);
    if (rg.getBoundingClientRect().height > parseFloat(getComputedStyle(el).fontSize) * 1.8 * 1.25) say(`「${name}」折成多行`);
  }
}

// 一组浮在画布上的标签：互相重叠、压着控件、出画布
export function labelClash(labels, { canvas, controls = [], say }) {
  const rs = labels.map(l => ({ t: l.textContent.trim(), r: box(l) }));
  rs.forEach((a, i) => rs.slice(i + 1).forEach(b => { if (hit(a.r, b.r)) say(`标签「${a.t}」与「${b.t}」重叠`); }));
  for (const a of rs) {
    if (canvas && !inside(a.r, canvas)) say(`标签「${a.t}」超出画布`);
    for (const c of controls) if (hit(a.r, c.r)) say(`标签「${a.t}」被${c.name}挡住`);
  }
}

// 信息框的字号层级（设计原则第 3 节）：标题最大，只有关键数字可以比它大；粗细只用常规和 600。
// 枕下肌群页曾把条目名做成 15 像素、结论 22 像素最粗一档，层级倒过来，用户一眼看出别扭（2026-12-19）
export function typeScale(root, { title, exempt = '', say }) {
  const t = root.querySelector(title);
  if (!shown(root) || !shown(t)) return;
  const max = parseFloat(getComputedStyle(t).fontSize);
  for (const el of root.querySelectorAll('*')) {
    if (!shown(el) || (exempt && el.closest(exempt))) continue;
    const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join('');
    if (!own) continue;
    const cs = getComputedStyle(el), size = parseFloat(cs.fontSize), w = +cs.fontWeight;
    if (size > max + 0.5) say(`「${own.slice(0, 12)}」${size} 像素，比标题 ${max} 还大`);
    if (w !== 400 && w !== 600) say(`「${own.slice(0, 12)}」粗细 ${w}，只用 400 和 600`);
  }
}
