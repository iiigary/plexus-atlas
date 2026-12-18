// 枕下肌群页入口：用户操作 → 改 state → update()。
// 四个主题（结构 / 运动 / 三角与神经 / 临床）可直接进入；每个主题的条目按顺序构成一段导览。
// 信息栏：索引行 + 一个信息框，同一时间只显示一个条目；结构页和三角页的条目在模型上有编号热点。
// 运动页和临床页的演示用时间轴控制：可播放、暂停、拖到任意一帧，结束后停在最后一帧。
// 网址 # 记主题、条目、姿势和时间轴位置，刷新后回到同一处。
import { buildPageSwitch } from '../pages.js';
import { initHelp } from '../help.js';
import { riseIn } from '../motion.js';
import * as scene from './scene.js';
import { TOPICS, topicById, CAMS, REFS, MUSCLES, muscleById, RANGE, DEMOS } from './data.js';
import { NEUTRAL, rotDeg } from './kinematics.js';

const $ = id => document.getElementById(id);
const PREFS_KEY = 'bp-atlas:v1'; // 与 js/store.js 共用：主题在各页面之间保持一致
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const NUM = '①②③④⑤⑥⑦⑧⑨';
const HOT_TOPICS = ['structure', 'triangle'];

let hintDone = null; // 首次提示还在时，收起它的函数
const state = {
  topic: 'structure',
  item: null,       // 当前条目 id
  pose: { ...NEUTRAL },
  layers: {},
  lenFolded: false,
  dark: false,
  present: false,
  infoOpen: false,  // 投影模式下按 I 叠出信息框
  infoFolded: false, // 平时按 I 或点信息框右上角收起，只留条目名
  evidence: false,  // 证据是否展开
  frtPos: false,    // 屈曲旋转试验：阳性示例
};
// 时间轴：name 演示名，t 当前毫秒，playing 是否在播
const tl = { name: null, t: 0, playing: false, last: 0 };
let skullAutoHidden = false;
let tourTimer = 0;

