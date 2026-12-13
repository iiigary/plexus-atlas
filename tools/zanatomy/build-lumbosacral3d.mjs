#!/usr/bin/env node
// 生成腰骶丛「3D 解剖」视图的走行数据：把 Z-Anatomy 的腰骶丛 / 下肢神经与动脉中心线、腰椎网格，
// 配准到右下肢 BodyParts3D 网格（assets/lower-limb）的坐标里，再按本页的节点与连线拆分。
//
// 输入（先运行 curves.py 和 align.mjs 的 lumbosacral 配置，见 tools/zanatomy/README.md）：
//   raw/z-anatomy/lumbosacral/curves.json  神经、动脉的 Bezier 中心线
//   raw/z-anatomy/lumbosacral/bones.json   腰椎、骶骨、下肢骨网格
//   raw/z-anatomy/lumbosacral/align.json   Z-Anatomy → 应用坐标的相似变换（主变换 + 小腿、足各一个）
// 输出：
//   assets/lumbosacral-plexus/plexus3d.json      格式同 assets/plexus/plexus3d.json
//   assets/lumbosacral-plexus/meshes.{json,bin}  T12–L3 椎骨（L4、L5、骶骨已在 assets/lower-limb 里）
// 用法：node tools/zanatomy/build-lumbosacral3d.mjs
//
// Z-Anatomy 的腰骶丛只有周围神经的走行是可用的；丛内部分有三类问题，这里按解剖关系补画，
// 补画的节点和连线列在输出的 drawn 里，界面上悬停时会说明：
//   - 各神经的根支和节段对不上（如股神经的主干从 L1 出口发出），所以「根 → 神经」的连线全部补画，
//     神经自身走行从「最低一条组成根的出口以下 1.5 cm」开始（见 JOIN_DROP）；
//   - 没有腰骶干、臀下神经、腰大肌肌支这三个对象：腰骶干用 Z-Anatomy 坐骨神经的盆内段，
//     臀下神经、腰大肌肌支按肌肉网格的位置补画；
//   - 根的出口只有一小段（硬膜囊 → 椎间孔），节段按出口对应的椎间盘确定（见 ROOT_EXITS）。
//
// 数据：Z-Anatomy（CC BY-SA 4.0），派生自 BodyParts3D（© DBCLS，CC BY 4.0）。输出同样按 CC BY-SA 4.0 发布。
import fs from 'node:fs';
import path from 'node:path';
import { PlexusModel } from '../../js/atlases/lumbosacral/index.js';
import {
  add, sub, mul, unit, dist, lerp, smooth, len, at, slice, tangent, cat, nearestOn, route, simplify,
  similarity, curveReader, writeMeshPack,
} from './lib.mjs';

const RAW = 'raw/z-anatomy/lumbosacral', OUT = 'assets/lumbosacral-plexus';
const ZA = JSON.parse(fs.readFileSync(`${RAW}/curves.json`, 'utf8')).curves;
const ZB = JSON.parse(fs.readFileSync(`${RAW}/bones.json`, 'utf8'));
const AL = JSON.parse(fs.readFileSync(`${RAW}/align.json`, 'utf8'));

// ---------- 坐标 ----------
// 两套数据的膝、踝姿势不同（align.mjs：只用主变换时胫骨差 3.5 cm、距骨差 5.4 cm），
// 小腿、足各用一个变换，在膝（Z-Anatomy 高度 41–47 cm，股骨下端 43.0、胫骨上端 43.3）和
// 踝（5–9 cm，胫骨下端 7.5、距骨 5.0–8.5）附近线性过渡
const M = similarity(AL), LEG = similarity(AL.segments.leg), FOOT = similarity(AL.segments.foot);
const toMesh = p => {
  const wLeg = 1 - smooth(41, 47, p[1]), wFoot = 1 - smooth(5, 9, p[1]);
  return lerp(lerp(M(p), LEG(p), wLeg), FOOT(p), wFoot);
};
// 数据坐标：右下肢外侧为 +X（同臂丛；view3d 渲染时把 x 取反）
const toData = p => { const m = toMesh(p); return [-m[0], m[1], m[2]]; };
const { sampleSpline, main, rest, all } = curveReader(ZA, toData);

