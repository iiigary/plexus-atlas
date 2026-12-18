// 神经丛页（index.html，臂丛和腰骶丛）的界面走查：逐个损伤预设、逐个部位，2D 和 3D 各切一遍，
// 检查 docs/design-principles.md 里能量出来的几条。在预览里运行（页面已打开 index.html 或 ?atlas=lumbosacral）：
//   (await import('/tests/ui/plexus-ui.js?' + Date.now())).run()
// 浏览器窗格要处于可见状态。返回问题列表，空数组表示通过；同一个问题出现在多个状态时合并成一行。
// 1280×720 浅色和深色（{ theme: 'dark' }）、960 宽、420 宽各跑一次。
// 检查项：
//   1. 主图字号：1280×720 时通路图文字的实际像素不低于 12；投影模式不比平时小
//   2. 3D：标签互相重叠、被画布上的控件挡住、出画布；控件盖住画布的面积不超过四分之一
//   3. 详情：各栏在 1280×720 时不需要滚动
//   4. 顶栏、工具行：文字没有被裁切、没有折成多行
// 不检查颜色、对比度和动效：这些仍要看截图。
import { wait, frames, shown, box, hit, reduceMotion, textFit, labelClash } from './lib.js';

const MIN_FIG_PX = 12;

// 通路图里可见文字的实际像素（SVG 字号 × 缩放）
function figurePx() {
  const svg = document.getElementById('plexus');
  if (!shown(svg)) return null;
  const k = svg.getScreenCTM().a;
  const px = [...svg.querySelectorAll('text')]
    .filter(t => t.getBBox().width > 0 && getComputedStyle(t).opacity !== '0')
    .map(t => parseFloat(getComputedStyle(t).fontSize) * k).sort((a, b) => a - b);
  return px.length ? { min: px[0], median: px[px.length >> 1] } : null;
}

export async function run({ theme = 'light' } = {}) {
  const restore = reduceMotion();
  const { PlexusModel, META } = await import('/js/atlas.js');
  const found = new Map(); // 问题 → 出现的状态
  const note = (where, msg) => { if (!found.has(msg)) found.set(msg, []); found.get(msg).push(where); };
  const big = innerWidth >= 1280 && innerHeight >= 720;

  const lesions = Object.entries(PlexusModel.LESION_PRESETS).flatMap(([k, p]) => p.levels.map(l => ({ lesion: k, level: l.key })));
  const views = META.has3d ? ['2d', '3d'] : ['2d'];
  let first3d = true;
  for (const view of views) {
    for (const s of [{}, ...lesions]) {
      const q = new URLSearchParams({ ...s, view, theme });
      history.replaceState(null, '', '#' + q);
      dispatchEvent(new HashChangeEvent('hashchange'));
      await wait(view === '3d' && first3d ? 2500 : 450); await frames();
      if (view === '3d') first3d = false;
      const where = `${view.toUpperCase()} ${s.lesion ? `${s.lesion}·${s.level}` : '总览'}`;
      const say = msg => note(where, msg);

      if (view === '3d') {
        const vp = document.getElementById('viewport3d'), cv = box(vp);
        const controls = [...vp.querySelectorAll('.hud-group, .hud-bottom')].filter(shown).map(el => ({ name: '画布上的按钮', r: box(el) }));
        const labels = [...document.querySelectorAll('#labels3d .label3d')].filter(shown);
        labelClash(labels, { canvas: cv, controls, say });
        const covered = controls.reduce((a, c) => a + Math.max(0, Math.min(c.r.right, cv.right) - Math.max(c.r.left, cv.left)) * Math.max(0, Math.min(c.r.bottom, cv.bottom) - Math.max(c.r.top, cv.top)), 0);
        if (covered > cv.width * cv.height / 4) say(`画布上的按钮盖住了 ${Math.round(covered / (cv.width * cv.height) * 100)}% 的 3D 画布`);
      }
      if (big) {
        const COLS = { 'dock-head': '标题与位置', 'dock-func': '运动与感觉', 'dock-clin': '临床', 'clinical-card': '查体' };
        document.querySelectorAll('#detailContent .info-block').forEach(b => {
          const col = Object.keys(COLS).find(c => b.classList.contains(c));
          if (shown(b) && b.scrollHeight > b.clientHeight + 2) say(`详情的「${COLS[col] || '?'}」一栏需要滚动`);
        });
      }
    }
  }

  // 1. 主图字号（2D 总览，平时和投影模式各量一次）
  history.replaceState(null, '', '#' + new URLSearchParams({ view: '2d', theme }));
  dispatchEvent(new HashChangeEvent('hashchange'));
  await wait(450); await frames();
  const normal = figurePx();
  document.body.classList.add('present'); await wait(300); await frames();
  const present = figurePx();
  document.body.classList.remove('present'); await frames();
  if (big && normal && normal.median < MIN_FIG_PX) note('2D', `通路图文字约 ${normal.median.toFixed(1)} 像素（最小 ${normal.min.toFixed(1)}），低于 ${MIN_FIG_PX}`);
  if (normal && present && present.median < normal.median - 0.2) note('2D', `投影模式下通路图文字反而变小（${normal.median.toFixed(1)} → ${present.median.toFixed(1)} 像素）`);

  // 4. 顶栏、工具行
  textFit([...document.querySelectorAll('header h1, header .btn, header .seg-btn, .stage-bar .seg-btn, .stage-bar .pill, .stage-foot .chip-btn, .limb-header .seg-btn')], msg => note('顶栏、工具行', msg));

  restore();
  return [...found].map(([msg, ws]) => ws.length > 3 ? `${msg}（${ws.length} 处，如 ${ws.slice(0, 3).join('、')}）` : `${ws.join('、')}：${msg}`);
}
