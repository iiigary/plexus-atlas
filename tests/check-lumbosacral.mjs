// 腰骶丛特有的解剖结论：节段、损伤平面推导。通用的一致性校验见 check-model.mjs。出处见 docs/sources.md「腰骶丛」。
// 用法：node tests/check-lumbosacral.mjs
import assert from 'node:assert';
import { PlexusModel as M, EDGES } from '../js/atlases/lumbosacral/index.js';

let n = 0;
const check = (name, fn) => {
  try { fn(); n++; } catch (e) { console.error(`✗ ${name}`); throw e; }
};
const sev = (L, id) => L.severity.get(id) || 'none';
const expect = (L, want, label) => {
  for (const [s, ids] of Object.entries(want)) for (const id of ids)
    assert.strictEqual(sev(L, id), s, `${label}：${M.zone(id).name} 应为 ${s}`);
};

check('节段标签', () => {
  const want = { femoral: 'L2–L4', obturator: 'L2–L4', lfcn: 'L2–L3', sciatic: 'L4–S3', tibial: 'L4–S3', common_fibular: 'L4–S2',
    sup_gluteal: 'L4–S1', inf_gluteal: 'L5–S2', pudendal: 'S2–S4', ls_trunk: 'L4–L5', saphenous: 'L3–L4', sural: 'S1–S2' };
  for (const [id, s] of Object.entries(want)) assert.strictEqual(M.segLabel(id), s, id);
});

check('L4 分到腰丛和腰骶干两边，L5 只进骶丛', () => {
  assert(M.pathOf('l4', 'femoral') && M.pathOf('l4', 'sciatic').includes('ls_trunk'));
  assert(!M.pathOf('l5', 'femoral') && !M.pathOf('l5', 'obturator'));
});

check('足下垂四个平面：受累范围逐级缩小，胫骨后肌只在前两级受累', () => {
  const chain = [M.lesion('root', 'l5'), M.lesion('sciatic', 'gluteal'), M.lesion('common_fibular', 'neck'), M.lesion('common_fibular', 'deep')];
  chain.forEach((L, i) => assert(L.severity.has('m_tib_ant'), `第 ${i + 1} 级应有胫骨前肌受累`));
  assert.deepStrictEqual(chain.map(L => sev(L, 'm_tib_post')), ['partial', 'full', 'none', 'none']);
  expect(chain[0], { partial: ['m_glut_med', 'm_ext_long'], full: ['d_l5'] }, 'L5 根');
  expect(chain[1], { full: ['m_hamstrings', 'm_triceps_surae', 'm_fibularis'], none: ['m_glut_med', 'm_glut_max'] }, '坐骨神经·臀部');
  expect(chain[2], { full: ['m_fibularis', 's_sup_fib', 's_deep_fib'], none: ['m_biceps_short', 's_lat_calf', 'm_triceps_surae'] }, '腓总·腓骨颈');
  expect(chain[3], { full: ['m_tib_ant', 's_deep_fib'], none: ['m_fibularis', 's_sup_fib'] }, '腓深');
});

check('坐骨神经大腿中段：腘绳肌支已发出，股二头肌短头按受累', () => {
  expect(M.lesion('sciatic', 'thigh'), { none: ['m_hamstrings'], full: ['m_biceps_short', 'm_triceps_surae', 'm_tib_ant'] }, '大腿中段');
});

check('股神经两个平面与 L4 根的区别', () => {
  expect(M.lesion('femoral', 'pelvis'), { full: ['m_iliacus', 'm_quadriceps', 's_saphenous'], none: ['m_psoas', 'm_adductors'] }, '骨盆内');
  expect(M.lesion('femoral', 'inguinal'), { full: ['m_quadriceps', 'm_sartorius'], none: ['m_iliacus', 'm_psoas', 'm_adductors'] }, '腹股沟韧带下');
  expect(M.lesion('femoral', 'saphenous'), { full: ['s_saphenous'], none: ['m_quadriceps', 's_fem_ant'] }, '隐神经');
  expect(M.lesion('root', 'l4'), { partial: ['m_quadriceps', 'm_adductors', 'm_tib_ant'], full: ['d_l4'] }, 'L4 根');
});

check('胫神经：腘窝与踝管', () => {
  expect(M.lesion('tibial', 'popliteal'), { full: ['m_triceps_surae', 'm_tib_post', 'm_foot_intrinsic'], none: ['m_hamstrings', 'm_tib_ant'] }, '腘窝');
  expect(M.lesion('tibial', 'tarsal'), { full: ['m_foot_intrinsic', 's_plantar_med', 's_plantar_lat'], none: ['s_calcaneal', 'm_triceps_surae', 'm_tib_post'] }, '踝管');
});

check('纯感觉神经和臀神经', () => {
  const lfcn = M.lesion('lfcn', 'main');
  assert.deepStrictEqual([...lfcn.severity.keys()], ['s_lfcn']);
  expect(M.lesion('gluteal', 'superior'), { full: ['m_glut_med'], none: ['m_glut_max'] }, '臀上');
  expect(M.lesion('gluteal', 'inferior'), { full: ['m_glut_max'], none: ['m_glut_med'] }, '臀下');
});

check('连线按前股、后股着色', () => {
  const type = (a, b) => EDGES.find(e => e.from === a && e.to === b).type;
  assert.strictEqual(type('l2', 'femoral'), 'post');
  assert.strictEqual(type('l2', 'obturator'), 'ant');
  assert.strictEqual(type('sciatic', 'tibial'), 'ant');
  assert.strictEqual(type('sciatic', 'common_fibular'), 'post');
  assert.strictEqual(type('common_fibular', 'deep_fibular'), 'post');
  assert.strictEqual(type('s1', 'sciatic'), 'main');
});

console.log(`通过 ${n} 组腰骶丛校验`);