// ---------- 根 ----------
// Z-Anatomy 的前根 / 马尾分支从硬膜囊走到椎间孔，末端按高度依次对应 T12–S4（10 个出口）。
// 与 Z-Anatomy 椎体上下缘（bones.json）对照：出口 110.1、106.8、103.5、100.3、98.3 cm 分别在
// L1/L2（110.0）、L2/L3（106.5–106.8）、L3/L4（102.9–103.3）、L4/L5（99.6–99.7）椎间盘和 L5 下缘附近，
// 即 L1–L5 各从其下方的椎间孔穿出；113.2 在 T12/L1 椎间盘，是 T12。S1–S4 依次在骶管内向下。
// 每条是 [对象名, 该对象里样条的起点（Z-Anatomy 坐标，cm）]
const ROOT_EXITS = {
  l1: ['Anterior root of spinal nerve', [-0.3, 111.0, -3.0]],
  l2: ['Anterior root of spinal nerve', [-0.1, 108.0, -2.4]],
  l3: ['Cauda equina', [-0.2, 104.9, -2.3]],
  l4: ['Cauda equina', [-0.2, 102.0, -2.4]],
  l5: ['Cauda equina', [-0.2, 99.2, -2.9]],
  s1: ['Cauda equina', [-0.2, 95.6, -4.7]],
  s2: ['Cauda equina', [-0.2, 93.8, -6.0]],
  s3: ['Cauda equina', [-0.2, 92.0, -7.6]],
  s4: ['Cauda equina', [-0.2, 90.0, -8.3]],
};
function rootStub(name, z0) {
  const s = ZA[name].splines.find(sp => sp.pts.length > 1 && dist(sp.pts[0], z0) < 0.15);
  if (!s) throw new Error(`没有找到根的出口：${name} ${z0}`);
  let p = sampleSpline(s);
  // S1 在 Z-Anatomy 里分两段（骶管内 → 骶前孔），接上第二段
  const next = ZA[name].splines.find(sp => sp.pts.length > 1 && dist(toData(sp.pts[0]), p.at(-1)) < 0.05);
  if (next) p = cat(p, sampleSpline(next));
  return p;
}

const N = {}, E = {}, drawnNodes = new Set(), drawnEdges = new Set(), adjusted = new Set();
const node = (id, o) => { N[id] = { extras: [], ...o }; N[id].full = o.full || o.course || [o.anchor]; };
for (const id of PlexusModel.ROOTS) {
  const p = rootStub(...ROOT_EXITS[id]);
  node(id, { anchor: p.at(-1), course: p });
}
// 根的走行末端朝外下方；补画的连线从这里出发
const rootDir = id => tangent(N[id].course, len(N[id].course));

// ---------- 神经的起点 ----------
// 神经自身走行从「最低一条组成根的出口以下 JOIN_DROP」开始，之上的部分由「根 → 神经」的连线代替
const JOIN_DROP = 1.5;
function arcAtY(p, y) {
  for (let i = 1; i < p.length; i++) {
    if (p[i][1] <= y) {
      const t = (p[i - 1][1] - y) / ((p[i - 1][1] - p[i][1]) || 1);
      const c = nearestOn(p, lerp(p[i - 1], p[i], t));
      return c.s;
    }
  }
  throw new Error(`走行没有到达 y=${y}`);
}
function joinY(id) {
  const roots = PlexusModel.LINKS.filter(([, b]) => b === id).map(([a]) => a).filter(a => PlexusModel.ROOTS.includes(a));
  return Math.min(...roots.map(r => N[r].anchor[1])) - JOIN_DROP;
}
// 神经：走行 = Z-Anatomy 主干从 sJ 往远端；锚点在走行起点
function nerve(id, p, sJ, extras = []) {
  node(id, { anchor: at(p, sJ), course: slice(p, sJ, len(p)), extras, full: p });
}
// 根 → 神经的补画连线
function rootEdge(root, id, to = N[id].anchor, dir = tangent(N[id].course, 0)) {
  E[`${root}>${id}`] = route([N[root].anchor, to], rootDir(root), dir);
  drawnEdges.add(`${root}>${id}`);
}