// ---------- 偏好 ----------
function readPrefs() {
  try { return (JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') || {}).prefs || {}; } catch (e) { return {}; }
}
function writePref(k, v) {
  try {
    const all = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') || {};
    all.prefs = { ...(all.prefs || {}), [k]: v };
    localStorage.setItem(PREFS_KEY, JSON.stringify(all));
  } catch (e) { /* 存不了就算了 */ }
}

// ---------- 网址 ----------
function writeHash() {
  const q = new URLSearchParams();
  q.set('t', state.topic);
  if (state.item) q.set('i', state.item);
  for (const k of ['nod', 'rot', 'fhp', 'flex']) if (Math.abs(state.pose[k]) > 1e-3) q.set(k, state.pose[k].toFixed(2));
  if (tl.name && !tl.playing && tl.t > 0) q.set('tl', (tl.t / demoTotal(tl.name)).toFixed(3));
  if (state.frtPos) q.set('pos', '1');
  if (state.present) q.set('present', '1');
  if (state.dark) q.set('theme', 'dark');
  history.replaceState(null, '', '#' + q.toString());
}
function readHash() {
  const q = new URLSearchParams(location.hash.slice(1));
  const pose = { ...NEUTRAL };
  for (const k of Object.keys(pose)) { const v = parseFloat(q.get(k)); if (Number.isFinite(v)) pose[k] = Math.max(k === 'fhp' || k === 'flex' ? 0 : -1, Math.min(1, v)); }
  const t = topicById[q.get('t')] ? q.get('t') : 'structure';
  // 旧链接里的 m（选中的肌肉）也认
  const item = q.get('i') || (muscleById[q.get('m')] ? q.get('m') : null);
  const f = parseFloat(q.get('tl'));
  return {
    topic: t, item, pose, tl: Number.isFinite(f) ? Math.max(0, Math.min(1, f)) : null, pos: q.get('pos') === '1',
    present: q.get('present') === '1', theme: q.get('theme'), fresh: !location.hash,
  };
}

// ---------- 主题与条目 ----------
const topic = () => topicById[state.topic];
const itemOf = id => topic().items.find(c => c.id === id);
const cur = () => (state.item ? itemOf(state.item) : null);

function goTopic(id, { restore } = {}) {
  clearTimeout(tourTimer);
  if (id !== 'structure') hintDone?.();
  const t = topicById[id];
  state.topic = id;
  state.item = null; state.evidence = false;
  state.layers = { ...t.layers };
  skullAutoHidden = false;
  state.pose = { ...NEUTRAL, ...t.pose };
  setDemo(null);
  setCam(t.cam, !restore);
  const c = restore && itemOf(restore.item);
  if (c) {
    state.frtPos = restore.pos;
    select(c.id, { animate: false, play: false });
    if (c.demo && restore.tl != null) seek(restore.tl * demoTotal(c.demo));
    else if (!c.demo) { state.pose = restore.pose; applyPose(); }
  } else {
    if (restore) state.pose = restore.pose;
    update();
  }
  if (!restore || restore.fresh) {
    riseIn(document.querySelectorAll('#index, #info'), { gap: 40 });
    // 运动页进入时选中「点头」并慢放一次；三角页自动走前两条后停下；其他主题停在导语
    // 减少动态效果时不自动播放、不自动往下走
    if (id === 'motion' && !c) select('nod', { play: !reduced() });
    if (t.tour && !c) {
      select(t.items[0].id);
      if (!reduced()) tourTimer = setTimeout(() => { if (state.topic === id && state.item === t.items[0].id) select(t.items[1].id); }, 2600);
    }
  }
}

// 选中一个条目：镜头飞过去，图层、高亮、演示跟着换
function select(id, { animate = true, play = true } = {}) {
  const c = id ? itemOf(id) : null;
  state.item = c ? c.id : null;
  state.evidence = false;
  state.layers = { ...topic().layers, ...(c?.layers || {}) };
  skullAutoHidden = false;
  if (c?.cam) setCam(c.cam, animate);
  else if (!c) setCam(topic().cam, animate);
  scene.setLook({ lengthRef: c?.lengthRef || null, arcs: !!c?.arcs, arcThr: c?.arcs ? RANGE.frtCutoff : 0, skullGhost: !!c?.skullGhost });
  if (c?.demo) {
    setDemo(c.demo);
    if (play) playDemo(true);
  } else {
    setDemo(null);
    state.pose = { ...NEUTRAL, ...topic().pose };
  }
  update();
  if (animate && c) {
    if (c.see === 'gon') scene.play('gon');
    if (c.see === 'triangle') scene.play('tri');
  }
}
function step(d) {
  clearTimeout(tourTimer);
  const items = topic().items, i = items.findIndex(c => c.id === state.item);
  const n = i < 0 ? (d > 0 ? 0 : items.length - 1) : i + d;
  if (n >= 0 && n < items.length) select(items[n].id);
}
// 翻页笔：逐条往下讲，讲完本主题进入下一主题（先停在主题总览）；往回同理
function page(d) {
  const items = topic().items, i = items.findIndex(c => c.id === state.item);
  const ti = TOPICS.findIndex(t => t.id === state.topic);
  if (d > 0) {
    if (i < items.length - 1) step(1);
    else if (TOPICS[ti + 1]) goTopic(TOPICS[ti + 1].id);
  } else if (i > 0) step(-1);
  else if (i === 0) select(null);
  else if (TOPICS[ti - 1]) { goTopic(TOPICS[ti - 1].id); const last = topic().items.at(-1); if (last) select(last.id); }
}
function pick(id) {
  clearTimeout(tourTimer);
  select(id === state.item ? null : id);
}

function setCam(name, animate = true) {
  // 上面观会被颅骨挡住：切过去时自动隐藏颅骨，离开时还原
  if (name === 'top' && state.layers.skull) { state.layers.skull = false; skullAutoHidden = true; }
  else if (name !== 'top' && skullAutoHidden) { state.layers.skull = true; skullAutoHidden = false; }
  state.cam = name;
  scene.setCam(name, animate);
  layoutInfo();
  [...$('camTabs').children].forEach(b => b.classList.toggle('active', b.dataset.cam === name));
}

// ---------- 时间轴 ----------
const demoTotal = name => DEMOS[name].reduce((s, f) => s + f[1], 0);
const limit = () => (tl.name === 'frt' && state.frtPos ? RANGE.frtLimited : 0);
const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
// 时间 t（毫秒）处的姿势与字幕
function frameAt(name, t) {
  let from = { ...NEUTRAL }, acc = 0;
  for (const [p, dur, , say] of DEMOS[name]) {
    const to = { ...NEUTRAL, ...p };
    if (t <= acc + dur) {
      const e = ease(Math.max(0, (t - acc) / dur)), pose = {};
      for (const k of Object.keys(NEUTRAL)) pose[k] = from[k] + (to[k] - from[k]) * e;
      return { pose, say: t > 0 ? say : '' };
    }
    from = to; acc += dur;
  }
  const last = DEMOS[name][DEMOS[name].length - 1];
  return { pose: { ...NEUTRAL, ...last[0] }, say: last[3] };
}
// 转角扇形：到 t 为止左右各转到的最大角度（拖回去时扇形也跟着缩）
function arcsAt(name, t) {
  let r = 0, l = 0;
  for (let k = 0; k <= 80; k++) {
    const d = rotDeg({ ...frameAt(name, (t * k) / 80).pose, limit: limit() });
    if (d > r) r = d;
    if (-d > l) l = -d;
  }
  return [r, l];
}
function setDemo(name) {
  tl.name = name; tl.t = 0; tl.playing = false;
  scene.setArcs(0, 0);
  renderTimeline();
}
function seek(t) {
  if (!tl.name) return;
  tl.t = Math.max(0, Math.min(demoTotal(tl.name), t));
  const f = frameAt(tl.name, tl.t);
  state.pose = f.pose;
  showPhase(phaseText(f.say));
  if (tl.name === 'frt') scene.setArcs(...arcsAt('frt', tl.t));
  applyPose();
  syncTimeline();
}
function playDemo(fromStart = false) {
  if (!tl.name) return;
  if (fromStart || tl.t >= demoTotal(tl.name) - 1) seek(0);
  if (reduced()) { seek(demoTotal(tl.name)); writeHash(); return; } // 减少动态效果：直接停到最后一帧
  tl.playing = true; tl.last = performance.now();
  syncTimeline();
  requestAnimationFrame(tick);
}
// ← →：跳到演示的上一个 / 下一个阶段节点（时间轴上的刻度）
function stepStage(d) {
  if (!tl.name) return;
  let acc = 0;
  const marks = [0, ...DEMOS[tl.name].map(f => (acc += f[1]))];
  const t = d > 0 ? marks.find(m => m > tl.t + 1) : [...marks].reverse().find(m => m < tl.t - 1);
  if (t == null) return;
  pauseDemo();
  seek(t);
  writeHash();
}
function pauseDemo() { if (tl.playing) { tl.playing = false; syncTimeline(); writeHash(); } }
function tick(now) {
  if (!tl.playing) return;
  const dt = Math.min(100, now - tl.last); tl.last = now;
  seek(tl.t + dt);
  if (tl.t >= demoTotal(tl.name)) { tl.playing = false; syncTimeline(); writeHash(); return; }
  requestAnimationFrame(tick);
}
// 阳性示例停在「比较」阶段时，字幕直接说哪一侧受限（哪侧受限是示例设定的）
function phaseText(say) {
  const last = DEMOS.frt[DEMOS.frt.length - 1][3];
  if (tl.name !== 'frt' || !state.frtPos || say !== last) return say;
  const full = Math.round(Math.abs(rotDeg({ flex: 1, rot: -1 }))), lim = Math.round(rotDeg({ flex: 1, rot: 1, limit: RANGE.frtLimited }));
  return `右转比左转少 ${full - lim}°，受限侧在右（示例）`;
}
function showPhase(text) {
  $('phase').textContent = text || '';
  $('phase').classList.toggle('is-hidden', !text);
}
function renderTimeline() {
  const on = !!tl.name;
  $('timeline').classList.toggle('is-hidden', !on);
  $('frtMode').classList.toggle('is-hidden', tl.name !== 'frt');
  if (!on) { showPhase(null); return; }
  const total = demoTotal(tl.name);
  let acc = 0;
  const nodes = [['中立', 0], ...DEMOS[tl.name].map(([, d, node]) => [node, (acc += d)])];
  $('tlNodes').innerHTML = nodes.map(([n, t]) => `<button class="so-tl-node" data-t="${t}" style="left:${(t / total) * 100}%">${n}</button>`).join('');
  $('tlNodes').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { pauseDemo(); seek(+b.dataset.t); writeHash(); }));
  $('tlRange').max = total;
  syncTimeline();
  checkCrowd();
}
// 窄屏放不下所有阶段名时只显示当前阶段名
function checkCrowd() {
  const box = $('tlNodes'), bs = [...box.children];
  box.classList.remove('crowded');
  const r = bs.map(b => b.getBoundingClientRect());
  box.classList.toggle('crowded', r.some((x, i) => i && x.width && x.left < r[i - 1].right + 4));
}
function syncTimeline() {
  if (!tl.name) return;
  $('tlRange').value = tl.t;
  $('tlRange').style.setProperty('--p', `${(tl.t / demoTotal(tl.name)) * 100}%`);
  $('btnPlay').textContent = tl.playing ? '❚❚' : '▶';
  $('btnPlay').setAttribute('aria-label', tl.playing ? '暂停 · 空格' : '播放 · 空格');
  const nb = [...$('tlNodes').querySelectorAll('button')];
  nb.forEach(b => b.classList.toggle('passed', +b.dataset.t <= tl.t + 1));
  const curNode = nb.filter(b => +b.dataset.t <= tl.t + 1).pop();
  nb.forEach(b => b.classList.toggle('cur', b === curNode));
  $('frtMode').querySelectorAll('button').forEach(b => b.classList.toggle('active', (b.dataset.pos === '1') === state.frtPos));
}

