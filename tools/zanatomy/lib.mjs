// Z-Anatomy 走行数据生成脚本共用的几何工具和网格打包（build-plexus3d.mjs、build-lumbosacral3d.mjs）。
import fs from 'node:fs';
import path from 'node:path';

// Z-Anatomy（three 坐标，cm）→ 网格坐标的相似变换
export const similarity = X => p => [0, 1, 2].map(k => X.s * (X.R[k][0] * p[0] + X.R[k][1] * p[1] + X.R[k][2] * p[2]) + X.t[k]);

// ---------- 向量 ----------
export const add = (a, b) => a.map((v, k) => v + b[k]);
export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const mul = (a, s) => a.map(v => v * s);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = a => Math.hypot(a[0], a[1], a[2]);
export const unit = a => mul(a, 1 / (norm(a) || 1));
export const dist = (a, b) => norm(sub(a, b));
export const lerp = (a, b, t) => add(a, mul(sub(b, a), t));
export const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

// ---------- 折线 ----------
export function bezier(a, h1, h2, b, t) {
  const u = 1 - t;
  return [0, 1, 2].map(k => u * u * u * a[k] + 3 * u * u * t * h1[k] + 3 * u * t * t * h2[k] + t * t * t * b[k]);
}
// Z-Anatomy 曲线读取：ZA 为 curves.json 的 curves，toData 把 Z-Anatomy 坐标换成数据坐标
export function curveReader(ZA, toData) {
  // Bezier 样条 → 数据坐标折线，点距不超过约 0.4 cm
  function sampleSpline(s) {
    const P = s.pts.map(toData), H = s.handles ? s.handles.map(([l, r]) => [toData(l), toData(r)]) : null;
    const out = [P[0]];
    for (let i = 0; i + 1 < P.length; i++) {
      if (!H) { out.push(P[i + 1]); continue; }
      const a = P[i], h1 = H[i][1], h2 = H[i + 1][0], b = P[i + 1];
      const n = Math.max(2, Math.ceil((dist(a, h1) + dist(h1, h2) + dist(h2, b)) / 0.4));
      for (let j = 1; j <= n; j++) out.push(bezier(a, h1, h2, b, j / n));
    }
    return out;
  }
  function splines(name) {
    if (!ZA[name]) throw new Error(`curves.json 里没有：${name}`);
    return ZA[name].splines.filter(s => s.pts.length > 1).map(sampleSpline).filter(p => len(p) > 0.3);
  }
  const main = name => splines(name).reduce((a, b) => (len(b) > len(a) ? b : a));
  const rest = name => { const m = main(name); return splines(name).filter(p => p !== m && len(p) !== len(m)); };
  // 多个对象的全部样条，去掉首尾重合的重复段（Z-Anatomy 里有几条指神经重复了一遍）
  function all(...names) {
    const out = [];
    for (const p of names.flatMap(n => splines(n))) {
      if (!out.some(q => dist(q[0], p[0]) < 0.05 && dist(q.at(-1), p.at(-1)) < 0.05)) out.push(p);
    }
    return out;
  }
  return { sampleSpline, splines, main, rest, all };
}