// 腰丛 ----------
for (const [id, name, ex] of [
  ['iliohypogastric', 'Iliohypogastric nerve', []],
  ['ilioinguinal', 'Ilio-inguinal nerve', []],
  ['genitofemoral', 'Genitofemoral nerve', ['Genital branch of genitofemoral nerve', 'Femoral branch of genitofemoral nerve']],
  ['lfcn', 'Lateral femoral cutaneous nerve', null],
  ['femoral', 'Femoral nerve', ['Anterior cutaneous branches of femoral nerve']],
  ['obturator', 'Obturator nerve', ['Anterior branch of obturator nerve', 'Posterior branch of obturator nerve']],
]) {
  const p = main(name);
  // 股外侧皮神经的另两条样条是它在大腿的分支；其余神经的「其余样条」都是 Z-Anatomy 的根支，不用
  nerve(id, p, arcAtY(p, joinY(id)), ex ? all(...ex) : rest(name));
}
for (const [a, b] of PlexusModel.LINKS) if (PlexusModel.ROOTS.includes(a) && N[b]) rootEdge(a, b);

// 腰大肌肌支：Z-Anatomy 没有。从 L1–L3 根的出口汇合后进入腰大肌，锚点在 L2 出口外侧、
// 腰大肌网格（assets/lower-limb 的 right psoas major）表面方向 2 cm 处，走行再伸入肌腹 2 cm
const LL = JSON.parse(fs.readFileSync('assets/lower-limb/meshes.json', 'utf8'));
const cOf = key => { const c = LL.parts.find(p => p.key === key).c; return [-c[0], c[1], c[2]]; };
{
  const r2 = N.l2.anchor, toward = unit(sub(cOf('right psoas major'), r2));
  const a = add(r2, mul(unit([toward[0], 0, toward[2]]), 2));
  const b = add(a, mul(unit([toward[0], -0.6, toward[2]]), 2));
  node('psoas_n', { anchor: a, course: route([a, b]) });
  for (const r of ['l1', 'l2', 'l3']) rootEdge(r, 'psoas_n', a, unit(sub(b, a)));
  drawnNodes.add('psoas_n');
}

// 股神经 → 隐神经：Z-Anatomy 的隐神经从股神经在腹股沟以下的分支点发出，膝以下分三段，最长一段接上
{
  const sa = [main('Saphenous nerve'), ...rest('Saphenous nerve')];
  const leg = sa.slice(1).filter(p => dist(p[0], sa[0].at(-1)) < 0.05).reduce((x, y) => (len(y) > len(x) ? y : x));
  const p = cat(sa[0], leg);
  const near = nearestOn(N.femoral.course, p[0]);
  const q = near.d > 0.05 ? cat([near.q], p) : [near.q, ...p.slice(1)];
  const s = Math.min(1.2, len(q) / 3);
  node('saphenous', {
    anchor: at(q, s), course: slice(q, s, len(q)), full: q,
    extras: [...sa.slice(1).filter(x => x !== leg), ...all('Infrapatellar branch of saphenous nerve', 'Medial crural cutaneous branches of saphenous nerve')],
  });
  E['femoral>saphenous'] = slice(q, 0, s);
}

// 骶丛 ----------
// 腰骶干：用 Z-Anatomy 坐骨神经主干的盆内段（L5 出口旁 → 坐骨神经起点以上 2 cm）。
// 这一段在 Z-Anatomy 里是坐骨神经的起始部，位置正是腰骶干越过骶骨翼、下行加入骶丛的路线
const sciZA = main('Sciatic nerve');
const sSc = arcAtY(sciZA, joinY('sciatic'));
const lsTrunk = slice(sciZA, 0, sSc - 2);
node('ls_trunk', { anchor: at(lsTrunk, len(lsTrunk) / 2), course: lsTrunk });
adjusted.add('ls_trunk');
for (const r of ['l4', 'l5']) rootEdge(r, 'ls_trunk', lsTrunk[0], tangent(lsTrunk, 0));
nerve('sciatic', sciZA, sSc);
E['ls_trunk>sciatic'] = slice(sciZA, sSc - 2, sSc);
for (const r of ['s1', 's2', 's3']) rootEdge(r, 'sciatic');

// 臀上神经：Z-Anatomy 的主干从腰骶干旁出发、经梨状肌上方外行；走行从起点 2 cm 处开始
{
  const p = main('Superior gluteal nerve');
  nerve('sup_gluteal', p, 2, rest('Superior gluteal nerve'));
  const n = nearestOn(lsTrunk, p[0]);
  E['ls_trunk>sup_gluteal'] = route([n.q, N.sup_gluteal.anchor], tangent(lsTrunk, n.s), tangent(N.sup_gluteal.course, 0));
  drawnEdges.add('ls_trunk>sup_gluteal');
  rootEdge('s1', 'sup_gluteal');
}