function setPose(p) {
  pauseDemo();
  state.pose = { ...NEUTRAL, ...p };
  applyPose();
  writeHash();
}
// 姿势只牵涉 3D、控制条、长度面板和画布读数
function applyPose() {
  scene.setPose({ ...state.pose, limit: limit() });
  syncControls();
  renderLengths();
}

// ---------- 刷新 ----------
function update() {
  const t = topic(), c = cur();
  const hot = HOT_TOPICS.includes(state.topic);
  scene.setLook({
    focus: c?.focus || [], selected: c?.muscle || null, see: c?.see || null, layers: state.layers,
    arteryDim: state.topic === 'motion', ghost: state.topic === 'clinic', dimLeft: state.topic === 'triangle',
    limitR: c?.demo === 'frt' && state.frtPos ? RANGE.frtLimited : 0,
    hots: hot ? t.items.map((x, i) => ({ id: x.id, n: i + 1, hot: x.hot, on: x.id === state.item, title: x.title })) : [],
  });
  applyPose();

  document.body.dataset.topic = state.topic;
  [...$('topicTabs').children].forEach(b => {
    const on = b.dataset.topic === state.topic;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', on);
  });
  // data-for 按主题显示；data-item 再按当前条目（none 表示未选）
  document.querySelectorAll('[data-for]').forEach(el => {
    const items = el.dataset.item?.split(' ');
    const on = el.dataset.for.split(' ').includes(state.topic) && (!items || items.includes(state.item || 'none'));
    el.classList.toggle('is-hidden', !on);
  });
  const ctrl = $('ctrl');
  ctrl.classList.toggle('empty', ![...ctrl.children].some(x => !x.classList.contains('is-hidden')));

  renderIndex();
  renderInfo();
  renderSubtitle();

  $('layerSuperficial').setAttribute('aria-pressed', !!state.layers.superficial);
  $('layerSkull').setAttribute('aria-pressed', !!state.layers.skull);
  for (const [id, k] of [['tgTriangle', 'triangle'], ['tgSubocc', 'subocc'], ['tgGon', 'gon'], ['tgArtery', 'artery']]) $(id).setAttribute('aria-pressed', !!state.layers[k]);
  writeHash();
}

