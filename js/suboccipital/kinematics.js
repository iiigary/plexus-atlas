// 运动学：滑杆位置 → 各节段的刚体变换 → 肌肉长度。纯函数，不依赖浏览器和 three，Node 里可测。
// 矩阵为 4×4 列主序（与 three 的 Matrix4.elements 相同），点为 [x, y, z]。
import { SEGMENTS, JOINTS, RANGE, ATTACH, MUSCLES, SEGMENT_LEVEL } from './data.js';

const D2R = Math.PI / 180;
export const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

export function mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
}

export function apply(m, p) {
  return [
    m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
    m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
    m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
  ];
}

// 绕过 pivot、方向为 axis（单位向量）的轴转 deg 度
export function rotAbout(pivot, axis, deg) {
  const t = deg * D2R, c = Math.cos(t), s = Math.sin(t), v = 1 - c;
  const [x, y, z] = axis;
  const r = [
    x * x * v + c, y * x * v + z * s, z * x * v - y * s, 0,
    x * y * v - z * s, y * y * v + c, z * y * v + x * s, 0,
    x * z * v + y * s, y * z * v - x * s, z * z * v + c, 0,
    0, 0, 0, 1,
  ];
  // 平移：p' = R(p − pivot) + pivot
  const rp = apply(r, pivot);
  r[12] = pivot[0] - rp[0]; r[13] = pivot[1] - rp[1]; r[14] = pivot[2] - rp[2];
  return r;
}

export const NEUTRAL = { nod: 0, rot: 0, fhp: 0, flex: 0 };

// 寰枢转角（度，正为向右）。屈颈时每侧幅度减少约 16%；limit 为屈曲旋转试验阳性示例里受限侧（右）的最大角
export function rotDeg(pose) {
  const { rot = 0, flex = 0, limit = 0 } = pose;
  let side = RANGE.rot * (1 - RANGE.flexRotLoss * flex);
  if (limit && rot > 0) side = Math.min(side, limit);
  return rot * side;
}

// 滑杆 → 各关节角度（度）。nod ∈ [−1, 1]：正为低头；rot ∈ [−1, 1]：正为向右转；fhp、flex ∈ [0, 1]
export function jointAngles(pose) {
  const { nod = 0, rot = 0, fhp = 0, flex = 0 } = pose;
  const lowerJoints = JOINTS.filter(j => !['c1', 'skull'].includes(j.seg)).length;
  const lowerEach = (fhp * RANGE.fhpLower + flex * RANGE.flexLower) / lowerJoints;
  const a = {};
  for (const j of JOINTS) {
    if (j.seg === 'skull') a.skull = { flex: nod * RANGE.nod - fhp * RANGE.fhpOA + flex * RANGE.flexOA };
    else if (j.seg === 'c1') a.c1 = { flex: -fhp * RANGE.fhpAA, rot: -rotDeg(pose) }; // 向右转 = 绕 +y 负方向
    else a[j.seg] = { flex: lowerEach };
  }
  return a;
}

// 各节段的世界变换（相对中立位）
export function segmentTransforms(pose) {
  const ang = jointAngles(pose);
  const M = { [SEGMENTS[0]]: identity() };
  for (const j of JOINTS) {
    let local = identity();
    const a = ang[j.seg];
    // 先转后屈：寰枢的旋转发生在屈伸之前（局部坐标里）
    if (a.flex) local = mul(rotAbout(j.pivot, j.axes.flex, a.flex), local);
    if (a.rot) local = mul(local, rotAbout(j.pivot, j.axes.rot, a.rot));
    M[j.seg] = mul(M[j.parent], local);
  }
  return M;
}

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// 每条肌肉（分左右）：起止点距离相对中立位的变化。返回 { key: { len, rest, ratio } }，ratio < 1 为缩短
export function muscleLengths(M) {
  const out = {};
  for (const m of MUSCLES) for (const s of ['r', 'l']) {
    const key = `${m.id}_${s}`, at = ATTACH[key];
    const rest = dist(at.o, at.i);
    const len = dist(apply(M[m.from], at.o), apply(M[m.to], at.i));
    out[key] = { len, rest, ratio: len / rest };
  }
  return out;
}

// 非刚体部件按高度绑定：返回 [下节段, 上节段, 上节段权重]
const LEVELS = SEGMENTS.map(s => [s, SEGMENT_LEVEL[s]]);
export function bindByHeight(y) {
  if (y <= LEVELS[0][1]) return [LEVELS[0][0], LEVELS[0][0], 0];
  for (let i = 0; i + 1 < LEVELS.length; i++) {
    const [s0, y0] = LEVELS[i], [s1, y1] = LEVELS[i + 1];
    if (y <= y1) return [s0, s1, (y - y0) / (y1 - y0)];
  }
  const last = LEVELS[LEVELS.length - 1][0];
  return [last, last, 0];
}

// 两个变换按权重混合一个点（线性混合蒙皮）
export function blend(Ma, Mb, w, p) {
  const a = apply(Ma, p);
  if (w <= 0 || Ma === Mb) return a;
  const b = apply(Mb, p);
  return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w];
}

// 肌肉顶点的权重：投影到「起点 → 止点」连线上的位置，两端各留 15% 只跟一块骨走
export function muscleWeight(o, i, p) {
  const d = [i[0] - o[0], i[1] - o[1], i[2] - o[2]];
  const L2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  const t = ((p[0] - o[0]) * d[0] + (p[1] - o[1]) * d[1] + (p[2] - o[2]) * d[2]) / L2;
  const u = Math.min(1, Math.max(0, (t - 0.15) / 0.7));
  return u * u * (3 - 2 * u);
}
