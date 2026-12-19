// 交互入口：用户操作 → 改 state → updateUI() 刷新所有画面。
//
// 数据流（单向）：
//   state.js（选了什么）→ context.js（经当前图谱的模型推导出该高亮什么）→ 各视图与检查器
//   视图：plexus2d.js 通路图 · limb.js 肢体图（「肌肉」页用 limb3d.js 的网格）· view3d.js 3D 解剖
//   图谱（臂丛、腰骶丛）由 atlas.js 按网址载入，各模块只从那里取模型和数据
//   检查器：inspector.js 右列信息框 · 自测：quiz.js · 网址：urlstate.js
// 规则只有一条：改完 state 调 updateUI()。视图需要整体重建时由 updateUI 自己判断，调用方不用管。
import { PlexusModel, NODES, nodeMap, META, LIMB } from './atlas.js';
import { buildPageSwitch, docTitle } from './pages.js';
import { initHelp } from './help.js';
import { state, DEFAULT_3D, clearSelection, currentLevel, currentQuiz, zonePicking, labelsHidden, showCollateralsFor } from './state.js';
import { store } from './store.js';
import { getHighlightContext } from './context.js';
import { renderInspector, toggleDock, syncInfo, setInfoTab } from './inspector.js';
import * as quiz from './quiz.js';
import { writeHash, readHash } from './urlstate.js';
import { initPlexus, renderPlexusSVG, applyPlexusHighlights, introPlexus } from './plexus2d.js';
import { initLimb, renderLimbSVG, applyLimbHighlights } from './limb.js';
import * as limb3d from './limb3d.js';
import * as view3d from './view3d.js';
import { initSearch } from './search.js';
import { riseIn } from './motion.js';

const $ = id => document.getElementById(id);
const LESION_KEYS = META.lesionBar.map(b => b.key);
const label = id => nodeMap[id].label;

// ==================== 刷新 ====================
// 只有这些状态变了才需要重建 SVG；其余变化只切换 class
let plexusKey = null, limbKey = null;
function renderIfNeeded() {
  // 投影模式换了通路图字号，方框宽度跟着变，也要重建
  const pk = `${state.showCollaterals}|${labelsHidden()}|${state.present}`;
  if (pk !== plexusKey) { plexusKey = pk; renderPlexusSVG(); }
  if (state.limbMode !== limbKey) { limbKey = state.limbMode; renderLimbSVG(); }
}

function applyAllHighlights() {
  const ctx = getHighlightContext();
  applyPlexusHighlights(ctx);
  applyLimbHighlights(ctx);
  view3d.update(ctx);
}