export function cumul(p) { const c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + dist(p[i], p[i - 1])); return c; }
export const len = p => cumul(p).at(-1);
export function at(p, s) {
  const c = cumul(p);
  s = Math.min(c.at(-1), Math.max(0, s));
  let i = 1;
  while (i < c.length - 1 && c[i] < s) i++;
  return lerp(p[i - 1], p[i], (s - c[i - 1]) / ((c[i] - c[i - 1]) || 1));
}
export function slice(p, s0, s1) {
  const c = cumul(p), out = [at(p, s0)];
  for (let i = 0; i < p.length; i++) if (c[i] > s0 + 1e-4 && c[i] < s1 - 1e-4) out.push(p[i]);
  out.push(at(p, s1));
  return out;
}
export const tangent = (p, s) => unit(sub(at(p, s + 0.25), at(p, s - 0.25)));
export const rev = p => [...p].reverse();
export function cat(...ps) {
  const out = [];
  for (const p of ps) for (const q of p) if (!out.length || dist(out.at(-1), q) > 1e-4) out.push(q);
  return out;
}
// 折线上离 p 最近的点：{ s 弧长, d 距离, q 点 }
export function nearestOn(p, x) {
  const c = cumul(p);
  let best = { d: Infinity };
  for (let i = 0; i + 1 < p.length; i++) {
    const ab = sub(p[i + 1], p[i]), l2 = dot(ab, ab) || 1;
    const t = Math.min(1, Math.max(0, dot(sub(x, p[i]), ab) / l2));
    const q = add(p[i], mul(ab, t)), d = dist(x, q);
    if (d < best.d) best = { d, q, s: c[i] + t * Math.sqrt(l2), i, t };
  }
  return best;
}
// 过若干控制点的平滑曲线（三次 Hermite），端点切线可指定，用于补画的连接段
export function route(pts, d0, d1) {
  const out = [pts[0]];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], l = dist(a, b);
    const ta = i === 0 ? (d0 || unit(sub(b, a))) : unit(sub(pts[i + 1], pts[i - 1]));
    const tb = i === pts.length - 2 ? (d1 || unit(sub(b, a))) : unit(sub(pts[i + 2], pts[i]));
    const m0 = mul(ta, l), m1 = mul(tb, l), n = Math.max(3, Math.ceil(l / 0.35));
    for (let j = 1; j <= n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map(k => (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0[k] + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m1[k]));
    }
  }
  return out;
}
// Ramer–Douglas–Peucker：保留端点，删掉几乎共线的中间点
export function simplify(p, eps = 0.015) {
  if (p.length < 3) return p;
  const a = p[0], b = p.at(-1), ab = sub(b, a), l = norm(ab) || 1;
  let worst = 0, wi = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = norm(cross(sub(p[i], a), ab)) / l;
    if (d > worst) { worst = d; wi = i; }
  }
  if (worst < eps) return [a, b];
  return [...simplify(p.slice(0, wi + 1), eps).slice(0, -1), ...simplify(p.slice(wi), eps)];
}

// 网格打包，格式同 assets/limb：parts = [{ key, zone, kind, za, pos(网格坐标), idx }]
export function writeMeshPack(OUT, parts, source, axes = '与 assets/limb/meshes.json 相同') {
  const qlo = [Infinity, Infinity, Infinity], qhi = [-Infinity, -Infinity, -Infinity];
  parts.forEach(p => { for (let i = 0; i < p.pos.length; i++) { qlo[i % 3] = Math.min(qlo[i % 3], p.pos[i]); qhi[i % 3] = Math.max(qhi[i % 3], p.pos[i]); } });
  const range = qhi.map((v, i) => v - qlo[i]);
  const chunks = []; let offset = 0;
  const put = buf => { chunks.push(buf); const o = offset; offset += buf.byteLength; return o; };
  const pad4 = () => { if (offset % 4) put(Buffer.alloc(4 - (offset % 4))); };
  const meta = parts.map(p => {
    const vCount = p.pos.length / 3, q = new Uint16Array(p.pos.length);
    for (let i = 0; i < p.pos.length; i++) q[i] = Math.round((p.pos[i] - qlo[i % 3]) / range[i % 3] * 65535);
    pad4(); const posOffset = put(Buffer.from(q.buffer));
    pad4(); const wide = vCount > 65535;
    const idxOffset = put(Buffer.from((wide ? new Uint32Array(p.idx) : new Uint16Array(p.idx)).buffer));
    const c = [0, 1, 2].map(k => { let s = 0; for (let i = k; i < p.pos.length; i += 3) s += p.pos[i]; return +(s / vCount).toFixed(2); });
    return { key: p.key, zone: p.zone, kind: p.kind, files: [p.za], posOffset, vCount, idxOffset, iCount: p.idx.length, wide, c };
  });
  const bin = Buffer.concat(chunks);
  fs.writeFileSync(path.join(OUT, 'meshes.bin'), bin);
  fs.writeFileSync(path.join(OUT, 'meshes.json'), JSON.stringify({
    source,
    units: 'cm', axes,
    qMin: qlo.map(v => +v.toFixed(4)), qRange: range.map(v => +v.toFixed(4)), parts: meta,
  }, null, 1));
  return meta;
}
