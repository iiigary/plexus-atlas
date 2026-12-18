// 全站共用的「帮助」浮层：操作说明 + 来源与许可（规则见 docs/design-principles.md）。
// 浮层属于画布上的第三类东西（临时浮层）：实色底、细边框、轻微阴影。
// 打开：点「帮助」或按 ?；关闭：再点、点别处、按 Esc 或 ?。Esc 只关浮层，不再传给页面（不会同时取消选中）。
//
// initHelp({ button, keys, sources, extra })
//   button  页头的「帮助」按钮；浮层插在它旁边
//   keys    [[按键 HTML, 说明], …]，按键里的 <kbd> 自己写
//   sources [HTML, …]，本页数据的来源；最后自动加一行指向 GitHub 上的 CREDITS.md
//   extra   可选，[{ title, html }]，放在「操作」和「来源与许可」之间（例如图例）
// 返回 { open(on), isOpen() }
const CREDITS_URL = 'https://github.com/iiigary/plexus-atlas/blob/main/CREDITS.md';

export function initHelp({ button, keys, sources, extra = [] }) {
  const panel = document.createElement('div');
  panel.className = 'help is-hidden';
  panel.id = 'help';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', '帮助');
  const section = (title, html) => `<p class="help-t">${title}</p>${html}`;
  panel.innerHTML = [
    section('操作', `<dl class="help-keys">${keys.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`),
    ...extra.map(s => section(s.title, s.html)),
    section('来源与许可', [...sources, `<a href="${CREDITS_URL}" target="_blank" rel="noopener">完整许可 ↗</a>`].map(s => `<p>${s}</p>`).join('')),
  ].join('');
  button.parentElement.classList.add('help-host');
  button.after(panel);
  button.setAttribute('aria-controls', 'help');
  button.setAttribute('aria-expanded', 'false');

  const isOpen = () => !panel.classList.contains('is-hidden');
  const open = on => { panel.classList.toggle('is-hidden', !on); button.setAttribute('aria-expanded', on); };
  button.addEventListener('click', e => { e.stopPropagation(); open(!isOpen()); });
  panel.addEventListener('click', e => e.stopPropagation());
  document.addEventListener('click', () => open(false));
  // 捕获阶段先处理，页面自己的快捷键看不到被浮层用掉的按键
  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest?.('input:not([type=range]), textarea, select')) return;
    if (e.key === '?') { e.preventDefault(); e.stopImmediatePropagation(); open(!isOpen()); }
    else if (e.key === 'Escape' && isOpen()) { e.preventDefault(); e.stopImmediatePropagation(); open(false); }
  }, true);
  return { open, isOpen };
}
