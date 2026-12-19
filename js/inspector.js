// 信息框（检查器，右列肢体图下方）：标题、一句结论（summary.js）、关键数字、证据，
// 下面是当前结构或损伤的文字说明、查体卡片，按页签一次显示一节；投影模式的字幕；肢体图摘要用的一句话损伤摘要。
// 文字全部取自模型和当前图谱数据包（js/atlases/）里的现有内容，不另写一份事实。
import { PlexusModel, nodeMap, SPATIAL, STAGE_NAMES, LESIONS, CLINICAL, META, LESION_SUMMARY, NODE_SUMMARY, REFS } from './atlas.js';
import { state } from './state.js';
import { store } from './store.js';
import { riseIn } from './motion.js';

const $ = id => document.getElementById(id);
const label = id => nodeMap[id].label;
const names = ids => ids.map(id => PlexusModel.zone(id).name).join('、');

// 损伤受累范围的文字：运动 / 感觉（含皮节）/ 保留
export function lesionSummary(ctx) {
  const by = (kind, sev) => [...ctx.severity].filter(([id, s]) => PlexusModel.zone(id).kind === kind && s === sev).map(([id]) => id);
  const part = (full, partial) => [full.length ? `完全：${names(full)}` : '', partial.length ? `部分：${names(partial)}` : ''].filter(Boolean).join('；') || '无';
  const sensory = part(by('cutaneous', 'full'), by('cutaneous', 'partial'));
  const derm = by('dermatome', 'full');
  return {
    motor: part(by('motor', 'full'), by('motor', 'partial')),
    sensory: sensory + (derm.length ? `。皮节：${names(derm)}` : ''),
    spared: ctx.spared.length ? names(ctx.spared) : '',
  };
}

// 同一损伤类别内切换部位时，记住上一个部位的受累范围，用来说明「变了什么」
let lesionCur = null, lesionPrev = null;
function trackLesion(ctx) {
  if (!state.lesionKey || !ctx || state.quizMode) { lesionCur = lesionPrev = null; return; }
  if (lesionCur && lesionCur.key === ctx.key && lesionCur.level === ctx.level) return;
  lesionPrev = lesionCur && lesionCur.key === ctx.key ? lesionCur : null;
  lesionCur = { key: ctx.key, level: ctx.level, levelName: ctx.levelName, severity: ctx.severity };
}

// 当前损伤的一句话摘要，供肢体图下方显示：部位、体征、原因、与上一个部位相比的变化
export function lesionDigest(ctx) {
  const out = { site: '', sign: '', why: '', diff: '' };
  if (state.lesionKey) {
    const L = LESIONS[state.lesionKey];
    out.site = `${L.title} · ${ctx.levelName}`;
    // 体征是这个部位的结果，取临床说明的第一句
    out.sign = L.levels[ctx.level].clinical.split('。')[0] + '。';
  } else {
    out.site = `切断：${ctx.levelName}`;
  }
  const marked = [...ctx.marked];
  if (ctx.involvesSubbranch) {
    const parents = [...new Set(marked.filter(id => id in PlexusModel.SUBBRANCH_PLANE).map(id => label(PlexusModel.parentsOf(id)[0])))];
    out.why = `只伤到分支，${parents.join('、')}主干和它的其余分支照常工作。`;
  } else if (ctx.spared.length) {
    out.why = '「保留」的分支在损伤平面的近端已经从主干分出，所以不受影响。';
  } else if (ctx.preganglionic) {
    out.why = META.rootWhy;
  } else if ([...ctx.severity.values()].includes('partial')) {
    out.why = '「部分」= 这块肌肉或皮区还有别的节段或神经供应，只断了其中一部分。';
  }
  if (state.lesionKey && lesionPrev && lesionCur && lesionCur.level === ctx.level) {
    const a = lesionPrev.severity, b = ctx.severity;
    const gone = [...a.keys()].filter(id => !b.has(id) && !id.startsWith('d_'));
    const added = [...b.keys()].filter(id => !a.has(id) && !id.startsWith('d_'));
    const changed = [...b.keys()].filter(id => a.has(id) && a.get(id) !== b.get(id));
    const parts = [
      gone.length ? `不再受累 ${names(gone)}` : '',
      added.length ? `新增受累 ${names(added)}` : '',
      changed.length ? `程度改变 ${names(changed)}` : '',
    ].filter(Boolean);
    out.diff = `较「${lesionPrev.levelName}」：${parts.length ? parts.join('；') : '肌肉与皮区的受累范围相同'}。`;
  }
  return out;
}