// 臀下神经：Z-Anatomy 没有。与坐骨神经一起经梨状肌下方出骨盆，随即进入臀大肌深面：
// 锚点在坐骨神经走行起点后方 1.5 cm，走行朝臀大肌网格质心方向伸出 6 cm
{
  const s0 = N.sciatic.anchor, gm = cOf('right gluteus maximus');
  const a = add(s0, [0, -0.5, -1.5]);
  const d = unit(sub(gm, a));
  const b = add(a, mul(d, 3)), c = add(a, mul(d, 6));
  node('inf_gluteal', { anchor: a, course: route([a, b, c], unit([0, -0.3, -1]), d) });
  drawnNodes.add('inf_gluteal');
  const n = nearestOn(lsTrunk, a);
  E['ls_trunk>inf_gluteal'] = route([n.q, a], tangent(lsTrunk, n.s), unit([0, -0.3, -1]));
  drawnEdges.add('ls_trunk>inf_gluteal');
  for (const r of ['s1', 's2']) rootEdge(r, 'inf_gluteal', a, unit([0, -0.3, -1]));
}

// 股后皮神经、阴部神经：Z-Anatomy 主干，起点同腰丛的规则
for (const [id, name] of [['pfcn', 'Posterior femoral cutaneous nerve'], ['pudendal', 'Pudendal nerve']]) {
  const p = main(name);
  nerve(id, p, arcAtY(p, joinY(id)));
  for (const [a, b] of PlexusModel.LINKS) if (b === id) rootEdge(a, id);
}

// 坐骨神经的分支 ----------
function subbranch(id, parent, p, extras = []) {
  const near = nearestOn(N[parent].course, p[0]);
  p = near.d > 0.05 ? cat([near.q], p) : [near.q, ...p.slice(1)];
  const s = Math.min(1.2, len(p) / 3);
  node(id, { anchor: at(p, s), course: slice(p, s, len(p)), extras, full: p });
  E[`${parent}>${id}`] = slice(p, 0, s);
}
subbranch('tibial', 'sciatic', main('Tibial nerve'), all(
  'Medial plantar nerve', 'Lateral plantar nerve', 'Common plantar digital branches of medial plantar nerve',
  'Common plantar digital branches of lateral plantar nerve', 'Proper plantar digital branches of medial plantar nerve',
  'Proper plantar digital branches of lateral plantar nerve'));
subbranch('common_fibular', 'sciatic', main('Common fibular nerve'), all('Sural communicating branch of common fibular nerve'));
// 腓肠神经：胫神经发出的腓肠内侧皮神经 + Z-Anatomy 的腓肠神经主干（与腓总神经的交通支汇合后）
subbranch('sural', 'tibial', cat(main('Medial sural cutaneous nerve'), main('Sural nerve')), rest('Sural nerve'));
subbranch('deep_fibular', 'common_fibular', main('Deep fibular nerve'),
  all('Muscular branches of deep fibular nerve', 'Dorsal digital branches of deep fibular nerve'));
subbranch('superficial_fibular', 'common_fibular', main('Superficial fibular nerve'), all(
  'Medial dorsal cutaneous nerve of foot', 'Intermediate dorsal cutaneous nerve of foot', 'Dorsal digital branches of superficial fibular nerve'));

// ---------- 动脉 ----------
const ARTERIES = [
  ['a_common_iliac', '髂总动脉', 'Common iliac artery', 0.45], ['a_external_iliac', '髂外动脉', 'External iliac artery', 0.4],
  ['a_internal_iliac', '髂内动脉', 'Internal iliac artery', 0.3], ['a_femoral', '股动脉', 'Femoral artery', 0.38],
  ['a_deep_femoral', '股深动脉', 'Deep femoral artery', 0.25], ['a_popliteal', '腘动脉', 'Popliteal artery', 0.3],
  ['a_anterior_tibial', '胫前动脉', 'Anterior tibial artery', 0.18], ['a_posterior_tibial', '胫后动脉', 'Posterior tibial artery', 0.2],
  ['a_fibular', '腓动脉', 'Fibular artery', 0.15], ['a_dorsalis_pedis', '足背动脉', 'Dorsalis pedis artery', 0.13],
  ['a_superior_gluteal', '臀上动脉', 'Superior gluteal artery', 0.2], ['a_inferior_gluteal', '臀下动脉', 'Inferior gluteal artery', 0.18],
].map(([id, name, za, r]) => ({ id, name, path: main(za), r }));

