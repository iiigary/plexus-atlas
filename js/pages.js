// 站点名和全部页面。页头的切换按钮、U 盘打包、文字检查、页面注册检查（tests/check-pages.mjs）都从这里读。
// 这个文件不 import 任何数据，独立页面和 Node 脚本都能直接引用。
//
// 加新页面：先选类型，再在 PAGES 里加一行，跑 npm test，按报出的缺项补齐（规则见 CLAUDE.md「新页面」）。
//   pack：神经丛数据包，放在 js/atlases/<id>/，由 index.html 按 ?atlas= 载入，共用神经丛页面
//   page：独立页面，有自己的 <id>.html、js/<id>/、css/<id>.css、assets/<id>/
export const SITE = { name: 'Gary_Rehab 康复解剖图谱', short: '康复解剖图谱', badge: 'GR' };

// 类别决定页头里的分组，顺序即显示顺序
export const GROUPS = [
  { id: 'plexus', name: '神经丛' },
  { id: 'muscle', name: '肌群与关节' },
];

export const PAGES = [
  { id: 'brachial', name: '臂丛', group: 'plexus', kind: 'pack', href: './' },
  { id: 'lumbosacral', name: '腰骶丛', group: 'plexus', kind: 'pack', href: './?atlas=lumbosacral' },
  { id: 'suboccipital', name: '枕下肌群', group: 'muscle', kind: 'page', href: 'suboccipital.html' },
];

// 网页标题：「页面 · 站点名」
export const docTitle = id => `${PAGES.find(p => p.id === id).name} · ${SITE.name}`;

// 在 parent 里放一组切换链接，按类别分组，组间一条竖线；current 为当前页面的 id
export function buildPageSwitch(parent, current) {
  const nav = document.createElement('nav');
  nav.className = 'seg-group seg-solid atlas-switch';
  nav.setAttribute('aria-label', '切换页面');
  GROUPS.forEach(g => {
    const pages = PAGES.filter(p => p.group === g.id);
    if (!pages.length) return;
    if (nav.childElementCount) {
      const sep = document.createElement('span');
      sep.className = 'atlas-sep';
      sep.setAttribute('aria-hidden', 'true');
      nav.appendChild(sep);
    }
    // 读屏时按类别分组；视觉上同一排按钮，组间一条竖线
    const grp = document.createElement('span');
    grp.className = 'atlas-grp';
    grp.setAttribute('role', 'group');
    grp.setAttribute('aria-label', g.name);
    pages.forEach(p => {
      const link = document.createElement('a');
      link.className = 'seg-btn' + (p.id === current ? ' active' : '');
      link.href = p.href;
      link.textContent = p.name;
      if (p.id === current) link.setAttribute('aria-current', 'page');
      grp.appendChild(link);
    });
    nav.appendChild(grp);
  });
  parent.appendChild(nav);
}
