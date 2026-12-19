// 校验枕下肌群页：网格包与数据对应、运动学方向、主题与卡片引用、补画神经的位置。
// 用法：node tests/check-suboccipital.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  MESH_BASE, SEGMENTS, JOINTS, MUSCLES, MUSCLE_KEYS, ATTACH, NERVES, TOPICS, ALL_ITEMS, DEMOS, RANGE, CAMS, REFS, SPINDLE, LANDMARKS, COMPRESSION, segmentOfPart,
} from '../js/suboccipital/data.js';
import { segmentTransforms, muscleLengths, apply, bindByHeight, rotDeg } from '../js/suboccipital/kinematics.js';

let n = 0;
const check = (name, fn) => {
  try { fn(); n++; } catch (e) { console.error(`✗ ${name}`); throw e; }
};

const base = new URL(`../${MESH_BASE}`, import.meta.url);
const meta = JSON.parse(readFileSync(new URL(base.href + '.json'), 'utf8'));
const bin = readFileSync(new URL(base.href + '.bin'));
const ab = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength);
const verts = p => {
  const q = new Uint16Array(ab, p.posOffset, p.vCount * 3), out = [];
  for (let i = 0; i < q.length; i += 3) out.push([0, 1, 2].map(k => q[i + k] / 65535 * meta.qRange[k] + meta.qMin[k]));
  return out;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const nearest = (p, vs) => Math.min(...vs.map(v => dist(p, v)));

check('网格包：八条枕下肌各有一个部件，偏移不越界', () => {
  const zones = meta.parts.map(p => p.zone).filter(Boolean).sort();
  assert.deepStrictEqual(zones, [...MUSCLE_KEYS].sort());
  for (const p of meta.parts) {
    assert.ok(p.posOffset + p.vCount * 6 <= bin.byteLength, `${p.key} 顶点越界`);
    assert.ok(p.idxOffset + p.iCount * (p.wide ? 4 : 2) <= bin.byteLength, `${p.key} 索引越界`);
  }
});

check('网格包：每块骨都归到一个节段，九个节段都有骨', () => {
  const segs = new Set();
  for (const p of meta.parts.filter(p => p.kind === 'bone' || p.kind === 'rib')) {
    const s = segmentOfPart(p);
    assert.ok(SEGMENTS.includes(s), `${p.key} 没有节段`);
    segs.add(s);
  }
  assert.deepStrictEqual([...segs].sort(), [...SEGMENTS].sort());
});

check('关节：除最下面的 T1 外每个节段一个关节，父节段在它下面', () => {
  assert.deepStrictEqual(JOINTS.map(j => j.seg), SEGMENTS.slice(1));
  JOINTS.forEach(j => assert.strictEqual(SEGMENTS.indexOf(j.parent), SEGMENTS.indexOf(j.seg) - 1, j.seg));
});

const parts = Object.fromEntries(meta.parts.map(p => [p.key, p]));
const boneOf = seg => meta.parts.filter(p => segmentOfPart(p) === seg);
const segVerts = seg => boneOf(seg).flatMap(verts);
const segCache = {};
const sv = seg => (segCache[seg] ||= segVerts(seg));

check('附着区：起点贴近起点节段的骨，止点贴近止点节段的骨（< 0.5 cm）', () => {
  for (const m of MUSCLES) for (const s of ['r', 'l']) {
    const at = ATTACH[`${m.id}_${s}`];
    assert.ok(nearest(at.o, sv(m.from)) < 0.5, `${m.id}_${s} 起点离 ${m.from} 太远`);
    assert.ok(nearest(at.i, sv(m.to)) < 0.5, `${m.id}_${s} 止点离 ${m.to} 太远`);
  }
});

const pct = (pose, key) => muscleLengths(segmentTransforms(pose))[key].ratio - 1;

check('运动学：中立位各肌长度不变', () => {
  MUSCLE_KEYS.forEach(k => assert.ok(Math.abs(pct({}, k)) < 1e-9, k));
});

check('运动学：仰头时止于颅骨的三条缩短，头下斜肌不变；低头时相反', () => {
  for (const s of ['r', 'l']) {
    for (const id of ['rcpmin', 'rcpmaj', 'ocs']) {
      assert.ok(pct({ nod: -1 }, `${id}_${s}`) < -0.03, `${id}_${s} 仰头应缩短`);
      assert.ok(pct({ nod: 1 }, `${id}_${s}`) > 0.03, `${id}_${s} 低头应拉长`);
    }
    assert.ok(Math.abs(pct({ nod: 1 }, `oci_${s}`)) < 1e-9, `oci_${s} 点头时不应变化`);
  }
});

check('运动学：向右转时右侧头下斜肌、头后大直肌缩短，左侧拉长；向左相反', () => {
  for (const id of ['oci', 'rcpmaj']) {
    assert.ok(pct({ rot: 1 }, `${id}_r`) < -0.08, `${id}_r 右转应缩短`);
    assert.ok(pct({ rot: 1 }, `${id}_l`) > 0.08, `${id}_l 右转应拉长`);
    assert.ok(pct({ rot: -1 }, `${id}_l`) < -0.08, `${id}_l 左转应缩短`);
    assert.ok(pct({ rot: -1 }, `${id}_r`) > 0.08, `${id}_r 左转应拉长`);
  }
});

check('运动学：向右转时面部朝向患者右侧（−x）', () => {
  const M = segmentTransforms({ rot: 1 }).skull;
  const f = apply(M, [0, 0, 10]), o = apply(M, [0, 0, 0]);
  assert.ok(f[0] - o[0] < -4, '颅骨前方应转向 −x');
});

check('运动学：头前伸时头前移、视线保持水平，止于颅骨的三条缩短', () => {
  const M = segmentTransforms({ fhp: 1 }).skull;
  const f = apply(M, [0, 0, 10]), o = apply(M, [0, 0, 0]);
  assert.ok(o[2] > 1.5, '颅骨应前移');
  assert.ok(Math.abs(f[1] - o[1]) < 0.05, '视线应保持水平');
  for (const s of ['r', 'l']) for (const id of ['rcpmin', 'rcpmaj', 'ocs']) assert.ok(pct({ fhp: 1 }, `${id}_${s}`) < -0.05, `${id}_${s}`);
});

check('按高度绑定：权重在 0–1 之间，节段相邻', () => {
  for (let y = -14; y < 14; y += 0.37) {
    const [a, b, w] = bindByHeight(y);
    assert.ok(w >= 0 && w <= 1);
    assert.ok(SEGMENTS.indexOf(b) - SEGMENTS.indexOf(a) <= 1);
  }
});

check('补画神经：控制点不在骨里（离骨面 ≥ 0.12 cm），绑定的节段存在', () => {
  const allBone = meta.parts.filter(p => p.kind === 'bone').flatMap(verts);
  for (const nv of NERVES) for (const line of [nv.trunk, ...nv.branches]) for (const pt of line) {
    assert.ok(SEGMENTS.includes(pt.seg), `${nv.id} 节段 ${pt.seg}`);
    assert.ok(nearest(pt.p, allBone) >= 0.12, `${nv.id} ${pt.p} 贴在骨上或在骨里`);
  }
});

check('补画神经：枕下神经起点在寰椎后弓上方、椎动脉下方；枕大神经经过头下斜肌下缘以下', () => {
  const sub = NERVES.find(v => v.id === 'subocc').trunk[0].p;
  const atlas = verts(parts.atlas).filter(v => Math.abs(v[0] - sub[0]) < 0.25 && v[2] < 1.5);
  const art = verts(parts['right vertebral artery']).filter(v => Math.abs(v[0] - sub[0]) < 0.4 && v[1] > 0.6 && v[1] < 2);
  assert.ok(sub[1] > Math.min(...atlas.map(v => v[1])), '应在后弓以上');
  assert.ok(sub[1] < Math.max(...art.map(v => v[1])), '应在椎动脉以下');
  const gon = NERVES.find(v => v.id === 'gon').trunk;
  const oci = verts(parts['right obliquus capitis inferior']);
  const lowY = Math.min(...gon.map(t => t.p[1]));
  const ociLow = Math.min(...oci.filter(v => Math.abs(v[0] + 1.9) < 0.4).map(v => v[1]));
  assert.ok(lowY <= ociLow + 0.2, `枕大神经最低点 ${lowY} 应在头下斜肌下缘 ${ociLow} 附近或以下`);
});

check('四个主题：视角、肌肉、演示都存在，卡片 id 不重复', () => {
  const ids = new Set(MUSCLES.map(m => m.id));
  const SEE = ['atlas', 'axis', 'triangle', 'floor', 'artery', 'subocc', 'gon', 'cp1', 'cp2', 'spindle'];
  assert.deepStrictEqual(TOPICS.map(t => t.id), ['structure', 'motion', 'triangle', 'clinic']);
  assert.strictEqual(new Set(ALL_ITEMS.map(c => c.id)).size, ALL_ITEMS.length, '卡片 id 重复');
  for (const t of TOPICS) assert.ok(CAMS[t.cam], `${t.label} 视角 ${t.cam}`);
  for (const c of ALL_ITEMS) {
    if (c.cam) assert.ok(CAMS[c.cam], `${c.title} 视角 ${c.cam}`);
    (c.focus || []).forEach(id => assert.ok(ids.has(id), `${c.title} 肌肉 ${id}`));
    if (c.see) assert.ok(SEE.includes(c.see), `${c.title} see ${c.see}`);
    if (c.demo) assert.ok(DEMOS[c.demo], `${c.title} 演示 ${c.demo}`);
    if (c.muscle) assert.ok(ids.has(c.muscle), `${c.title} 肌肉 ${c.muscle}`);
  }
  // 结构页和三角页每个条目都有热点（编号与索引行一致），其余两页没有
  for (const t of TOPICS) {
    const hot = ['structure', 'triangle'].includes(t.id);
    for (const c of t.items) assert.strictEqual(!!c.hot, hot, `${t.label}「${c.title}」热点`);
    assert.ok(t.items.length <= 9, `${t.label} 条目超过 9 个，数字键跳不到`);
  }
  // 卡压点要落在枕大神经的走行点上
  const gon = NERVES.find(v => v.id === 'gon').trunk;
  for (const cp of COMPRESSION) assert.ok(gon.some(pt => pt.seg === cp.seg && pt.p.every((x, i) => Math.abs(x - cp.p[i]) < 1e-9)), `${cp.id} 不在走行上`);
  for (const id of Object.keys(SPINDLE)) assert.ok(ids.has(id));
});

check('条目三层：结论 ≤ 25 字，要点 2–3 条，有证据的就有文献', () => {
  const len = t => [...t.replace(/\s/g, '')].length;
  for (const c of ALL_ITEMS) {
    assert.ok(c.conclusion && len(c.conclusion) <= 25, `${c.title} 结论 ${c.conclusion ? len(c.conclusion) : 0} 字`);
    if (c.points) assert.ok(c.points.length >= 2 && c.points.length <= 3, `${c.title} 要点 ${c.points.length} 条`);
    if (c.evidence) assert.ok(c.refs && c.refs.length, `${c.title} 证据缺文献`);
    (c.refs || []).forEach(r => assert.ok(REFS[r], `${c.title}：${r}`));
  }
  for (const m of MUSCLES) assert.ok(len(m.note) <= 25, `${m.name} 备注作结论，${len(m.note)} 字`);
  // 信息框三格要和起止点节段一致：止于颅骨的跨寰枕关节、点头时缩短；起于枢椎、止于颅骨以外或颅骨的跨寰枢关节、转头时变化
  for (const m of MUSCLES) {
    assert.equal(m.nod, m.to === 'skull' ? 'short' : 'same', `${m.name} 点头一格与节段不符`);
    assert.equal(m.rot, m.from === 'c2' ? 'ipsi' : 'same', `${m.name} 转头一格与节段不符`);
    assert.ok(['medial', 'sm', 'sl', 'il'].includes(m.tri), `${m.name} 三角一格`);
  }
  for (const t of TOPICS.filter(t => t.table)) for (const it of t.items) assert.ok(it.group, `${t.label}·${it.title} 缺 group`);
  assert.deepEqual(MUSCLES.filter(m => m.tri !== 'medial').map(m => m.tri).sort(), ['il', 'sl', 'sm'], '三角三条边各一条肌肉');
});

check('屈颈后寰枢每侧约 30°；阳性示例受限侧约 25°，另一侧不受影响', () => {
  assert.ok(Math.abs(rotDeg({ rot: 1, flex: 1 }) - 30) < 0.5);
  assert.ok(Math.abs(rotDeg({ rot: 1 }) - RANGE.rot) < 1e-9);
  assert.ok(Math.abs(rotDeg({ rot: 1, flex: 1, limit: RANGE.frtLimited }) - 25) < 1e-9);
  assert.ok(Math.abs(rotDeg({ rot: -1, flex: 1, limit: RANGE.frtLimited }) + 30) < 0.5);
  for (const d of Object.values(DEMOS)) for (const [pose, ms, node, say] of d) assert.ok(pose && ms > 0 && node && say);
});

check('骨性标志：齿突尖在寰椎前弓后方、枕髁左右对称', () => {
  assert.ok(Math.abs(LANDMARKS.condyleR[0] + LANDMARKS.condyleL[0]) < 0.1);
  assert.ok(LANDMARKS.densTip[2] < 4.19, '齿突应在寰椎前结节后方');
});

console.log(`✓ 枕下肌群：${n} 项检查通过`);
