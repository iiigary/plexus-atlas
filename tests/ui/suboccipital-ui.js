// 枕下肌群页的界面走查：逐个主题、逐个条目切过去，检查前几版走查里反复由人眼发现的几何问题。
// 在预览里运行（页面已打开 suboccipital.html）：
//   (await import('/tests/ui/suboccipital-ui.js?' + Date.now())).run()
// 浏览器窗格要处于可见状态：隐藏时页面按后台节流，一轮会跑很久。
// 返回问题列表，空数组表示通过。分别在 1280×720 和 420 宽各跑一次；深色主题加 { theme: 'dark' }。
// 检查项：
//   1. 镜头：不透明的骨骼、肌肉不伸进右侧渐隐区；枕下肌不被画布左右边缘裁掉；
//      编号热点、结构标签落在画布可用区内
//   2. 标注：标签与标签、标签与热点不重叠
//   3. 信息框：未展开证据时不需要滚动；不压长度面板；字号层级（标题最大，粗细只用 400 和 600）
//   字幕、首次提示也不出画布、不进渐隐区
//   4. 顶栏、工具行：文字没有被裁切，也没有一字一行的折行
// 不检查颜色、对比度和动效：这些仍要看截图。

import { wait, frames, shown, box, hit, reduceMotion, textFit, typeScale } from './lib.js';

export async function run({ theme = 'light' } = {}) {
  const restore = reduceMotion();
  const { TOPICS } = await import('/js/suboccipital/data.js');
  const scene = await import('/js/suboccipital/scene.js');
  const issues = [];
  const states = TOPICS.flatMap(t => [{ t: t.id }, ...t.items.map(i => ({ t: t.id, i: i.id }))]);
  for (const s of states) {
    history.replaceState(null, '', `#t=${s.t}${s.i ? `&i=${s.i}&tl=1` : ''}&theme=${theme}`);
    dispatchEvent(new HashChangeEvent('hashchange'));
    await wait(450); await frames();
    const where = `${s.t}${s.i ? ' · ' + s.i : ''}`;
    const say = msg => issues.push(`${where}：${msg}`);

    const vp = document.querySelector('.so-viewport'), cv = box(vp);
    const fadeW = vp.classList.contains('faded') ? parseFloat(getComputedStyle(vp).getPropertyValue('--so-fade-w')) || 0 : 0;
    const free = { left: cv.left, top: cv.top, right: cv.right - fadeW, bottom: cv.bottom };
    const inFree = (x, y) => x >= free.left + 4 && x <= free.right && y >= free.top + 4 && y <= free.bottom - 4;

    const hots = [...document.querySelectorAll('.so-hot')].filter(h => shown(h) && h.style.display !== 'none');
    const labels = [...document.querySelectorAll('.so-labels .so-label')].filter(l => shown(l) && l.style.display !== 'none');

    // 1. 镜头（窄屏没有渐隐，只查左右裁切）
    const ext = scene.screenExtent(), cw = cv.width, fr = free.right - cv.left;
    if (fadeW && ext.bones && ext.bones.right > fr + 24) say(`骨骼伸进渐隐区 ${Math.round(ext.bones.right - fr)} 像素`);
    if (fadeW && ext.muscles && ext.muscles.right > fr) say(`肌肉伸进渐隐区 ${Math.round(ext.muscles.right - fr)} 像素`);
    if (ext.muscles && (ext.muscles.left < 0 || ext.muscles.right > cw)) say('肌肉被画布边缘裁掉');
    for (const h of hots.filter(h => !h.classList.contains('hidden'))) {
      const r = box(h);
      if (!inFree((r.left + r.right) / 2, (r.top + r.bottom) / 2)) say(`热点 ${h.textContent} 在渐隐区或画布外`);
    }
    for (const l of labels) {
      const r = box(l);
      if (r.left < cv.left || r.right > cv.right || r.top < cv.top || r.bottom > cv.bottom) say(`标签「${l.textContent}」超出画布`);
      else if (!inFree((r.left + r.right) / 2, (r.top + r.bottom) / 2)) say(`标签「${l.textContent}」在渐隐区里`);
    }
    for (const id of ['phase', 'hint']) {
      const el = document.getElementById(id);
      if (!shown(el) || !el.textContent) continue;
      const r = box(el);
      if (r.left < cv.left || r.right > cv.right) say(`${id === 'phase' ? '字幕' : '首次提示'}超出画布`);
      else if (fadeW && r.right > free.right + 4) say(`${id === 'phase' ? '字幕' : '首次提示'}伸进渐隐区`);
    }
    // 2. 标注
    labels.forEach((a, i) => labels.slice(i + 1).forEach(b => { if (hit(box(a), box(b))) say(`标签「${a.textContent}」与「${b.textContent}」重叠`); }));
    for (const l of labels) for (const h of hots) if (hit(box(l), box(h))) say(`标签「${l.textContent}」压着热点 ${h.textContent}`);
    // 3. 信息框
    const info = document.getElementById('info'), len = document.getElementById('lenPanel');
    // 1280×720 及以上不该滚动；更小的窗口里信息框在框内滚动是允许的
    if (innerWidth >= 1280 && innerHeight >= 720 && shown(info) && !info.querySelector('.so-i-evidence') && info.scrollHeight > info.clientHeight + 2) say('信息框没展开证据就需要滚动');
    if (shown(info) && shown(len) && !len.classList.contains('idle') && hit(box(info), box(len))) say('信息框压着长度面板');
    typeScale(info, { title: '.so-i-title', exempt: '.so-i-key b, .so-i-fold', say });
  }
  // 4. 顶栏、工具行（与条目无关，最后查一次）
  const bar = [...document.querySelectorAll('.so-head .so-txt, .so-head h1, .so-head .seg-btn, .so-topic, .so-toolrow .so-txt, .so-ix')]
    .filter(el => !(el.closest('.so-dd') && el.closest('.so-grp.collapsed')));
  textFit(bar, msg => issues.push(msg));
  restore();
  return issues;
}
