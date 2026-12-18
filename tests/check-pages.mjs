// 页面注册检查：js/pages.js 里的每一页，该有的文件和登记都齐了没有。
// 起因：枕下肌群页要在 7 处手动登记（切换按钮、U 盘打包、文字检查、提交钩子、测试、README、CREDITS），漏了不报错；
// 首次提交时 CREDITS 只写了一段，到第七版才补全。
// 用法：node tests/check-pages.mjs
import { existsSync, readFileSync } from 'node:fs';
import { SITE, GROUPS, PAGES } from '../js/pages.js';

const root = new URL('../', import.meta.url);
const has = f => existsSync(new URL(f, root));
const read = f => readFileSync(new URL(f, root), 'utf8');
const pkg = JSON.parse(read('package.json'));
const readme = read('README.md'), credits = read('CREDITS.md'), hook = read('.githooks/pre-commit');
const bad = [];
const need = (ok, page, what) => { if (!ok) bad.push(`${page.name}（${page.id}）：${what}`); };

const ids = new Set();
for (const p of PAGES) {
  need(!ids.has(p.id), p, 'id 重复'); ids.add(p.id);
  need(/^[a-z][a-z0-9-]*$/.test(p.id), p, 'id 只用小写字母、数字和连字符');
  need(GROUPS.some(g => g.id === p.group), p, `类别 ${p.group} 不在 GROUPS 里`);
  need(readme.includes(p.name), p, 'README 没有提到这一页');

  if (p.kind === 'pack') {
    need(has(`js/atlases/${p.id}/index.js`), p, `缺 js/atlases/${p.id}/index.js`);
    // 数据包共用 index.html：设计定稿和界面走查也共用一份
    for (const f of ['docs/plexus-design.md', 'tests/ui/plexus-ui.js']) need(has(f), p, `缺 ${f}`);
    if (has(`js/atlases/${p.id}/index.js`)) need(/credits:\s*\[/.test(read(`js/atlases/${p.id}/index.js`)), p, 'META 里没有 credits（帮助浮层的来源与许可）');
    need(p.href.startsWith('./'), p, '数据包的地址应是 ./ 或 ./?atlas=');
    continue;
  }
  need(p.kind === 'page', p, 'kind 只能是 pack 或 page');
  need(p.href === `${p.id}.html`, p, `地址应是 ${p.id}.html`);
  const files = [
    `${p.id}.html`, `js/${p.id}/app.js`, `js/${p.id}/data.js`, `css/${p.id}.css`,
    `tests/check-${p.id}.mjs`, `tests/ui/${p.id}-ui.js`,
    `docs/${p.id}-design.md`, `docs/screenshots/${p.id}.png`,
  ];
  for (const f of files) need(has(f), p, `缺 ${f}`);
  need(pkg.scripts.test.includes(`tests/check-${p.id}.mjs`), p, 'npm test 没有串上它的数据检查');
  if (has(`${p.id}.html`)) {
    const html = read(`${p.id}.html`);
    need(html.includes(`<title>${p.name} · ${SITE.name}</title>`), p, `网页标题应是「${p.name} · ${SITE.name}」`);
    need(html.includes(SITE.short), p, '页头没有站名');
  }
  if (has(`js/${p.id}/app.js`)) {
    const app = read(`js/${p.id}/app.js`);
    need(app.includes('buildPageSwitch('), p, '页头没有页面切换（buildPageSwitch）');
    need(app.includes('initHelp('), p, '页头没有帮助浮层（js/help.js 的 initHelp）');
  }
  need(has('docs/design-principles.md'), p, '缺 docs/design-principles.md');
  // 文字、数值集中在 data.js，提交钩子按 js/<id>/data.js 提醒核对文献
  need(/\[a-z\]\+\/data/.test(hook), p, '.githooks/pre-commit 的临床内容提醒没有覆盖 js/<id>/data.js');
  // 用了第三方网格就要在 CREDITS 里有完整条目
  if (has(`assets/${p.id}`)) {
    const at = credits.indexOf(p.name);
    need(at >= 0, p, `用了 assets/${p.id}/，CREDITS.md 没有这一页的条目`);
    if (at >= 0) {
      const entry = credits.slice(at, at + 3000);
      for (const k of ['来源', '许可', '修改']) need(entry.includes(k), p, `CREDITS.md 的条目缺「${k}」`);
    }
  }
}

if (bad.length) {
  console.error('✗ 页面注册检查未通过：\n  ' + bad.join('\n  '));
  console.error('  新页面要补齐的内容见 CLAUDE.md「新页面」。');
  process.exit(1);
}
console.log(`✓ 页面注册检查通过（${PAGES.length} 页，${GROUPS.length} 个类别）`);
