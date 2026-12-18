#!/usr/bin/env node
// 从枕下肌群网格包（assets/suboccipital，由 npm run build:suboccipital 生成）量骨性标志与肌肉附着区，
// 结果抄进 js/suboccipital/data.js 的 LANDMARKS、ATTACH。网格重新生成后要重跑一次并核对差异。
// 坐标：cm，x 向患者左侧，y 向上，z 向前；原点为八条枕下肌的包围盒中心。
// 用法：node tools/suboccipital-landmarks.mjs [assets/suboccipital]
import fs from 'node:fs';
const base = process.argv[2] || 'assets/suboccipital';
const meta = JSON.parse(fs.readFileSync(base + '/meshes.json', 'utf8'));
const buf = fs.readFileSync(base + '/meshes.bin');
const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const P = {};
for (const p of meta.parts) {
  const q = new Uint16Array(ab, p.posOffset, p.vCount * 3);
  const pos = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) pos[i] = q[i] / 65535 * meta.qRange[i % 3] + meta.qMin[i % 3];
  P[p.key] = { ...p, pos };
}
const verts = k => { const a = P[k].pos, out = []; for (let i = 0; i < a.length; i += 3) out.push([a[i], a[i + 1], a[i + 2]]); return out; };
const cen = vs => vs.reduce((s, v) => s.map((x, i) => x + v[i] / vs.length), [0, 0, 0]);
const r = v => v.map(x => +x.toFixed(2));
const ext = (vs, i, f) => vs.reduce((b, v) => (f(v[i], b[i]) ? v : b));
const out = {};

const atlas = verts('atlas'), axis = verts('axis'), occ = verts('occipital bone');
// 齿突：枢椎最高点附近 1.2 cm 内的顶点
const ax = axis; const top = ext(ax, 1, (a, b) => a > b);
const dens = ax.filter(v => v[1] > top[1] - 1.2 && Math.abs(v[0]) < 0.8);
const densBase = ax.filter(v => v[1] > top[1] - 1.6 && v[1] < top[1] - 1.2 && Math.abs(v[0]) < 0.8);
out.densTip = r(top); out.densCentroid = r(cen(dens)); out.densBase = r(cen(densBase));
// 枕髁：枕骨最低 0.7 cm 的顶点，按左右分
const ymin = ext(occ, 1, (a, b) => a < b)[1];
const cond = occ.filter(v => v[1] < ymin + 0.7);
out.condyleL = r(cen(cond.filter(v => v[0] > 0))); out.condyleR = r(cen(cond.filter(v => v[0] < 0)));
// 枕骨大孔后缘（中线最低后点）
const opist = occ.filter(v => Math.abs(v[0]) < 0.3).reduce((b, v) => (v[2] < b[2] ? v : b));
out.occMidlinePosterior = r(opist);
// 寰椎：后结节（中线最后点）、横突尖（最外侧）、前结节
out.atlasPostTubercle = r(atlas.filter(v => Math.abs(v[0]) < 0.4).reduce((b, v) => (v[2] < b[2] ? v : b)));
out.atlasAntTubercle = r(atlas.filter(v => Math.abs(v[0]) < 0.4).reduce((b, v) => (v[2] > b[2] ? v : b)));
out.atlasTPL = r(ext(atlas, 0, (a, b) => a > b)); out.atlasTPR = r(ext(atlas, 0, (a, b) => a < b));
out.atlasCentroid = r(cen(atlas));
// 枢椎棘突尖
out.axisSpinous = r(axis.filter(v => Math.abs(v[0]) < 0.6).reduce((b, v) => (v[2] < b[2] ? v : b)));
// 各椎骨椎体中心：前 35% 的顶点
for (const k of ['axis', 'third cervical vertebra', 'fourth cervical vertebra', 'fifth cervical vertebra', 'sixth cervical vertebra', 'seventh cervical vertebra', 'first thoracic vertebra']) {
  const vs = verts(k); const zs = vs.map(v => v[2]); const zmax = Math.max(...zs), zmin = Math.min(...zs);
  const body = vs.filter(v => v[2] > zmax - 0.35 * (zmax - zmin) && Math.abs(v[0]) < 1.2);
  const c = cen(body);
  const ys = body.map(v => v[1]);
  out['body:' + k] = { c: r(c), top: +Math.max(...ys).toFixed(2), bottom: +Math.min(...ys).toFixed(2) };
}
// 肌肉附着区：离骨 < 0.3 cm 的肌肉顶点
const near = (m, bone, d = 0.3) => {
  const bv = P[bone].pos; const res = [];
  for (const v of m) {
    let best = 1e9;
    for (let i = 0; i < bv.length; i += 3) {
      const dx = bv[i] - v[0], dy = bv[i + 1] - v[1], dz = bv[i + 2] - v[2];
      const d2 = dx * dx + dy * dy + dz * dz; if (d2 < best) best = d2;
    }
    if (best < d * d) res.push(v);
  }
  return res;
};
const pairs = { rcpmin: ['atlas', 'occipital bone'], rcpmaj: ['axis', 'occipital bone'], ocs: ['atlas', 'occipital bone'], oci: ['axis', 'atlas'] };
for (const s of ['r', 'l']) for (const [m, [o, i]] of Object.entries(pairs)) {
  const mv = verts(`${{ r: 'right', l: 'left' }[s]} ${{ rcpmin: 'rectus capitis posterior minor', rcpmaj: 'rectus capitis posterior major', ocs: 'obliquus capitis superior', oci: 'obliquus capitis inferior' }[m]}`);
  const ov = near(mv, o), iv = near(mv, i);
  out[`${m}_${s}`] = { origin: ov.length ? r(cen(ov)) : null, nO: ov.length, insertion: iv.length ? r(cen(iv)) : null, nI: iv.length, centroid: r(cen(mv)), n: mv.length };
}
for (const k of ['right vertebral artery', 'left vertebral artery']) {
  const vs = verts(k); out[k] = { top: r(ext(vs, 1, (a, b) => a > b)), bottom: r(ext(vs, 1, (a, b) => a < b)) };
}
console.log(JSON.stringify(out, null, 1));