function renderClinicalCard(id) {
  const card = CLINICAL[id];
  $('dCard').classList.toggle('is-hidden', !card);
  if (!card) return;
  const rows = [['试验', card.tests], ['体征', card.signs], ['口诀', card.mnemonic && [card.mnemonic]], ['病因', card.causes]];
  $('dCardBody').innerHTML = rows.filter(([, v]) => v && v.length)
    .map(([k, v]) => `<dt>${k}</dt><dd>${v.map(x => `<span>${x}</span>`).join('')}</dd>`).join('');
}

function setText(f) {
  for (const [id, text] of Object.entries(f)) $(id).textContent = text;
}

// 一句结论、关键数字、证据。没有 summary 的（总览、手动切断）只显示 fallback 一句
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let refs = [];
function renderSummary(sum, fallback) {
  gist = sum?.gist || fallback || '';
  // 只有节段（C5–C8、L4、S1 这类）加粗，其余常规粗细
  $('dGist').innerHTML = esc(gist).replace(/\b[CTLS]\d(?:\s*[–-]\s*[CTLS]?\d)?\b/g, '<b>$&</b>');
  $('dKey').innerHTML = sum?.key ? `<b>${esc(sum.key.v)}</b><span>${esc(sum.key.l)}</span>` : '';
  refs = (sum?.refs || []).filter(r => REFS[r]);
  $('btnEvidence').classList.toggle('is-hidden', !refs.length);
  $('dEvidence').innerHTML = refs.length
    ? `<h3>证据</h3><ul>${refs.map(r => `<li>${esc(REFS[r])}</li>`).join('')}</ul>` : '';
}

function renderLesion(ctx) {
  const tags = $('dTags');
  const plexusTags = !ctx.isNerve ? META.plexusTags(ctx).map(t => `<span class="tag">${t}</span>`).join('') : '';
  if (state.lesionKey) {
    const L = LESIONS[state.lesionKey];
    const T = L.levels[ctx.level];
    // 部位已在部位条和节段说明里，这里只留判断性的标签（如节前/节后、Horner 征）
    tags.innerHTML = plexusTags;
    // 标题同时写出类别和部位，如「桡神经损伤 · 骨间后神经」
    setText({ dTitle: `${L.title} · ${ctx.levelName}`, dSub: L.sub, dSegments: T.segments, dMotor: T.motor, dSensory: T.sensory, dClinical: T.clinical, dSpatial: L.spatial });
    renderSummary(LESION_SUMMARY[state.lesionKey]?.[ctx.level], T.segments);
  } else {
    const cuts = [...ctx.marked];
    const s = lesionSummary(ctx);
    const notes = META.cutNotes(ctx);
    if (ctx.spared.length) notes.push(`同一神经上未受累的分支：${s.spared}。`);
    if (!notes.length) notes.push(META.cutNotesNone);
    // 切断点已在标题和节段里列出，标签只留判断性信息
    tags.innerHTML = (ctx.isCut && state.quizMode ? '<span class="tag lesion">答案演示</span>' : '') + plexusTags;
    setText({
      dTitle: `切断：${ctx.levelName}`,
      dSub: cuts.map(id => nodeMap[id].en).join(' + '),
      dSegments: cuts.map(id => `${label(id)}（${PlexusModel.segLabel(id)}）`).join('；'),
      dMotor: s.motor, dSensory: s.sensory, dClinical: notes.join(''),
      dSpatial: SPATIAL[cuts[cuts.length - 1]],
    });
    renderSummary(null, $('dSegments').textContent);
    $('dSegments').textContent = '';
  }
  renderClinicalCard([...ctx.marked][0]);
}

function renderOverview() {
  $('dTags').innerHTML = '';
  setText(META.overview);
  $('dCard').classList.add('is-hidden');
  renderSummary(null, META.overview.dSegments);
  $('dSegments').textContent = '';
}