export function updateUI() {
  renderIfNeeded();
  document.querySelectorAll('.pill[data-lesion]').forEach(p => p.classList.toggle('active', p.dataset.lesion === state.lesionKey));
  document.querySelectorAll('#limbModeTabs .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === state.limbMode));
  document.querySelectorAll('#quizDeckTabs .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.deck === state.quizDeck));
  document.body.classList.toggle('has-lesion', !!state.lesionKey || state.cuts.size > 0);
  $('svgWrap').classList.toggle('pulse-on', state.pulse);
  $('btnPulse').classList.toggle('active', state.pulse);
  $('btnCollaterals').classList.toggle('active', state.showCollaterals);
  $('btnCut').classList.toggle('active', state.cutMode);
  $('btnQuiz').classList.toggle('active', state.quizMode);
  $('btnPresent').classList.toggle('active', state.present);
  $('btnPresent').setAttribute('aria-pressed', state.present);
  $('quizBox').classList.toggle('show', state.quizMode);
  $('btnSubmitQuiz').classList.toggle('is-hidden', !zonePicking());
  // 自测时由题型决定主要作答区：反向题放大肢体图，其余题型突出通路图
  const item = currentQuiz();
  document.body.classList.toggle('quiz', state.quizMode);
  document.body.classList.toggle('quiz-reverse', !!item && item.type === 'reverse');
  $('quizWhere').textContent = !item ? ''
    : item.type === 'reverse' ? `在${META.limbWord}（${LIMB.views.map(v => v.title).join(' / ')}）上点选`
    : item.type === 'mcq' ? '在下面四个选项里选一个'
    : state.view === '3d' ? '在下方 3D 图上点击结构 ↓' : '在下方通路图上点击结构 ↓';
  $('quizWhere').classList.toggle('is-hidden', !item || state.quizAnswered);
  updateLevelBar();
  updateCutBar();
  updateCtlBar();
  // 检查器要先于肢体图：肢体图下方的损伤摘要用到检查器记下的「上一个部位」
  renderInspector(getHighlightContext());
  applyAllHighlights();
  syncInfo();
  syncViewUI();
  writeHash();
}

function updateLevelBar() {
  const bar = $('levelBar');
  const preset = state.lesionKey ? PlexusModel.LESION_PRESETS[state.lesionKey] : null;
  const show = !!preset && preset.levels.length > 1;
  bar.classList.toggle('is-hidden', !show);
  if (!show) { bar.innerHTML = ''; return; }
  const cur = currentLevel();
  bar.innerHTML = '<span class="ctl-label">部位</span><div class="steps">'
    + preset.levels.map(l => `<button class="step${l.key === cur ? ' active' : ''}" data-level="${l.key}">${l.name}</button>`).join('<i aria-hidden="true"></i>')
    + '</div><span class="ctl-keys"><kbd>←</kbd> <kbd>→</kbd> 换部位</span>';
}

function updateCutBar() {
  const bar = $('cutBar');
  const show = state.cutMode && !state.quizMode;
  bar.classList.toggle('is-hidden', !show);
  if (!show) { bar.innerHTML = ''; return; }
  const cuts = [...state.cuts];
  bar.innerHTML = '<span class="ctl-label">已切断</span>'
    + (cuts.length
      ? cuts.map(id => `<button class="pill active" data-uncut="${id}" title="恢复">${label(id)} ✕</button>`).join('')
        + '<button class="btn btn-quiet" data-uncut="*">全部恢复</button>'
      : '<span class="cut-hint">点击任意结构切断，可切多处</span>');
}

// 控制条：部位步进条或已切断的结构，都没有时收起
function updateCtlBar() {
  const on = !$('levelBar').classList.contains('is-hidden') || !$('cutBar').classList.contains('is-hidden');
  $('ctlBar').classList.toggle('is-hidden', !on);
}

function syncViewUI() {
  $('svgWrap').classList.toggle('is-hidden', state.view !== '2d');
  $('viewport3d').classList.toggle('is-hidden', state.view !== '3d');
  document.querySelectorAll('#viewTabs .view-tab').forEach(b => {
    b.classList.toggle('active', b.dataset.view === state.view);
    b.setAttribute('aria-selected', b.dataset.view === state.view);
  });
  document.querySelectorAll('#sceneToggles .dd-item').forEach(b => {
    b.classList.toggle('active', !!state.show3d[b.dataset.toggle]);
    b.setAttribute('aria-checked', !!state.show3d[b.dataset.toggle]);
  });
  $('tools2d').classList.toggle('is-hidden', state.view !== '2d');
  $('tools3d').classList.toggle('is-hidden', state.view !== '3d');
  $('legend').classList.toggle('is-hidden', state.view !== '2d');
  if (state.view !== '3d') setMenu(null);
}

// ==================== 浏览操作（按钮、键盘、网址、搜索都走这里） ====================
function setLesion(key, level) {
  quiz.leaveQuiz();
  clearSelection();
  state.cutMode = false;
  state.lesionKey = key || null;
  state.lesionLevel = key ? (level || null) : null;
  if (key) showCollateralsFor(levelOf(key, level).sites);
  updateUI();
}

function levelOf(key, level) {
  const preset = PlexusModel.LESION_PRESETS[key];
  return preset.levels.find(l => l.key === level) || preset.levels.find(l => l.key === preset.defaultLevel);
}

function stepLevel(delta) {
  if (!state.lesionKey) return;
  const levels = PlexusModel.LESION_PRESETS[state.lesionKey].levels;
  const i = levels.findIndex(l => l.key === currentLevel());
  const j = Math.max(0, Math.min(levels.length - 1, i + delta));
  if (j !== i) setLesion(state.lesionKey, levels[j].key);
}

function stepLesion(delta) {
  const seq = [null, ...LESION_KEYS];
  const i = seq.indexOf(state.lesionKey);
  setLesion(seq[(i + delta + seq.length) % seq.length]);
}

function setLimbMode(mode) {
  state.limbMode = mode;
  state.selectedZoneId = null;
  updateUI();
}

function selectNode(id) {
  clearSelection();
  state.selectedId = id;
  showCollateralsFor([id]);
  updateUI();
}

// 选中一个肌肉/皮区，并把肢体图切到它所在的模式
function selectZone(zoneId) {
  const z = PlexusModel.zone(zoneId);
  clearSelection();
  state.limbMode = z.kind;
  state.selectedId = z.fibers[0].nerve;
  state.selectedZoneId = zoneId;
  showCollateralsFor(z.fibers.map(f => f.nerve));
  updateUI();
}

function setCutMode(on) {
  quiz.leaveQuiz();
  state.cutMode = on;
  clearSelection({ keepCuts: on });
  updateUI();
}

function toggleCut(id) {
  const cuts = new Set(state.cuts);
  if (cuts.has(id)) cuts.delete(id); else cuts.add(id);
  clearSelection({ keepHover: true });
  state.cuts = cuts;
  updateUI();
}

function clearAll() {
  if (state.cutMode) { setCutMode(false); return; }
  clearSelection();
  updateUI();
}

// ==================== 来自各视图的事件 ====================
const viewHandlers = {
  onNodeHover(id) {
    if (state.quizMode || id === state.hoverId) return;
    state.hoverId = id;
    applyAllHighlights();
  },
  onNodeClick(id) {
    if (state.quizMode) { quiz.answerWithNode(id); updateUI(); return; }
    if (state.cutMode) { toggleCut(id); return; }
    if (state.selectedId === id && !state.selectedZoneId) { clearSelection(); updateUI(); return; }
    selectNode(id);
  },
  onBackgroundClick() {
    if (state.quizMode || state.cutMode) return;
    clearSelection();
    updateUI();
  },
  onZoneClick(zoneId) {
    if (state.quizMode) { quiz.togglePick(zoneId); applyAllHighlights(); return; }
    selectZone(zoneId);
  },
  // 3D 走行上的损伤部位标记
  onLevelClick(key, level) {
    if (!state.quizMode) setLesion(key, level);
  },
  // 肢体图下方摘要里的名称
  onChipClick(zoneId) {
    if (!state.quizMode) selectZone(zoneId);
  },
};

function applySearchAction(a) {
  quiz.leaveQuiz();
  state.cutMode = false;
  if (a.lesion) setLesion(a.lesion, a.level);
  else if (a.node) selectNode(a.node);
  else selectZone(a.zone);
}

// ==================== 自测 ====================
function quizAction(fn) {
  return (...args) => { fn(...args); updateUI(); };
}
const toggleQuiz = quizAction(quiz.toggleQuiz);
const nextQuiz = quizAction(quiz.next);
const revealQuiz = quizAction(quiz.reveal);
const submitReverse = quizAction(() => quiz.submitReverse(false));
const answerWithOption = quizAction(quiz.answerWithOption);
const setQuizDeck = quizAction(quiz.setDeck);
const clearProgress = quizAction(quiz.clearProgress);

// ==================== 视图、主题、投影、重置 ====================
function setView(view) {
  if (!META.has3d) view = '2d';
  state.view = view;
  state.hoverId = null;
  store.setPref('view', view);
  updateUI();
  if (view === '3d') view3d.show(); else view3d.hide();
}

function setTheme(dark) {
  state.dark = dark;
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  $('themeLabel').textContent = dark ? '浅色主题' : '深色主题';
  view3d.setTheme(dark);
  limb3d.setTheme();
  store.setPref('theme', dark ? 'dark' : 'light');
}

// 投影模式：放大字号，信息框默认收起，画布底部显示字幕
function setPresent(on) {
  state.present = on;
  document.body.classList.toggle('present', on);
  window.dispatchEvent(new Event('resize'));
}

function togglePulse() { state.pulse = !state.pulse; updateUI(); }
function toggleCollaterals() { state.showCollaterals = !state.showCollaterals; updateUI(); }

function setCamPreset(name) {
  state.show3d.auto = false;
  view3d.setCamPreset(name);
  syncViewUI();
}

function resetAll() {
  quiz.leaveQuiz();
  clearSelection();
  state.cutMode = false;
  state.dock = true;
  state.presentInfo = false;
  store.setPref('dock', true);
  setLimbWidth(null);
  state.show3d = { ...DEFAULT_3D };
  view3d.setCamPreset('front');
  limb3d.resetView();
  updateUI();
}

// 打开页面、或网址被手动改了：按网址重建状态
function loadFromHash(first) {
  quiz.leaveQuiz();
  clearSelection();
  state.cutMode = false;
  const { theme, present, view } = readHash(first);
  if (theme) setTheme(theme === 'dark');
  setPresent(present);
  setView(view);
}

// ==================== 工具行下拉、面板宽度 ====================
// 3D 的「视角」「图层」下拉：同时只开一个；点别处、按 Esc、换到 2D 都收起。dd = 要打开的下拉，null = 全收起
function setMenu(dd) {
  document.querySelectorAll('.dd').forEach(d => {
    const open = d === dd;
    d.querySelector('.dd-list').classList.toggle('is-hidden', !open);
    d.querySelector('.dd-btn').setAttribute('aria-expanded', open);
  });
}
const menuOpen = () => !!document.querySelector('.dd-list:not(.is-hidden)');

// 肢体图窗格宽度：拖动分隔条调整，双击或「重置」恢复默认。px = null 表示用样式表里的默认值
function setLimbWidth(px) {
  const wb = $('workbench');
  if (px == null) wb.style.removeProperty('--limb-user');
  else {
    const max = wb.getBoundingClientRect().width * 0.7;
    px = Math.round(Math.max(300, Math.min(max, px)));
    wb.style.setProperty('--limb-user', px + 'px');
  }
  $('splitter').classList.toggle('custom', px != null);
  store.setPref('limbW', px);
}

function bindSplitter() {
  const sp = $('splitter'), pane = document.querySelector('.limb-pane');
  let drag = null;
  sp.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, w: pane.getBoundingClientRect().width };
    sp.setPointerCapture(e.pointerId);
    document.body.classList.add('resizing');
    e.preventDefault();
  });
  sp.addEventListener('pointermove', e => { if (drag) setLimbWidth(drag.w + (drag.x - e.clientX)); });
  const end = () => { drag = null; document.body.classList.remove('resizing'); };
  sp.addEventListener('pointerup', end);
  sp.addEventListener('pointercancel', end);
  sp.addEventListener('dblclick', () => setLimbWidth(null));
  sp.addEventListener('keydown', e => {
    const w = pane.getBoundingClientRect().width;
    if (e.key === 'ArrowLeft') setLimbWidth(w + 32);
    else if (e.key === 'ArrowRight') setLimbWidth(w - 32);
    else if (e.key === 'Home' || e.key === 'Enter') setLimbWidth(null);
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
}

// ==================== 事件绑定与快捷键 ====================
function bindEvents() {
  document.querySelectorAll('.pill[data-lesion]').forEach(btn => {
    btn.addEventListener('click', () => setLesion(state.lesionKey === btn.dataset.lesion ? null : btn.dataset.lesion));
  });
  $('levelBar').addEventListener('click', e => {
    const b = e.target.closest('[data-level]');
    if (b) setLesion(state.lesionKey, b.dataset.level);
  });
  $('cutBar').addEventListener('click', e => {
    const b = e.target.closest('[data-uncut]');
    if (!b) return;
    if (b.dataset.uncut === '*') { state.cuts = new Set(); updateUI(); } else toggleCut(b.dataset.uncut);
  });
  document.querySelectorAll('#limbModeTabs .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => { if (!zonePicking()) setLimbMode(btn.dataset.mode); });
  });
  document.querySelectorAll('#quizDeckTabs .seg-btn').forEach(btn => btn.addEventListener('click', () => setQuizDeck(btn.dataset.deck)));
  $('quizOptions').addEventListener('click', e => {
    const b = e.target.closest('[data-option]');
    if (b) answerWithOption(b.dataset.option);
  });
  document.querySelectorAll('#viewTabs .view-tab').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  document.querySelectorAll('#camPresets .dd-item').forEach(b => b.addEventListener('click', () => setCamPreset(b.dataset.cam)));
  document.querySelectorAll('#infoTabs .info-tab').forEach(b => b.addEventListener('click', () => setInfoTab(b.dataset.tab)));
  document.querySelectorAll('#sceneToggles .dd-item').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation(); // 图层可以连续勾选几项，点完不收起
    state.show3d[b.dataset.toggle] = !state.show3d[b.dataset.toggle];
    syncViewUI();
    view3d.update(getHighlightContext());
  }));

  $('btnPulse').addEventListener('click', togglePulse);
  $('btnCollaterals').addEventListener('click', toggleCollaterals);
  $('btnCut').addEventListener('click', () => setCutMode(!state.cutMode));
  $('btnQuiz').addEventListener('click', toggleQuiz);
  $('btnNextQuiz').addEventListener('click', nextQuiz);
  $('btnRevealQuiz').addEventListener('click', revealQuiz);
  $('btnSubmitQuiz').addEventListener('click', submitReverse);
  $('btnClearProgress').addEventListener('click', clearProgress);
  $('btnExitQuiz').addEventListener('click', () => { if (state.quizMode) toggleQuiz(); });
  $('btnDock').addEventListener('click', toggleDock);
  $('btnFocus3d').addEventListener('click', focus3d);
  $('btnReset').addEventListener('click', resetAll);
  $('btnTheme').addEventListener('click', () => { setTheme(!state.dark); updateUI(); });
  $('btnPresent').addEventListener('click', () => { setPresent(!state.present); updateUI(); });
  document.querySelectorAll('.dd').forEach(d => d.querySelector('.dd-btn').addEventListener('click', e => {
    e.stopPropagation();
    setMenu(d.querySelector('.dd-list').classList.contains('is-hidden') ? d : null);
  }));
  document.addEventListener('click', () => setMenu(null));
  bindSplitter();
  document.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', () => loadFromHash(false));
}

