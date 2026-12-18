// 臂丛图谱的数据包：模型、页面数据，以及界面上随图谱变化的文字和开关（META）。
// 由 js/atlas.js 按网址参数载入；测试直接 import 这个文件。
export { PlexusModel } from './model.js';
export { STAGES, NODES, EDGES, SPATIAL, STAGE_NAMES, nodeMap } from './nodes.js';
export { LIMB, LIMB_ZONES } from './limb.js';
export { LESIONS } from './lesions.js';
export { LESION_SUMMARY, NODE_SUMMARY, REFS } from './summary.js';
export { LESION_SITES } from './lesion-sites.js';
export { CLINICAL, SEARCH_ALIASES } from './clinical.js';
export { QUIZ_BANK, CASES } from './quiz.js';

export const META = {
  id: 'brachial',
  // 帮助浮层「来源与许可」一节（js/help.js 自动在最后加完整许可的链接）
  credits: [
    '仅供学习。3D 神经与动脉走行：<a href="https://github.com/Z-Anatomy/Models-of-human-anatomy" target="_blank" rel="noopener">Z-Anatomy</a>，CC BY-SA 4.0；骨骼与肌肉网格：<a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html" target="_blank" rel="noopener">BodyParts3D</a> © DBCLS，CC BY 4.0；均有修改',
    '3D 里外侧束、内侧束等少数段为补画',
    '部分病例改编自 <a href="https://github.com/rjg/brachialplexus" target="_blank" rel="noopener">rjg/brachialplexus</a>，MIT',
  ],
  // 本机做题记录的存储键；臂丛沿用最初的键名，已有记录不丢
  storeKey: 'bp-atlas:v1',
  has3d: true,
  // 3D 解剖视图：走行数据、网格、说明文字和预设视角（cameraViews 里的键）
  view3d: {
    data: 'assets/plexus/plexus3d.json',
    meshes: ['assets/limb/meshes', 'assets/plexus/meshes'],
    caption: '真实走行（束段为补画）· 拖动旋转 · 滚轮缩放 · 右键平移',
    adjustedNote: '：上臂近段按教材移到肱动脉内侧',
    presets: [
      { cam: 'front', label: '总览', title: '恢复总览（前面观）' }, { cam: 'top', label: '俯视', title: '看前后束' },
      { cam: 'lateral', label: '外侧' }, { cam: 'back', label: '后面' }, { cam: 'arm', label: '全臂' },
    ],
  },
  // 「肌肉」页的真实网格；extra 只补主包里没有的肌肉（背阔肌）
  limbMeshes: { main: 'assets/limb/meshes', extra: 'assets/plexus/meshes' },
  // 损伤栏：按钮顺序即数字快捷键 1–9
  lesionBar: [
    { key: 'erb', label: '上臂丛', title: '上臂丛损伤（C5–C6）· Erb 麻痹、侍者小费手' },
    { key: 'klumpke', label: '下臂丛', title: '下臂丛损伤（C8–T1）· Klumpke 麻痹' },
    { key: 'radial', label: '桡神经', title: '桡神经损伤 · 垂腕或垂指，视部位而定' },
    { key: 'median', label: '正中神经', title: '正中神经损伤 · 猿手、祝福手、OK 征异常，视部位而定' },
    { key: 'ulnar', label: '尺神经', title: '尺神经损伤 · 爪形手' },
    { key: 'axillary', label: '腋神经', title: '腋神经损伤 · 方肩' },
    { key: 'long_thoracic', label: '胸长神经', title: '胸长神经损伤 · 翼状肩胛' },
    { key: 'musculocutaneous', label: '肌皮神经', title: '肌皮神经损伤 · 屈肘、旋后无力，或只有前臂外侧麻木，视部位而定' },
  ],
  // 底部详情在什么都没选时的总览
  overview: {
    dTitle: '臂丛神经',
    dSub: 'Brachial Plexus',
    dSegments: '由 C5–C8 及 T1 脊神经前支组成，经前、中斜角肌间隙穿出，跨越第 1 肋进入腋窝。',
    dMotor: '前股系统（外侧束、内侧束）主要支配屈肌群；后股系统全部汇合为后束，支配伸肌群。',
    dSensory: '皮节：C5 肩及臂外侧，C6 前臂外侧与拇指，C7 中指，C8 小指与前臂内侧远端，T1 臂内侧。',
    dClinical: '上臂丛损伤（Erb）累及肩外展与屈肘；下臂丛损伤（Klumpke）累及手内在肌。',
    dSpatial: '三干的后股向深面汇合于腋动脉后方形成后束；前股居于动脉前方形成外侧束与内侧束，并在动脉前方合成“M”形正中神经。',
  },
  // 非神经干的损伤（根、干、束）在详情里加的标签
  plexusTags: ctx => [ctx.preganglionic ? '节前（根性）损伤' : '节后损伤', `Horner 征：${ctx.horner ? '有' : '无'}`],
  // 手动切断时详情「临床」一栏的说明
  cutNotes(ctx) {
    const notes = [];
    if (ctx.horner) notes.push('T1 根在发出白交通支之前受损，伴同侧 Horner 综合征。');
    if (ctx.preganglionic) notes.push('全部切断点都在根部，按根性撕脱（节前）演示：麻木区的感觉神经动作电位保留，不能自行恢复。根部附近的节后断裂也会有同样的瘫痪范围，要靠肌电图和影像区分。');
    return notes;
  },
  cutNotesNone: '切断点都在节后（干、股、束或周围神经）。',
  // 上肢图下方「原因」一行：全部切断点都在根时
  rootWhy: '根部（节前）损伤：直接从神经根发出的旁支也一并受累。',
  // 「皮节」页上看非皮节性损伤时的提示
  dermatomeHint: '束及周围神经损伤不按皮节分布，请切到「皮区」。',
  // 3D 视图、反向题提示里的叫法
  limbWord: '上肢图',
};
