// 校验各图谱的肢体真实网格包（META.limbMeshes.main，由 tools/build-limb-meshes.mjs 生成）与纤维路由模型是否对应。
// 用法：node tests/check-limb-meshes.mjs
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';

// 各图谱里 BodyParts3D 4.0 没有网格的运动靶区。臂丛的背阔肌改用 assets/plexus/ 里 Z-Anatomy 的网格，由 check-plexus3d.mjs 检查
const NO_MESH = { brachial: new Set(['m_latissimus']) };
// 合并文件按连通块拆开的靶区：靶区 → 部件数
const SPLIT = { brachial: { m_lumb_lat: 2, m_lumb_med: 2 } };

const report = [];
let n = 0;
const check = (name, fn) => {
  try { fn(); n++; } catch (e) { console.error(`✗ ${name}`); throw e; }
};

for (const id of readdirSync(new URL('../js/atlases/', import.meta.url))) {
  const { PlexusModel, META } = await import(`../js/atlases/${id}/index.js`);
  if (!META.limbMeshes) continue;
  const base = new URL(`../${META.limbMeshes.main}`, import.meta.url);
  const meta = JSON.parse(readFileSync(new URL(base.href + '.json'), 'utf8'));
  const bin = readFileSync(new URL(base.href + '.bin'));
  const noMesh = NO_MESH[id] || new Set();
  const motor = PlexusModel.ZONES.filter(t => t.kind === 'motor').map(t => t.id);
  const zones = new Set(meta.parts.map(p => p.zone).filter(Boolean));

  check(`${id}：网格里的靶区都是运动靶区`, () => {
    zones.forEach(z => assert.ok(motor.includes(z), `${z} 不是运动靶区`));
  });

  check(`${id}：除无模型的靶区外，每个运动靶区都有网格`, () => {
    motor.filter(z => !noMesh.has(z)).forEach(z => assert.ok(zones.has(z), `${z} 没有网格`));
    noMesh.forEach(z => assert.ok(!zones.has(z), `${z} 已有网格，应从 NO_MESH 里去掉`));
  });

  check(`${id}：每个部件的顶点和索引都在 meshes.bin 范围内`, () => {
    for (const p of meta.parts) {
      assert.strictEqual(p.posOffset % 4, 0, `${p.key} 顶点未对齐`);
      assert.strictEqual(p.idxOffset % 4, 0, `${p.key} 索引未对齐`);
      assert.ok(p.posOffset + p.vCount * 6 <= bin.byteLength, `${p.key} 顶点越界`);
      const isz = p.wide ? 4 : 2;
      assert.ok(p.idxOffset + p.iCount * isz <= bin.byteLength, `${p.key} 索引越界`);
      assert.strictEqual(p.iCount % 3, 0, `${p.key} 索引数不是 3 的倍数`);
      const ab = bin.buffer.slice(bin.byteOffset + p.idxOffset, bin.byteOffset + p.idxOffset + p.iCount * isz);
      const idx = p.wide ? new Uint32Array(ab) : new Uint16Array(ab);
      assert.ok(idx.every(i => i < p.vCount), `${p.key} 索引超出顶点数`);
    }
  });

  for (const [z, k] of Object.entries(SPLIT[id] || {})) {
    check(`${id}：${z} 拆成 ${k} 块`, () => assert.strictEqual(meta.parts.filter(p => p.zone === z).length, k));
  }
  report.push(`${id} ${meta.parts.length} 个部件、${zones.size} 个靶区`);
}
console.log(`✓ 肢体网格 ${n} 项检查通过（${report.join('；')}）`);