function focus3d() {
  if (view3d.focusCurrent()) { state.show3d.auto = false; syncViewUI(); }
}

// 全站键位见 docs/design-principles.md：↑ ↓ 与翻页笔 = 上一个 / 下一个损伤预设，← → = 损伤部位（同级切换），
// Shift + ← → = 2D / 3D，数字键 = 损伤预设，空格 = 冲动动画，X = 自由切断，/ = 搜索，F = 3D 聚焦，I = 详情，? = 帮助（js/help.js）
function onKey(e) {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.closest && e.target.closest('input, textarea, select')) return;
  const k = e.key, lower = k.toLowerCase();
  let handled = true;
  if (k === 'Escape' && menuOpen()) { setMenu(null); e.preventDefault(); return; }

  if (k === '/') $('searchInput').focus();
  else if (k === ' ') togglePulse();
  else if (lower === 'p') { setPresent(!state.present); updateUI(); }
  else if (lower === 'q') toggleQuiz();
  else if (lower === 'v' && META.has3d) setView(state.view === '2d' ? '3d' : '2d');
  else if (lower === 'f' && state.view === '3d') focus3d();
  // Shift + ← →：顶栏一级标签（2D 通路图 / 3D 解剖），与枕下肌群页的「切换主题」同一个键
  else if (e.shiftKey && (k === 'ArrowRight' || k === 'ArrowLeft')) { if (META.has3d) setView(k === 'ArrowRight' ? '3d' : '2d'); }
  else if (state.quizMode) {
    const item = currentQuiz();
    if (k === 'Escape') toggleQuiz();
    else if (lower === 'n' || k === 'ArrowRight' || k === 'PageDown') nextQuiz();
    else if (k === 'Enter' && zonePicking()) submitReverse();
    else if (item && item.type === 'mcq' && k >= '1' && k <= '4' && item.options[+k - 1]) answerWithOption(item.options[+k - 1].id);
    else handled = false;
  }
  else if (lower === 'x') setCutMode(!state.cutMode);
  else if (k >= '1' && k <= '9' && LESION_KEYS[+k - 1]) setLesion(state.lesionKey === LESION_KEYS[+k - 1] ? null : LESION_KEYS[+k - 1]);
  else if (k === '0' || k === 'Escape') clearAll();
  else if ((k === 'ArrowRight' || k === 'ArrowLeft') && state.lesionKey) stepLevel(k === 'ArrowRight' ? 1 : -1);
  else if (k === 'ArrowDown' || k === 'PageDown') stepLesion(1);
  else if (k === 'ArrowUp' || k === 'PageUp') stepLesion(-1);
  else if (lower === 'i') toggleDock();
  else if (lower === 'm') { const modes = ['motor', 'cutaneous', 'dermatome']; setLimbMode(modes[(modes.indexOf(state.limbMode) + 1) % 3]); }
  else if (lower === 'c') toggleCollaterals();
  else handled = false;

  if (handled) {
    e.preventDefault();
    // 空格/回车会再次触发刚点过的按钮，先让它失焦
    if (document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur();
  }
}