// ---------- 输出 ----------
const r2 = p => p.map(v => Math.round(v * 100) / 100);
const out = poly => simplify(poly).map(r2);
const NODE_IDS = PlexusModel.NODE_IDS;
for (const id of NODE_IDS) if (!N[id]) throw new Error(`没有生成节点 ${id}`);
for (const [a, b] of PlexusModel.LINKS) if (!E[`${a}>${b}`]) throw new Error(`没有生成连线 ${a}>${b}`);

// 细枝的起点吸附到本神经已有的走行或细枝上（同 build-plexus3d.mjs）
for (const id of NODE_IDS) {
  const placed = [N[id].course || N[id].full], todo = [...N[id].extras], done = [];
  while (todo.length) {
    let pick = null;
    todo.forEach((p, k) => {
      for (const q of placed) { const n = nearestOn(q, p[0]); if (!pick || n.d < pick.n.d) pick = { k, n }; }
    });
    if (pick.n.d > 2.5) throw new Error(`${id} 的细枝离母支 ${pick.n.d.toFixed(1)} cm：起点 ${todo[pick.k][0].map(v => v.toFixed(1))}`);
    const p = todo.splice(pick.k, 1)[0], e = pick.n.d > 0.05 ? cat([pick.n.q], p) : p;
    placed.push(e);
    done.push(e);
  }
  N[id].extras = done;
}

const anchors = {}, courses = {}, extras = {}, edges = {};
for (const id of NODE_IDS) {
  anchors[id] = r2(N[id].anchor);
  if (N[id].course) courses[id] = out(N[id].course);
  if (N[id].extras.length) extras[id] = N[id].extras.map(out);
}
for (const [a, b] of PlexusModel.LINKS) edges[`${a}>${b}`] = out(E[`${a}>${b}`]);

// 预设视角：总览 / 外侧 / 后面看腰骶丛与臀部，全腿看整条下肢
const pts = id => [N[id].anchor, ...(N[id].course || [])];
const box = ps => [0, 1, 2].map(k => [Math.min(...ps.map(p => p[k])), Math.max(...ps.map(p => p[k]))]);
const center = b => b.map(([lo, hi]) => +((lo + hi) / 2).toFixed(2));
// 丛的范围：根、腰骶干，以及直接从根或腰骶干发出的神经走行起点以下 6 cm
const fromPlexus = id => PlexusModel.LINKS.some(([a, b]) => b === id && (PlexusModel.ROOTS.includes(a) || a === 'ls_trunk'));
const PLEXUS = [...PlexusModel.ROOTS, 'ls_trunk'].flatMap(pts)
  .concat(NODE_IDS.filter(id => fromPlexus(id) && id !== 'ls_trunk').flatMap(id => slice(N[id].course, 0, Math.min(6, len(N[id].course)))));
const pb = box(PLEXUS), span = Math.max(pb[0][1] - pb[0][0], pb[1][1] - pb[1][0]);
const ab = box(NODE_IDS.flatMap(id => [...pts(id), ...N[id].extras.flat()])), limbLen = ab[1][1] - ab[1][0];
const pc = center(pb), ac = center(ab);
const cameraViews = {
  front: { target: pc, dir: [0.2, 0.1, 1], dist: +(span * 2.6).toFixed(1) },
  lateral: { target: pc, dir: [1, 0.1, 0.25], dist: +(span * 2.6).toFixed(1) },
  back: { target: pc, dir: [0.2, 0.1, -1], dist: +(span * 2.6).toFixed(1) },
  // 下肢全长约 114 cm，视野竖向 38°：在 1280×800 的窗口里（3D 区域扁）要退到 2 倍肢长才放得下
  leg: { target: ac, dir: [0.15, 0.05, 1], dist: +(limbLen * 2).toFixed(1) },
};

// 结构标签：应用网格质心（数据坐标），椎骨用本包网格
const meshC = name => { const P = ZB[name].pos, o = [0, 0, 0]; for (let i = 0; i < P.length; i += 3) { const q = toData([P[i], P[i + 1], P[i + 2]]); o[0] += q[0]; o[1] += q[1]; o[2] += q[2]; } return r2(o.map(v => v / (P.length / 3))); };
const ctxLabels = [
  { text: '腰椎', pos: r2(add(meshC('Vertebra L2'), [-1.5, 0, 0])), layer: 'bones' },
  { text: '骶骨', pos: r2(add(cOf('sacrum'), [-1.5, 0, 0.5])), layer: 'bones' },
  { text: '髋骨', pos: r2(add(cOf('right hip bone'), [2.5, 2, 0])), layer: 'bones' },
  { text: '股骨', pos: r2(add(cOf('right femur'), [2.5, 0, 0])), layer: 'bones' },
  { text: '胫骨', pos: r2(add(cOf('right tibia'), [-2, 0, 1])), layer: 'bones' },
  { text: '腓骨', pos: r2(add(cOf('right fibula'), [1.8, 0, 0])), layer: 'bones' },
  { text: '股动脉', pos: r2(add(at(ARTERIES[3].path, len(ARTERIES[3].path) * 0.3), [-0.9, 0, 0.6])), layer: 'artery', cls: 'artery' },
  { text: '腰大肌', pos: r2(add(cOf('right psoas major'), [1.5, 0, 1])), layer: 'muscles' },
];