function renderNode(id) {
  const n = nodeMap[id];
  $('dTags').innerHTML = `<span class="tag">${STAGE_NAMES[n.stage]}</span><span class="tag">${PlexusModel.segLabel(n.id)}</span>`;
  const minor = PlexusModel.minorLabel(n.id);
  setText({
    dTitle: n.label, dSub: n.en,
    dSegments: minor ? `${minor} 为部分/变异参与，通路图中以虚线表示。` : '',
    dMotor: n.motor, dSensory: n.sensory, dClinical: n.clinical, dSpatial: SPATIAL[n.id],
  });
  renderSummary(NODE_SUMMARY[n.id], `${STAGE_NAMES[n.stage]} · ${PlexusModel.segLabel(n.id)}`);
  renderClinicalCard(n.id);
}

// 字幕（投影模式下信息框收起时）用的一句话，与信息框首行相同
let gist = '';

export function renderInspector(ctx) {
  trackLesion(ctx);
  $('info').classList.toggle('is-lesion', !!(ctx && ctx.isLesion));
  if (ctx && ctx.isLesion) renderLesion(ctx);
  else if (state.selectedId) renderNode(state.selectedId);
  else renderOverview();
  $('caption').innerHTML = '';
  $('caption').append(Object.assign(document.createElement('b'), { textContent: $('dTitle').textContent }), gist);
  animateIfChanged();
}

// 页签：一次显示一节。「受累 / 支配」一节就是肢体图的摘要（limb.js 写进 #limbSummary），
// 所以要在肢体图刷新之后再算哪些页签有内容（app.js 的 updateUI 最后调用）
const PANES = ['sum', 'pos', 'func', 'clin', 'exam', 'ev'];
let infoTab = 'sum';
const paneEl = k => document.querySelector(`.info-pane[data-pane="${k}"]`);
const hasContent = k => k === 'ev' ? refs.length > 0
  : k === 'exam' ? !$('dCard').classList.contains('is-hidden')
  : k === 'sum' ? $('limbSummary').childElementCount > 0
  : [...paneEl(k).querySelectorAll('p')].some(p => p.textContent.trim());

export function syncInfo() {
  const lesion = !!state.lesionKey || state.cuts.size > 0;
  document.querySelector('.info-tab[data-tab="sum"]').textContent = state.quizMode ? '作答' : lesion ? '受累' : '支配';
  const avail = PANES.filter(hasContent);
  // 「证据」页签只在有出处时出现；换了对象、没有证据时回到第一节
  const cur = avail.includes(infoTab) ? infoTab : avail.find(k => k !== 'ev');
  document.querySelectorAll('.info-tab[data-tab]').forEach(b => {
    b.classList.toggle('is-hidden', !avail.includes(b.dataset.tab));
    b.classList.toggle('active', b.dataset.tab === cur);
    b.setAttribute('aria-selected', b.dataset.tab === cur);
  });
  PANES.forEach(k => paneEl(k).classList.toggle('on', k === cur));
  // 收起：平时默认展开；投影模式和自测默认收起（字幕和题目已经占了注意力），三种场合各记各的
  const open = infoOpen();
  // 看结构时各节都只有两三行，不用页签，全部列出；损伤和自测内容多，保留页签
  const flat = open && !lesion && !state.quizMode;
  $('info').classList.toggle('flat', flat);
  PANES.forEach(k => paneEl(k).classList.toggle('flat-on', flat && avail.includes(k)));
  $('info').classList.toggle('collapsed', !open);
  $('btnDock').textContent = open ? '收起' : '详情 ▴';
  $('btnDock').setAttribute('aria-expanded', open);
  document.body.classList.toggle('info-collapsed', !open);
}

export function setInfoTab(k) { infoTab = k; syncInfo(); }

const infoOpen = () => state.quizMode ? state.quizDock : state.present ? state.presentInfo : state.dock;

export function toggleDock() {
  if (state.quizMode) state.quizDock = !state.quizDock;
  else if (state.present) state.presentInfo = !state.presentInfo;
  else { state.dock = !state.dock; store.setPref('dock', state.dock); }
  syncInfo();
}

// 信息框换了对象（而不是同一对象的重绘）时淡入
let shownSig = null;
function animateIfChanged() {
  const sig = ['dTitle', 'dSub', 'dGist', 'dMotor'].map(id => $(id).textContent).join('|');
  if (shownSig !== null && sig !== shownSig) riseIn([$('info')]);
  shownSig = sig;
}