// 随图谱变化的页面部分：标题、徽标、损伤栏按钮、3D 页签
function buildAtlasChrome() {
  document.title = docTitle(META.id);
  const sep = document.querySelector('.lesion-bar .tool-sep');
  META.lesionBar.forEach((b, i) => {
    const btn = document.createElement('button');
    btn.className = 'pill';
    btn.dataset.lesion = b.key;
    btn.title = b.title + (i < 9 ? ` · ${i + 1}` : '') + (i === 0 ? '；← → 换部位' : '');
    btn.textContent = b.label;
    sep.before(btn);
  });
  // 没有 3D 的图谱：视图固定为 2D（setView 会拦下），一级标签不显示
  if (!META.has3d) $('viewTabs').classList.add('is-hidden');
  // 没有可隐藏的旁支，「旁支」开关就没有作用
  if (!NODES.some(n => n.stage === 'collateral')) $('btnCollaterals').classList.add('is-hidden');
  if (META.legend) { $('legendAnt').textContent = META.legend[0]; $('legendPost').textContent = META.legend[1]; }
  // 页面切换：换一个网址重新打开页面，各图谱的 # 状态互不影响
  buildPageSwitch(document.querySelector('.brand'), META.id);
}

export function init() {
  buildAtlasChrome();
  initPlexus(viewHandlers);
  initLimb(viewHandlers);
  view3d.init(viewHandlers);
  initSearch($('searchInput'), $('searchResults'), applySearchAction);
  bindEvents();
  initHelp({
    button: $('btnHelp'),
    keys: [
      ['点通路图 / 肢体图', '选中并溯源'],
      ['拖动 / 滚轮 / 右键', '3D：旋转 / 缩放 / 平移'],
      ['双击肌肉模型', '回到前面观 / 后面观'],
      ['<kbd>↑</kbd> <kbd>↓</kbd>、翻页笔', '上一个 / 下一个损伤预设'],
      ['<kbd>←</kbd> <kbd>→</kbd>', '换损伤部位'],
      ['<kbd>Shift</kbd> + <kbd>←</kbd> <kbd>→</kbd>、<kbd>V</kbd>', '2D 通路图 / 3D 解剖'],
      ['<kbd>1</kbd>–<kbd>9</kbd>', '对应的损伤预设'],
      ['<kbd>0</kbd>、<kbd>Esc</kbd>', '清除选择'],
      ['<kbd>X</kbd>', '手动切断'],
      ['<kbd>M</kbd>', '肢体图：肌肉 / 皮区 / 皮节'],
      ['<kbd>C</kbd>', '显示 / 隐藏旁支'],
      ['<kbd>空格</kbd>', '冲动传导动画'],
      ['<kbd>F</kbd>', '3D：镜头对准当前结构'],
      ['<kbd>/</kbd>', '搜索'],
      ['<kbd>Q</kbd>', '自测'],
      ['<kbd>I</kbd>', '展开 / 收起信息框'],
      ['<kbd>P</kbd>', '投影模式'],
      ['<kbd>?</kbd>', '打开 / 关闭帮助'],
    ],
    extra: [{ title: '打印', html: '<p><button class="txt-btn txt-accent" id="btnPrint">打印讲义</button>：浅色、单栏通路图，肢体图与说明并排</p>' }],
    sources: META.credits,
  });
  $('btnPrint').addEventListener('click', () => window.print());
  quiz.showQuizScore();
  state.dock = store.pref('dock', true) !== false;
  const limbW = store.pref('limbW', null);
  if (typeof limbW === 'number') setLimbWidth(limbW);
  loadFromHash(true);
  introPlexus();
  riseIn([document.querySelector('.limb-pane')], { delay: 260 });
}
