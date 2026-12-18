// 腰骶丛图谱的数据包：模型、页面数据，以及界面上随图谱变化的文字和开关（META）。
// 由 js/atlas.js 按网址参数 ?atlas=lumbosacral 载入；测试直接 import 这个文件。
export { PlexusModel } from './model.js';
export { STAGES, NODES, EDGES, SPATIAL, STAGE_NAMES, nodeMap } from './nodes.js';
export { LIMB, LIMB_ZONES } from './limb.js';
export { LESIONS } from './lesions.js';
export { LESION_SUMMARY, NODE_SUMMARY, REFS } from './summary.js';
export { CLINICAL, SEARCH_ALIASES } from './clinical.js';
export { QUIZ_BANK, CASES } from './quiz.js';
export { LESION_SITES } from './lesion-sites.js';

export const META = {
  id: 'lumbosacral',
  // 帮助浮层「来源与许可」一节（js/help.js 自动在最后加完整许可的链接）
  credits: [
    '仅供学习。3D 周围神经走行：<a href="https://github.com/Z-Anatomy/Models-of-human-anatomy" target="_blank" rel="noopener">Z-Anatomy</a>，CC BY-SA 4.0；骨骼与肌肉网格：<a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html" target="_blank" rel="noopener">BodyParts3D</a> © DBCLS，CC BY 4.0；均有修改',
    '3D 里神经丛内「根 → 神经」的连接、臀下神经和腰大肌肌支为补画；损伤标记按骨性标志定位',
  ],
  storeKey: 'bp-atlas:lumbosacral:v1',
  has3d: true,
  view3d: {
    data: 'assets/lumbosacral-plexus/plexus3d.json',
    meshes: ['assets/lower-limb/meshes', 'assets/lumbosacral-plexus/meshes'],
    caption: '真实走行（神经丛内的连接为补画）· 拖动旋转 · 滚轮缩放 · 右键平移',
    adjustedNote: '：Z-Anatomy 没有腰骶干，用它的坐骨神经盆内段表示',
    // 主要神经按前股 / 后股上色（同通路图的连线颜色）
    colorByDivision: true,
    presets: [
      { cam: 'front', label: '总览', title: '恢复总览（前面观）' }, { cam: 'lateral', label: '外侧' },
      { cam: 'back', label: '后面', title: '看臀部和坐骨神经' }, { cam: 'leg', label: '全腿' },
    ],
  },
  limbMeshes: { main: 'assets/lower-limb/meshes' },
  legend: ['前股', '后股'],
  // 损伤栏：按鉴别分组排列，按钮顺序即数字快捷键 1–9
  lesionBar: [
    { key: 'root', label: '神经根', title: '神经根损伤 · L4、L5、S1，椎间盘突出最常压迫的三条' },
    { key: 'sciatic', label: '坐骨神经', title: '坐骨神经损伤 · 足下垂合并跖屈无力，视部位而定是否屈膝无力' },
    { key: 'common_fibular', label: '腓总神经', title: '腓总神经损伤 · 足下垂，足内翻和跖屈正常' },
    { key: 'tibial', label: '胫神经', title: '胫神经损伤 · 跖屈无力或只有足底麻木，视部位而定' },
    { key: 'femoral', label: '股神经', title: '股神经损伤 · 伸膝无力，或只有小腿内侧麻木，视部位而定' },
    { key: 'obturator', label: '闭孔神经', title: '闭孔神经损伤 · 髋内收无力' },
    { key: 'lfcn', label: '股外侧皮神经', title: '股外侧皮神经损伤 · 感觉异常性股痛' },
    { key: 'gluteal', label: '臀神经', title: '臀神经损伤 · 髋外展或后伸无力' },
  ],
  overview: {
    dTitle: '腰骶丛',
    dSub: 'Lumbosacral Plexus',
    dSegments: 'L1–L4 前支在腰大肌内组成腰丛；L4 的一部分与 L5 合成腰骶干，越过骶骨翼，在梨状肌前面与 S1–S4 前支组成骶丛。',
    dMotor: '股神经管伸膝，闭孔神经管髋内收；臀上、臀下神经管髋外展、后伸；坐骨神经经胫神经、腓总神经支配膝以下全部肌肉。',
    dSensory: '皮节：L1 腹股沟，L2 大腿前部，L3 大腿内侧至膝内侧，L4 小腿内侧，L5 小腿外侧与足背，S1 足底与足外侧，S2 大腿及小腿后侧。各家皮节图不一致，相邻节段重叠很多。',
    dClinical: '这一页的重点是对比损伤平面：同样是足下垂，可来自 L5 神经根、坐骨神经、腓骨颈处的腓总神经或腓深神经；同样是伸膝无力，可来自 L3、L4 神经根或股神经。',
    dSpatial: '腰丛在腰大肌内或其后方形成；骶丛位于梨状肌前面，各神经多经坐骨大孔出骨盆。',
  },
  plexusTags: ctx => [ctx.preganglionic ? '神经根损伤' : '神经丛内损伤'],
  cutNotes(ctx) {
    return ctx.preganglionic ? ['切断点都在神经根：下肢肌肉多由两三个节段共同支配，所以单根受损多为部分无力，感觉按皮节分布。'] : [];
  },
  cutNotesNone: '切断点在神经丛或周围神经，感觉障碍按神经的皮区分布，不按皮节。',
  rootWhy: '神经根损伤：下肢肌肉多由两三个节段共同支配，单根受损时多为「部分」无力。',
  dermatomeHint: '神经丛及周围神经损伤不按皮节分布，请切到「皮区」。',
  limbWord: '下肢图',
};