function syncControls() {
  const p = state.pose;
  $('sNod').value = p.nod; $('sRot').value = p.rot; $('sFhp').value = p.fhp;
  const nod = Math.round(Math.abs(p.nod * RANGE.nod)), rot = Math.round(Math.abs(rotDeg({ ...p, limit: limit() })));
  $('oNod').textContent = nod ? `${p.nod < 0 ? '仰' : '低'} ${nod}°` : '0°';
  $('oRot').textContent = rot ? `${p.rot > 0 ? '右' : '左'} ${rot}°` : '0°';
  $('oFhp').textContent = `${Math.round(p.fhp * 100)}%`;
}

// ---------- 长度面板（画布右下角）：行结构不变时只改宽度和数字，横条平滑变化 ----------
const pctOf = r => Math.round((r - 1) * 100);
const SAME = 3; // 小于 3% 算不变，和模型着色一致（scene.js）
const fmt = p => (p === 0 ? '0' : (p > 0 ? '+' : '−') + Math.abs(p)) + '%';
function poseText() {
  const p = state.pose, out = [];
  const nod = Math.round(Math.abs(p.nod * RANGE.nod)), rot = Math.round(Math.abs(rotDeg({ ...p, limit: limit() })));
  if (p.flex > 0.02) out.push(p.flex > 0.98 ? '屈颈' : `屈颈 ${Math.round(p.flex * 100)}%`);
  if (nod) out.push(`${p.nod < 0 ? '仰头' : '低头'} ${nod}°`);
  if (rot) out.push(`${p.rot > 0 ? '右' : '左'}转 ${rot}°`);
  if (p.fhp > 0.02) out.push(`头前伸 ${Math.round(p.fhp * 100)}%`);
  return out.length ? out.join(' · ') : '中立位';
}
function barHTML(side) {
  return `<div class="so-len-bar">${side ? `<span class="so-len-side">${side}</span>` : ''}<div class="so-len-track"><i></i></div><span class="so-len-val"></span></div>`;
}
function setBar(el, p) {
  const w = Math.min(50, Math.abs(p) / 30 * 50);
  el.className = 'so-len-bar ' + (Math.abs(p) < SAME ? 'same' : p < 0 ? 'short' : 'long');
  const i = el.querySelector('i');
  i.style.left = p < 0 ? `${50 - w}%` : '50%';
  i.style.width = `${w}%`;
  el.querySelector('.so-len-val').textContent = fmt(p);
}
let lenShape = '';
function renderLengths() {
  const t = topic(), panel = $('lenPanel'), c = cur();
  const ref = !!c?.lengthRef;
  const moving = Object.values(state.pose).some(v => Math.abs(v) > 1e-3);
  panel.classList.toggle('is-hidden', !t.lengths);
  panel.classList.toggle('idle', !moving && !ref);
  panel.classList.toggle('folded', state.lenFolded);
  $('lenFold').setAttribute('aria-expanded', !state.lenFolded);
  $('lenFold').textContent = state.lenFolded ? '+' : '–';
  layoutInfo();
  if (!t.lengths) return;
  $('lenPose').textContent = ` · ${poseText()}${ref ? '（相对屈颈位）' : ''}`;
  const L = scene.getLengths();
  const rows = MUSCLES.map(m => {
    // 左右网格不完全对称，中立时也差零点几：相差不超过 1% 视为相同，合并成一行
    const rr = L[`${m.id}_r`].ratio, ll = L[`${m.id}_l`].ratio;
    let r = pctOf(rr), l = pctOf(ll);
    if (Math.abs(r - l) <= 1) r = l = pctOf((rr + ll) / 2);
    return { m, r, l, merged: r === l };
  });
  const shape = rows.map(x => (x.merged ? 1 : 2)).join('');
  if (shape !== lenShape) {
    lenShape = shape;
    $('lenRows').innerHTML = rows.map(x => `<div class="so-len-row" data-m="${x.m.id}"><span class="so-len-name">${x.m.name}</span><div class="so-len-bars">${x.merged ? barHTML() : barHTML('右') + barHTML('左')}</div></div>`).join('');
  }
  rows.forEach(x => {
    const row = $('lenRows').querySelector(`[data-m="${x.m.id}"]`);
    row.classList.toggle('sel', (c?.focus || []).includes(x.m.id));
    row.classList.toggle('flat', Math.abs(x.r) < SAME && Math.abs(x.l) < SAME); // 小于 3% 整行灰色
    const bars = row.querySelectorAll('.so-len-bar');
    setBar(bars[0], x.r);
    if (bars[1]) setBar(bars[1], x.l);
  });
}

