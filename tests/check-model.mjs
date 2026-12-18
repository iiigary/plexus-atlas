// 校验每个图谱（js/atlases/ 下的每个数据包）的纤维路由模型，以及页面数据（节点、肢体图、损伤文字、题库）
// 与模型是否对应。各图谱特有的解剖结论见 check-brachial.mjs、check-lumbosacral.mjs；3D 数据见 check-plexus3d.mjs。
// 用法：node tests/check-model.mjs
import assert from 'node:assert';
import { readdirSync, readFileSync } from 'node:fs';
import { createMCQ, makeRng, MCQ_TYPES } from '../js/quizgen.js';

const set = s => [...s].sort().join(',');
let n = 0;
const atlases = readdirSync(new URL('../js/atlases/', import.meta.url));
const SOURCES = readFileSync(new URL('../docs/sources.md', import.meta.url), 'utf8');

for (const atlas of atlases) {
  const pack = await import(`../js/atlases/${atlas}/index.js`);
  const { PlexusModel, NODES, EDGES, SPATIAL, LIMB, LIMB_ZONES, LESIONS, QUIZ_BANK, CASES, CLINICAL, SEARCH_ALIASES, META, LESION_SUMMARY, NODE_SUMMARY, REFS } = pack;
  const generateMCQ = createMCQ(pack);
  const ALL_NODES = new Set(PlexusModel.LINKS.flat());
  const check = (name, fn) => {
    try { fn(); n++; } catch (e) { console.error(`✗ [${atlas}] ${name}`); throw e; }
  };
  assert.strictEqual(META.id, atlas, `${atlas}/index.js 的 META.id 应为目录名`);

  check('每条根到每条神经的路径唯一', () => {
    const out = {};
    PlexusModel.LINKS.forEach(([a, b]) => (out[a] = out[a] || []).push(b));
    const count = (a, b) => a === b ? 1 : (out[a] || []).reduce((s, x) => s + count(x, b), 0);
    for (const [nerve, roots] of Object.entries(PlexusModel.COMPOSITION))
      for (const r of roots) assert.strictEqual(count(r, nerve), 1, `${r} → ${nerve}`);
  });

  check('分支的节段是母神经节段的子集', () => {
    for (const [nerve, roots] of Object.entries(PlexusModel.COMPOSITION))
      for (const p of PlexusModel.parentsOf(nerve)) {
        if (!(p in PlexusModel.COMPOSITION)) continue;
        for (const r of roots) assert(PlexusModel.COMPOSITION[p].includes(r), `${nerve} 的 ${r} 不在母神经 ${p} 里`);
      }
  });

  check('靶区引用的神经与节段都能走通', () => {
    for (const t of PlexusModel.ZONES) for (const f of t.fibers) for (const r of f.roots) {
      assert(PlexusModel.pathOf(r, f.nerve), `${t.id}: ${r} 到不了 ${f.nerve}`);
      assert(PlexusModel.rootsOf(f.nerve).includes(r), `${t.id}: ${f.nerve} 不含 ${r}`);
    }
  });

  check('页面节点、连线、损伤按钮都与模型对应', () => {
    assert.strictEqual(set(NODES.map(x => x.id)), set(ALL_NODES), '节点与模型拓扑不一致');
    assert.strictEqual(set(EDGES.map(e => e.from + '>' + e.to)), set(PlexusModel.LINKS.map(([a, b]) => a + '>' + b)));
    assert.strictEqual(set(Object.keys(SPATIAL)), set(ALL_NODES), '有节点缺少空间位置说明');
    const lesions = META.lesionBar.map(b => b.key);
    assert.strictEqual(lesions.length, new Set(lesions).size, '损伤按钮重复');
    assert.strictEqual(set(lesions), set(Object.keys(PlexusModel.LESION_PRESETS)), '损伤按钮与模型不一致');
    for (const id of Object.keys(CLINICAL)) assert(ALL_NODES.has(id), `临床卡片 ${id} 没有对应节点`);
  });

  check('每个损伤部位都有说明文字，默认部位存在', () => {
    for (const [key, preset] of Object.entries(PlexusModel.LESION_PRESETS)) {
      assert(LESIONS[key], `损伤 ${key} 缺少说明`);
      assert(preset.levels.some(l => l.key === preset.defaultLevel), `${key} 的默认部位不存在`);
      assert.strictEqual(set(Object.keys(LESIONS[key].levels)), set(preset.levels.map(l => l.key)), `${key} 的部位与说明不对应`);
      for (const T of Object.values(LESIONS[key].levels))
        for (const f of ['segments', 'motor', 'sensory', 'clinical']) assert(T[f], `${key} 缺少 ${f}`);
    }
  });

  check('肢体图分区与模型靶区一一对应', () => {
    const views = LIMB.views.map(v => v.v);
    const all = Object.entries(LIMB_ZONES).flatMap(([kind, zs]) => zs.map(z => ({ ...z, kind })));
    assert.strictEqual(set(new Set(all.map(z => z.id))), set(PlexusModel.ZONES.map(t => t.id)), '分区与靶区不一致');
    for (const z of all) {
      assert.strictEqual(PlexusModel.zone(z.id).kind, z.kind, `${z.id} 放错了图层`);
      assert(views.includes(z.v) && z.d && z.t && z.lab.length === 3, `${z.id} 的分区数据不完整`);
    }
  });

  check('题库引用的节点、损伤部位都存在，反向题有确定答案', () => {
    for (const q of QUIZ_BANK) {
      if (q.answerNode) { assert(ALL_NODES.has(q.answerNode), `自测题目标 ${q.answerNode} 不存在`); continue; }
      const { key: lesion, level, mode } = q.lesion;
      assert(PlexusModel.LESION_PRESETS[lesion].levels.some(l => l.key === level), `反向题 ${lesion}/${level} 不存在`);
      assert(LIMB_ZONES[mode], `反向题图层 ${mode} 不存在`);
    }
    const qs = [...QUIZ_BANK, ...CASES].map(q => q.q);
    assert.strictEqual(new Set(qs).size, qs.length, '有重复题干');
  });

  check('病例题的描述与模型推出的损伤一致', () => {
    for (const c of CASES) {
      assert(ALL_NODES.has(c.answerNode), `病例答案 ${c.answerNode} 不存在`);
      const L = PlexusModel.lesionAt([c.answerNode]);
      const got = id => L.severity.get(id) || 'none';
      for (const want of ['full', 'partial', 'none'])
        for (const id of c.expect[want] || []) {
          assert(PlexusModel.zone(id), `病例 ${c.answerNode} 引用了不存在的靶区 ${id}`);
          assert.strictEqual(got(id), want, `病例 ${c.answerNode}：${id} 应为 ${want}`);
        }
    }
  });

  check('选择题：每题 4 个不同选项，正确答案唯一', () => {
    const rng = makeRng(42);
    for (let i = 0; i < 200; i++) {
      const type = MCQ_TYPES[i % MCQ_TYPES.length];
      const q = generateMCQ(type, null, rng);
      const ids = q.options.map(o => o.id);
      assert.strictEqual(new Set(ids).size, 4, `${q.key} 选项重复`);
      assert(ids.includes(q.answer), `${q.key} 选项里没有答案`);
      if (type === 'supply') {
        const route = PlexusModel.traceZone(q.subject).nodes;
        assert.strictEqual(ids.filter(id => route.has(id)).length, 1, `${q.key} 有不止一个选项在支配通路上`);
      } else {
        const L = PlexusModel.lesionAt([q.subject]);
        assert.strictEqual(ids.filter(id => L.severity.has(id)).length, 1, `${q.key} 有不止一个选项受累`);
      }
    }
  });

  check('搜索别名指向存在的结构或损伤', () => {
    for (const a of SEARCH_ALIASES) {
      const x = a.action;
      if (x.lesion) assert(PlexusModel.LESION_PRESETS[x.lesion] && (!x.level || PlexusModel.LESION_PRESETS[x.lesion].levels.some(l => l.key === x.level)), a.label);
      else if (x.node) assert(ALL_NODES.has(x.node), a.label);
      else assert(PlexusModel.zone(x.zone), a.label);
    }
  });

  check('损伤名称：父级按解剖类别命名，按钮文字是标题的开头', () => {
    for (const [key, L] of Object.entries(LESIONS)) assert(/损伤$/.test(L.title), `${key} 的标题应是解剖类别：${L.title}`);
    for (const b of META.lesionBar) assert(LESIONS[b.key].title.startsWith(b.label), `按钮「${b.label}」与标题「${LESIONS[b.key].title}」不一致`);
  });

  check('信息框首行：每个损伤部位和节点都有一句结论（≤ 25 字），证据指向 REFS 且记入 docs/sources.md', () => {
    // 字数按显示宽度算：汉字和全角标点算 1，字母数字算半个，空格不算
    const width = t => [...t].reduce((w, c) => w + (c === ' ' ? 0 : /[\x21-\x7e]/.test(c) ? 0.5 : 1), 0);
    const one = (where, x) => {
      assert(x && x.gist, `${where} 缺一句结论（summary.js）`);
      assert(width(x.gist) <= 25, `${where} 的结论超过 25 字（${width(x.gist)}）：${x.gist}`);
      assert(!x.key || (x.key.v && x.key.l), `${where} 的关键数字要有数值和说明`);
      for (const r of x.refs || []) {
        assert(REFS[r], `${where} 的证据 ${r} 不在 REFS 里`);
        assert(SOURCES.includes(r), `${where} 的证据 ${r} 没有记入 docs/sources.md`);
      }
    };
    for (const [key, preset] of Object.entries(PlexusModel.LESION_PRESETS))
      for (const l of preset.levels) one(`损伤 ${key}/${l.key}`, LESION_SUMMARY[key]?.[l.key]);
    for (const nd of NODES) one(`节点 ${nd.id}`, NODE_SUMMARY[nd.id]);
    for (const [r, text] of Object.entries(REFS)) assert(text, `REFS ${r} 缺完整条目`);
  });

  check('自由切断：lesionAt 与预设结果一致', () => {
    for (const [key, preset] of Object.entries(PlexusModel.LESION_PRESETS)) for (const l of preset.levels) {
      const a = PlexusModel.lesion(key, l.key), b = PlexusModel.lesionAt(l.sites, { plane: l.plane });
      assert.strictEqual(JSON.stringify([...a.severity]), JSON.stringify([...b.severity]), `${key}/${l.key}`);
    }
    assert.strictEqual(PlexusModel.lesionAt([]).severity.size, 0);
  });
}

console.log(`通过 ${n} 组通用校验（${atlases.join('、')}）`);
