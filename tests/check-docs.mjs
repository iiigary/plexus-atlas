// 文档检查：README「一眼看懂」的数字与数据一致；文档里提到的仓库路径真实存在。
// 起因：README 的数字是手数的，加内容后不会自动更新；docs/development.md 曾被推送到 GitHub，
// 里面列着两个还没加入 git 的文件（本机另一处会话写进去的），线上文档指向不存在的文件。
// 用法：node tests/check-docs.mjs；提交钩子里加 CHECK_TRACKED=1，另查路径是否已加入 git（含本次暂存）。
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { PAGES } from '../js/pages.js';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const bad = [];

// 1. README 的数字
const readme = read('README.md');
const sum = { nodes: 0, presets: 0, levels: 0, motor: 0, quiz: 0, cases: 0 };
for (const p of PAGES.filter(p => p.kind === 'pack')) {
  const a = await import(`../js/atlases/${p.id}/index.js`);
  sum.nodes += a.NODES.length;
  sum.presets += Object.keys(a.LESIONS).length;
  sum.levels += Object.values(a.LESIONS).reduce((s, l) => s + (l.levels ? Object.keys(l.levels).length : 1), 0);
  sum.motor += Object.keys(a.LIMB_ZONES.motor).length;
  sum.quiz += a.QUIZ_BANK.length;
  sum.cases += a.CASES.length;
}
const sources = read('docs/sources.md').split('\n').filter(l => l.startsWith('| ') && !/^\| (结论|---)/.test(l)).length;
const rows = [
  [`**${PAGES.length}** | 个页面`, '页面数（js/pages.js）'],
  [`**${sum.nodes}** | 个通路结构`, '通路结构数（各图谱 NODES）'],
  [`**${sum.presets}** | 组损伤预设`, '损伤预设数（各图谱 LESIONS）'],
  [`共 **${sum.levels}** 个损伤平面`, '损伤平面数（LESIONS 的 levels）'],
  [`**${sum.motor}** | 块（组）上下肢肌肉`, '肌肉数（LIMB_ZONES.motor）'],
  [`**${sum.quiz} + ${sum.cases}** | 道题库题和病例题`, '题目数（QUIZ_BANK + CASES）'],
  [`**${sources}** | 条解剖、临床事实`, '文献核对条数（docs/sources.md 表格行）'],
];
for (const [text, what] of rows) if (!readme.includes(text)) bad.push(`README「一眼看懂」的${what}应为：${text}`);

// 2. 文档里提到的仓库路径
const TOP = /^(js|css|docs|tests|tools|assets|vendor|\.githooks|\.claude)\/|^(index\.html|suboccipital\.html|serve\.py|serve\.ps1|start\.bat|start\.command|package\.json|LICENSE|LICENSE-CONTENT\.md|CREDITS\.md|README\.md|CLAUDE\.md)$/;
const docs = ['README.md', 'CLAUDE.md', 'CREDITS.md', ...readdirSync(new URL('docs/', root)).filter(f => f.endsWith('.md')).map(f => 'docs/' + f)];
const tracked = process.env.CHECK_TRACKED ? execSync('git ls-files', { cwd: root }).toString().split('\n') : null;
for (const f of docs) {
  const text = read(f);
  const base = f.includes('/') ? f.slice(0, f.lastIndexOf('/') + 1) : '';
  const refs = [...text.matchAll(/`([^`\s]+)`/g)].map(m => m[1])
    .concat([...text.matchAll(/\]\(([^)\s#]+)/g)].map(m => new URL(m[1], new URL(base, root)).pathname.slice(root.pathname.length)));
  for (let r of new Set(refs)) {
    r = decodeURIComponent(r).replace(/:\d+$/, '');
    if (/^https?:/.test(r) || /[<>*{}]/.test(r) || !TOP.test(r)) continue;
    // 「原 js/data/…」这类历史路径写明是旧位置，不查
    if (text.includes(`原 \`${r}\``)) continue;
    const dir = r.endsWith('/');
    if (!existsSync(new URL(r, root))) bad.push(`${f} 提到的 ${r} 不存在`);
    else if (tracked && !(dir ? tracked.some(t => t.startsWith(r)) : tracked.includes(r))) bad.push(`${f} 提到的 ${r} 还没加入 git，推送后线上文档会指向不存在的文件`);
  }
}

if (bad.length) { console.error('✗ 文档检查未通过：\n  ' + bad.join('\n  ')); process.exit(1); }
console.log(`✓ 文档检查通过（README 数字 ${rows.length} 项，${docs.length} 份文档的路径引用）`);