// ---------- 信息栏 ----------
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const numbered = () => HOT_TOPICS.includes(state.topic);

function renderIndex() {
  const t = topic();
  $('index').classList.toggle('plain', !numbered());
  $('index').innerHTML = t.items.map((x, i) => {
    const name = esc(x.title);
    const n = numbered() ? `<span class="n">${NUM[i]}</span>` : '';
    return `<button class="so-ix${x.id === state.item ? ' on' : ''}" data-id="${x.id}" title="${name} · ${i + 1}">${n}${name}</button>`;
  }).join('');
  $('index').querySelectorAll('button').forEach(b => b.addEventListener('click', () => pick(b.dataset.id)));
  const i = t.items.findIndex(c => c.id === state.item);
  $('btnPrev').disabled = i <= 0;
  $('btnNext').disabled = i >= t.items.length - 1;
  fitTools();
  $('index').querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function renderInfo() {
  const c = cur(), box = $('info');
  box.classList.toggle('empty', !c);
  box.classList.toggle('folded', state.infoFolded);
  const fold = `<button class="so-i-fold" aria-expanded="${!state.infoFolded}" title="${state.infoFolded ? '展开' : '收起'} · I">${state.infoFolded ? '+' : '–'}</button>`;
  const done = () => {
    box.querySelector('.so-i-fold').addEventListener('click', () => { state.infoFolded = !state.infoFolded; renderInfo(); });
    box.querySelector('.so-i-ev')?.addEventListener('click', () => { state.evidence = !state.evidence; renderInfo(); });
    layoutInfo();
  };
  if (!c) {
    // 未选条目：只有一句导语，没有标题行；收起时只留主题名
    box.innerHTML = `<div class="so-i-head so-fold-only"><span class="so-i-title">${esc(topic().label)}</span>${fold}</div><p class="so-lead">${esc(topic().lead)}</p>`;
    if (!state.infoFolded) box.querySelector('.so-lead').before(box.querySelector('.so-i-fold'));
    return done();
  }
  const i = topic().items.indexOf(c), n = numbered() ? NUM[i] + ' ' : '';
  const m = c.muscle ? muscleById[c.muscle] : null;
  // 标题行：左编号和条目名，右拉丁名（只有肌肉有；其他条目留空，不重复顶栏的主题）；下方一条细线
  const head = `<div class="so-i-head"><span class="so-i-title">${n}${esc(c.title)}</span>${m ? `<span class="so-i-sub">${esc(m.en)}</span>` : ''}${fold}</div>`;
  // 本体感觉：三档密度色块图例放在关键数字下面一行
  const legend = c.id === 'proprio'
    ? '<span class="so-sp-key"><i class="sp1"></i>98 <i class="sp2"></i>190 <i class="sp3"></i>242 个/克 · 越深越密</span>' : '';
  const key = c.key ? `<p class="so-i-key"><b class="num">${esc(c.key.v)}</b><span>${esc(c.key.l)}</span>${legend}</p>` : '';
  const pts = m
    ? `<dl class="so-i-dl"><dt><i class="dot o"></i>起点</dt><dd>${esc(m.origin)}</dd><dt><i class="dot i"></i>止点</dt><dd>${esc(m.insertion)}</dd><dt>作用</dt><dd>${esc(m.action)}</dd><dt>支配</dt><dd>${esc(m.nerve)}</dd></dl>`
    : (c.points ? `<div class="so-i-points">${c.points.map(p => `<p>${esc(p)}</p>`).join('')}</div>` : '');
  const meta = (c.tags || []).map(esc);
  if (c.demo === 'frt' && state.frtPos) meta.push('阳性示例：受限侧任意设为右侧');
  if (c.evidence) meta.push(`<button class="so-i-ev" aria-expanded="${state.evidence}">${state.evidence ? '收起证据' : '证据'}</button>`);
  const ev = c.evidence && state.evidence
    ? `<div class="so-i-evidence">${c.evidence.map(p => `<p>${esc(p)}</p>`).join('')}<ul>${c.refs.map(r => `<li>${esc(REFS[r])}</li>`).join('')}</ul></div>`
    : '';
  box.innerHTML = `${head}<p class="so-i-concl">${esc(c.conclusion)}</p>${key}${pts}`
    + `${meta.length ? `<p class="so-i-meta">${meta.join('<span class="sep">·</span>')}</p>` : ''}${ev}`;
  done();
}

// 信息框最高到画布一半，且不盖住长度面板；超出时框内滚动。宽屏时镜头按信息框宽度左移
const wide = matchMedia('(min-width: 901px)');
function layoutInfo() {
  const box = $('info'), vp = document.querySelector('.so-viewport');
  if (!box || !vp) return;
  // 镜头按 1280 宽、可用 810 像素调好；可用宽度更窄时按比例拉远
  // 窄屏画布没有信息框，按 560 像素算
  const fit = (free, ref = 810) => Math.min(1, Math.max(0.5, free / ref));
  if (!wide.matches) { box.style.maxHeight = ''; vp.classList.remove('faded'); scene.setInset(0, fit(vp.clientWidth, 560)); vp.style.setProperty('--so-free-r', '0px'); return; }
  const shown = getComputedStyle(box).display !== 'none', lp = $('lenPanel');
  const lenOn = !lp.classList.contains('is-hidden') && !lp.classList.contains('idle');
  const vr = vp.getBoundingClientRect(), br = box.getBoundingClientRect();
  // 展开证据时最高到画布一半；平时只要不压到长度面板即可
  let max = state.evidence ? vr.height / 2 : vr.height - 24;
  if (!lp.classList.contains('is-hidden')) max = Math.min(max, lp.getBoundingClientRect().top - br.top - 10);
  box.style.maxHeight = `${Math.max(80, Math.floor(max))}px`;
  // 右侧渐隐只在信息框或长度面板显示时出现；镜头把模型主体让到渐隐区左侧（个别机位多让一些）
  const fade = shown || lenOn;
  vp.classList.toggle('faded', fade);
  const fw = parseFloat(getComputedStyle(vp).getPropertyValue('--so-fade-w')) || 0;
  const inset = fade ? Math.round(fw / 2 + (CAMS[state.cam]?.shift || 0)) : 0;
  scene.setInset(inset, fit(vp.clientWidth - (fade ? fw : 0)));
  vp.style.setProperty('--so-free-r', `${fade ? fw : 0}px`); // 字幕、首次提示排在渐隐区左边的空白中间
}

// 投影模式：画布底部的字幕（左关键数字、右结论）和索引行
function renderSubtitle() {
  const c = cur();
  $('subKey').textContent = c?.key ? c.key.v : '';
  $('subText').textContent = c ? c.conclusion : topic().lead;
}

// ---------- 主题、投影 ----------
function setTheme(dark) {
  state.dark = dark;
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  $('btnTheme').textContent = dark ? '浅色主题' : '深色主题';
  writePref('theme', dark ? 'dark' : 'light');
  scene.setTheme();
}
function setPresent(on) {
  state.present = on;
  state.infoOpen = false;
  document.body.classList.toggle('present', on);
  document.body.classList.remove('info-open');
  $('btnPresent').classList.toggle('active', on);
  requestAnimationFrame(() => { fitTools(); layoutInfo(); });
}

// ---------- 工具行：索引行单行不换行；放不下时先把视角收成下拉，再收图层，最后索引行横向滑动 ----------
function fitTools() {
  const ix = $('index'), cam = $('grpCam'), lay = $('grpLayer');
  cam.classList.remove('collapsed', 'open'); lay.classList.remove('collapsed', 'open');
  const over = () => ix.scrollWidth > ix.clientWidth + 1;
  if (over()) cam.classList.add('collapsed');
  if (over()) lay.classList.add('collapsed');
}

// 首次操作提示：只在本次会话第一次进入时、且停在结构页时出现；任何点击、按键、滚轮或 6 秒后淡出，
// 离开结构页时立即收起，本次会话内不再出现
function initHint() {
  let hintSeen = false;
  try { hintSeen = sessionStorage.getItem('so-hint') === '1'; } catch {}
  if (!hintSeen && state.topic === 'structure') {
    $('hint').classList.remove('is-hidden');
    const evs = ['pointerdown', 'keydown', 'wheel'];
    let timer = 0;
    const done = () => {
      try { sessionStorage.setItem('so-hint', '1'); } catch {}
      clearTimeout(timer);
      evs.forEach(t => document.removeEventListener(t, done, true));
      hintDone = null;
      const el = $('hint');
      if (!el) return;
      el.classList.add('out');
      setTimeout(() => el.remove(), reduced() ? 0 : 450);
    };
    evs.forEach(t => document.addEventListener(t, done, { capture: true, passive: true }));
    timer = setTimeout(done, 6000);
    hintDone = done;
  } else $('hint').remove();
}

// ---------- 事件 ----------
function bind() {
  TOPICS.forEach((t, i) => {
    const b = document.createElement('button');
    b.className = 'so-topic';
    b.role = 'tab';
    b.dataset.topic = t.id;
    b.innerHTML = `<span class="num">${i + 1}</span>`;
    b.append(t.label);
    b.addEventListener('click', () => { if (state.topic !== t.id) goTopic(t.id); });
    $('topicTabs').appendChild(b);
  });
  Object.entries(CAMS).filter(([, c]) => !c.hidden).forEach(([name, c]) => {
    const b = document.createElement('button');
    b.className = 'so-txt';
    b.dataset.cam = name;
    b.textContent = c.label;
    b.addEventListener('click', () => { setCam(name); update(); });
    $('camTabs').appendChild(b);
  });

  const slider = (id, k) => $(id).addEventListener('input', e => setPose({ ...state.pose, [k]: parseFloat(e.target.value) }));
  slider('sNod', 'nod'); slider('sRot', 'rot'); slider('sFhp', 'fhp');
  $('btnNeutral').addEventListener('click', () => { if (tl.name) { pauseDemo(); seek(0); writeHash(); } else setPose(NEUTRAL); });
  $('btnPlay').addEventListener('click', () => (tl.playing ? pauseDemo() : playDemo()));
  $('tlRange').addEventListener('input', e => { tl.playing = false; seek(parseFloat(e.target.value)); });
  $('tlRange').addEventListener('change', writeHash);
  $('frtMode').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    state.frtPos = b.dataset.pos === '1';
    update();
    playDemo(true);
    writeHash();
  }));
  // 帮助浮层（共用模块）：按键说明与下面的 keydown 保持一致
  initHelp({
    button: $('btnHelp'),
    keys: [
      ['拖动 / 滚轮', '旋转 / 缩放'],
      ['点编号或模型', '看详情'],
      ['<kbd>↑</kbd> <kbd>↓</kbd>', '上一条 / 下一条'],
      ['<kbd>←</kbd> <kbd>→</kbd>', '演示的上一阶段 / 下一阶段'],
      ['<kbd>Shift</kbd> + <kbd>←</kbd> <kbd>→</kbd>', '切换主题'],
      ['翻页笔', '逐条讲解，讲完一个主题进入下一个'],
      ['<kbd>1</kbd>–<kbd>9</kbd>', '跳到对应编号'],
      ['<kbd>空格</kbd>', '播放 / 暂停'],
      ['<kbd>P</kbd>', '投影模式'],
      ['<kbd>I</kbd>', '显示 / 收起信息框'],
      ['<kbd>?</kbd>', '打开 / 关闭帮助'],
      ['<kbd>Esc</kbd>', '取消选中'],
    ],
    sources: [
      '仅供学习。模型来源：<a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html" target="_blank" rel="noopener">BodyParts3D</a> © DBCLS，CC BY 4.0，有修改',
      '枕下神经、枕大神经为补画，位置示意；运动只画主运动',
    ],
  });
  // 工具行收起后的「视角 ▾」「图层 ▾」下拉
  document.querySelectorAll('.so-dd-btn').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    const g = b.parentElement, open = !g.classList.contains('open');
    document.querySelectorAll('.so-grp.open').forEach(x => x.classList.remove('open'));
    g.classList.toggle('open', open);
  }));
  document.addEventListener('click', () => { document.querySelectorAll('.so-grp.open').forEach(x => x.classList.remove('open')); });
  new ResizeObserver(() => { fitTools(); layoutInfo(); }).observe(document.querySelector('.so-toolrow'));
  new ResizeObserver(() => layoutInfo()).observe(document.querySelector('.so-viewport'));
  $('btnPrev').addEventListener('click', () => step(-1));
  $('btnNext').addEventListener('click', () => step(1));
  const layer = (id, k) => $(id).addEventListener('click', () => { state.layers[k] = !state.layers[k]; if (k === 'skull') skullAutoHidden = false; update(); });
  layer('layerSuperficial', 'superficial'); layer('layerSkull', 'skull');
  layer('tgTriangle', 'triangle'); layer('tgSubocc', 'subocc'); layer('tgGon', 'gon'); layer('tgArtery', 'artery');
  $('lenFold').addEventListener('click', () => { state.lenFolded = !state.lenFolded; renderLengths(); });
  $('btnTheme').addEventListener('click', () => setTheme(!state.dark));
  $('btnPresent').addEventListener('click', () => { setPresent(!state.present); writeHash(); });
  $('btnReset').addEventListener('click', () => goTopic('structure'));
  // 窄屏时长度面板和信息框依次排到画布下方（长度面板在上），不压在模型上
  const placeLen = () => {
    const vp = document.querySelector('.so-viewport');
    if (wide.matches) vp.append($('info'), $('lenPanel'));
    else vp.after($('lenPanel'), $('info'));
    renderLengths();
    layoutInfo();
  };
  wide.addEventListener('change', placeLen);
  placeLen();
  new ResizeObserver(() => checkCrowd()).observe($('tlNodes'));

  document.addEventListener('keydown', e => {
    if (e.target.closest?.('input:not([type=range]), textarea')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    // 焦点在滑杆或时间轴上时，方向键只调滑杆，不切主题或条目
    if (e.target.matches?.('input[type=range]') && /^(Arrow|Page|Home|End)/.test(e.key)) return;
    const i = TOPICS.findIndex(t => t.id === state.topic);
    const k = e.key;
    // 全站键位（docs/design-principles.md）：↑ ↓ 上一条、下一条；← → 当前条目内的同级切换（演示的阶段）；
    // Shift + ← → 切换主题；翻页笔（PageUp / PageDown）逐条讲解；数字键跳到对应编号
    if (e.shiftKey && (k === 'ArrowRight' || k === 'ArrowLeft')) {
      e.preventDefault();
      const j = i + (k === 'ArrowRight' ? 1 : -1);
      if (TOPICS[j]) goTopic(TOPICS[j].id);
    }
    else if (k === 'ArrowRight' || k === 'ArrowLeft') { if (tl.name) { e.preventDefault(); stepStage(k === 'ArrowRight' ? 1 : -1); } }
    else if (k === 'PageDown' || k === 'PageUp') { e.preventDefault(); page(k === 'PageDown' ? 1 : -1); }
    else if (k === 'ArrowDown') { e.preventDefault(); step(1); }
    else if (k === 'ArrowUp') { e.preventDefault(); step(-1); }
    else if (/^[1-9]$/.test(k)) { const x = topic().items[+k - 1]; if (x) pick(x.id); }
    else if (k === 'Escape') select(null);
    else if (k === 'p' || k === 'P') { setPresent(!state.present); writeHash(); }
    else if (k === 'i' || k === 'I') {
      // 投影模式：叠出 / 收起信息框；平时：信息框收起 / 展开
      if (state.present) { state.infoOpen = !state.infoOpen; document.body.classList.toggle('info-open', state.infoOpen); layoutInfo(); }
      else { state.infoFolded = !state.infoFolded; renderInfo(); }
    }
    else if (k === ' ' && !e.target.closest?.('button')) {
      e.preventDefault();
      if (tl.name) (tl.playing ? pauseDemo() : playDemo());
    }
  });
}

async function init() {
  buildPageSwitch(document.querySelector('.brand'), 'suboccipital');
  const h = readHash();
  setTheme(h.theme ? h.theme === 'dark' : readPrefs().theme === 'dark');
  setPresent(h.present);
  bind();
  const ok = await scene.init(document.querySelector('.so-stage'), {
    // 只有结构页能在模型上点肌肉；其他页靠编号热点和索引行
    pick: key => { if (state.topic === 'structure' && key) pick(key.slice(0, -2)); },
    hot: id => pick(id),
    hover: () => {},
    camMoved: () => { [...$('camTabs').children].forEach(b => b.classList.remove('active')); },
  });
  if (!ok) $('ctrl').classList.add('is-hidden');
  scene.setTheme();
  goTopic(h.topic, { restore: h });
  initHint();
  // 手动改网址 # 或粘贴链接时跳过去（本页自己写网址用 replaceState，不触发这个事件）
  addEventListener('hashchange', () => {
    const n = readHash();
    if (n.present !== state.present) setPresent(n.present);
    if (n.theme && (n.theme === 'dark') !== state.dark) setTheme(n.theme === 'dark');
    goTopic(n.topic, { restore: { ...n, fresh: false } });
  });
  fitTools();
}

init();