fs.mkdirSync(OUT, { recursive: true });
const data = {
  source: 'Z-Anatomy – The libre 3D atlas of anatomy (https://github.com/Z-Anatomy/Models-of-human-anatomy, CC BY-SA 4.0), derived from BodyParts3D © The Database Center for Life Science (CC BY 4.0); 配准与拆分见 tools/zanatomy/',
  license: 'CC BY-SA 4.0',
  units: 'cm',
  axes: 'x: 右下肢外侧为正，y: 上，z: 前（渲染时 x 取反）',
  anchors, courses, extras, edges,
  arteries: ARTERIES.map(a => ({ id: a.id, name: a.name, path: simplify(a.path, 0.02).map(r2), r: a.r })),
  cameraViews, ctxLabels,
  drawn: { nodes: [...drawnNodes], edges: [...drawnEdges] },
  adjusted: [...adjusted],
};
fs.writeFileSync(path.join(OUT, 'plexus3d.json'), JSON.stringify(data));

// ---------- 网格：T12–L3 椎骨（网格坐标，与 assets/lower-limb 一致；小腿、足的变换不影响这一段）----------
const parts = ['T12', 'L1', 'L2', 'L3'].map(v => {
  const m = ZB[`Vertebra ${v}`]; const pos = [];
  for (let i = 0; i < m.pos.length; i += 3) pos.push(...toMesh([m.pos[i], m.pos[i + 1], m.pos[i + 2]]));
  return { key: `vertebra ${v}`, zone: null, kind: 'bone', za: `Vertebra ${v}`, pos, idx: m.idx };
});
const meta = writeMeshPack(OUT, parts,
  'Z-Anatomy – The libre 3D atlas of anatomy (CC BY-SA 4.0), derived from BodyParts3D © The Database Center for Life Science (CC BY 4.0)',
  '与 assets/lower-limb/meshes.json 相同');

// --landmarks：列出 lesion-sites.js 用到的骨性标志高度（数据坐标），以及腹股沟韧带连线在两条神经处的高度。
// 需要先用 landmarks.py 导出 landmarks.json
if (process.argv.includes('--landmarks')) {
  const LMK = JSON.parse(fs.readFileSync(`${RAW}/landmarks.json`, 'utf8'));
  const lm = k => toData(LMK[k].c);
  for (const k of ['Anterior superior iliac spine', 'Greater sciatic foramen', 'Ischial spine', 'Pubic tubercle', 'Obturator groove',
    'Greater trochanter', 'Adductor tubercle', 'Lateral condyle of femur', 'Neck of fibula', 'Medial malleolus'])
    console.log(k.padEnd(32), lm(k).map(v => v.toFixed(1).padStart(6)).join(' '));
  const asis = lm('Anterior superior iliac spine'), pt = lm('Pubic tubercle');
  for (const id of ['femoral', 'lfcn']) {
    const hit = N[id].course.find(p => { const t = (p[0] - asis[0]) / (pt[0] - asis[0]); return t >= 0 && t <= 1 && p[1] < asis[1] + t * (pt[1] - asis[1]); });
    console.log(`腹股沟韧带连线处的 ${id}：`, hit.map(v => v.toFixed(1)).join(', '));
  }
}

const kb = f => (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0) + ' KB';
console.log(`节点 ${NODE_IDS.length}、连线 ${Object.keys(edges).length}、动脉 ${ARTERIES.length}；补画 ${drawnNodes.size} 个节点、${drawnEdges.size} 条连线，调整 ${adjusted.size} 条神经`);
console.log(`plexus3d.json ${kb('plexus3d.json')}，meshes.bin ${kb('meshes.bin')}（${meta.length} 个部件）`);
