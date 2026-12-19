// 枕下肌群页的全部数据：网格部件归属、骨性标志、关节、肌肉、补画的神经、视角、四个主题和临床卡片。
// 坐标：cm，x 向患者左侧，y 向上，z 向前；原点为八条枕下肌的包围盒中心（与 assets/suboccipital/meshes.json 一致）。
// 坐标都是用 tools/suboccipital-landmarks.mjs 在网格上量出来的，网格重新生成后要重量。
// 文字的出处见 docs/sources.md「枕下肌群」一节。

export const MESH_BASE = 'assets/suboccipital/meshes';

// ---------- 刚体节段：从下往上成链，每个节段相对下一个节段转动 ----------
export const SEGMENTS = ['t1', 'c7', 'c6', 'c5', 'c4', 'c3', 'c2', 'c1', 'skull'];
export const SEGMENT_NAMES = { t1: 'T1', c7: 'C7', c6: 'C6', c5: 'C5', c4: 'C4', c3: 'C3', c2: '枢椎（C2）', c1: '寰椎（C1）', skull: '颅骨' };

// 网格部件 → 节段。颅骨各块（meshes.json 里 kind 为 rib 的参照件）都归颅骨
const BONE_SEGMENT = {
  'first thoracic vertebra': 't1', 'seventh cervical vertebra': 'c7', 'sixth cervical vertebra': 'c6',
  'fifth cervical vertebra': 'c5', 'fourth cervical vertebra': 'c4', 'third cervical vertebra': 'c3',
  axis: 'c2', atlas: 'c1', 'occipital bone': 'skull',
};
export const segmentOfPart = p => BONE_SEGMENT[p.key] || (p.kind === 'rib' ? 'skull' : null);

// ---------- 骨性标志（tools/suboccipital-landmarks.mjs） ----------
export const LANDMARKS = {
  densTip: [-0.08, 1.43, 2.96],          // 齿突尖：枢椎最高点
  densCentroid: [-0.09, 0.9, 2.76],      // 齿突：最高点以下 1.2 cm 内、中线 ±0.8 cm 的顶点重心
  densBase: [-0.08, 0.01, 3.06],
  condyleR: [-1.66, 1.77, 1.23],         // 枕髁：枕骨最低 0.7 cm 的顶点，按左右分
  condyleL: [1.66, 1.75, 1.22],
  atlasPostTubercle: [-0.01, 0.38, -0.51],
  atlasTPR: [-4.12, 0.58, 2.42],         // 寰椎横突尖（最外侧点）
  atlasTPL: [4.03, 0.47, 2.37],
  axisSpinous: [-0.26, -2.8, -0.91],     // 枢椎棘突尖（中线最后点）
};

// ---------- 关节 ----------
// pivot 为转动中心，axes 为各运动的转轴（单位向量）。正角度：屈 = 低头，转 = 面向患者左侧。
// 下颈段（C2/C3 … C7/T1）：转动中心取上下椎体前 35% 顶点的中点（椎间盘中心），只用于「头前伸」和「屈颈」，幅度为示意。
// 寰枢（C1/C2）：转轴取齿突中轴（齿突基底 → 齿突尖），过齿突重心。
// 枕寰（C0/C1）：屈伸轴为左右方向，过两侧枕髁中点上方 1.2 cm。Como 2024 测得枕寰转轴平均在枕髁上方 7–18 mm。
const X = [1, 0, 0];
const lower = (seg, parent, y, z) => ({ seg, parent, pivot: [0, y, z], axes: { flex: X } });
export const JOINTS = [
  lower('c7', 't1', -9.6, 2.91),
  lower('c6', 'c7', -7.99, 3.38),
  lower('c5', 'c6', -6.51, 3.58),
  lower('c4', 'c5', -4.8, 3.48),
  lower('c3', 'c4', -3.41, 3.22),
  lower('c2', 'c3', -1.83, 3.0),
  { seg: 'c1', parent: 'c2', pivot: [-0.09, 0.9, 2.76], axes: { flex: X, rot: [0, 0.9975, -0.0702] } },
  { seg: 'skull', parent: 'c1', pivot: [0, 2.96, 1.22], axes: { flex: X } },
];

// ---------- 运动幅度（度） ----------
export const RANGE = {
  // 点头：枕寰屈伸全程约 18°（Como 2024：17.9 ± 6.9°），滑杆两端各取一半
  nod: 9,
  // 转头：寰枢每侧约 36°（Ishii 2004：36.2 ± 4.5°）。本页只画主运动，不画伴随的侧屈和伸展
  rot: 36,
  // 头前伸（示意）：下颈段共屈 20°，上颈段伸展同样角度以保持视线水平，枕寰与寰枢按 3 : 2 分配
  fhpLower: 20, fhpOA: 12, fhpAA: 8,
  // 屈颈（屈曲旋转试验的起始位，示意）：下颈段共屈 36°，枕寰屈 9°
  flexLower: 36, flexOA: 9,
  // 屈颈后寰枢的旋转减少约 16%（Takasaki 2011：16.3%），满屈时每侧约 30°
  flexRotLoss: 0.163,
  // 屈曲旋转试验「阳性示例」：受限侧（本页设为右侧）停在约 25°（Hall 2010 颈源性头痛组受限侧均值），只作示意
  frtLimited: 25,
  // 屈曲旋转试验的阳性界值（Hall 2010：30°），在扇形上画成虚线；注意它是整个头颈的转角，扇形是寰枢转角
  frtCutoff: 30,
};

// ---------- 肌肉 ----------
// from / to 为起点、止点所在的节段；ATTACH 为附着区中心：离骨 < 0.3 cm 的肌肉顶点的重心
// 信息框的三格（2026-12-19）：nod 点头时长度（short 仰头缩短、低头拉长 / same 不变），rot 转头时（ipsi 向同侧缩短、对侧拉长 / same 几乎不变），
//   tri 与枕下三角的关系（medial 在三角内侧、不参与围成 / sm 内上边 / sl 外上边 / il 外下边）。依据见 docs/sources.md 2026-12-19 各行，模型长度面板逐条对过
export const MUSCLES = [
  {
    id: 'rcpmin', name: '头后小直肌', en: 'Rectus capitis posterior minor', from: 'c1', to: 'skull',
    origin: '寰椎后弓的后结节', insertion: '枕骨下项线内侧部及其与枕骨大孔之间的骨面',
    action: '伸头（寰枕关节）', nerve: '枕下神经（C1 后支）',
    note: '四条里最靠内侧、最短的一条，只跨过寰枕关节。',
    nod: 'short', rot: 'same', tri: 'medial',
    evidence: ['在体测量：枕寰每侧轴向旋转只有 1.7 ± 1.5°，寰枢有 36.2 ± 4.5°，所以只跨寰枕关节的肌肉转头时长度几乎不变。', '枕下三角的三条边是头后大直肌、头上斜肌、头下斜肌，头后小直肌不在其中。'], refs: ['Ishii 2004'],
  },
  {
    id: 'rcpmaj', name: '头后大直肌', en: 'Rectus capitis posterior major', from: 'c2', to: 'skull',
    origin: '枢椎棘突', insertion: '枕骨下项线外侧部及其下方的骨面',
    action: '伸头；使头转向同侧', nerve: '枕下神经（C1 后支）',
    note: '起点比头后小直肌低一节，跨过寰枕、寰枢两个关节。',
    nod: 'short', rot: 'ipsi', tri: 'sm',
    evidence: ['在体测量：寰枢每侧轴向旋转 36.2 ± 4.5°，头后大直肌跨过寰枢关节，随转头变长变短。'], refs: ['Ishii 2004'],
  },
  {
    id: 'ocs', name: '头上斜肌', en: 'Obliquus capitis superior', from: 'c1', to: 'skull',
    origin: '寰椎横突', insertion: '枕骨上、下项线之间的外侧部，头半棘肌止点外侧，与头后大直肌止点部分重叠',
    action: '伸头；使头侧屈向同侧', nerve: '枕下神经（C1 后支）',
    note: '从外侧的寰椎横突斜向后上，止于颅骨。',
    nod: 'short', rot: 'same', tri: 'sl',
    evidence: ['在体测量：枕寰每侧轴向旋转只有 1.7 ± 1.5°，寰枢有 36.2 ± 4.5°，所以只跨寰枕关节的肌肉转头时长度几乎不变。'], refs: ['Ishii 2004'],
  },
  {
    id: 'oci', name: '头下斜肌', en: 'Obliquus capitis inferior', from: 'c2', to: 'c1',
    origin: '枢椎棘突及邻近椎弓板', insertion: '寰椎横突',
    action: '使寰椎连同头转向同侧（寰枢关节）', nerve: '枕下神经（C1 后支）',
    note: '四条里唯一不附着于颅骨的一条。',
    nod: 'same', rot: 'ipsi', tri: 'il',
    evidence: ['在体测量：寰枢每侧轴向旋转 36.2 ± 4.5°，头下斜肌跨过寰枢关节，随转头变长变短。'], refs: ['Ishii 2004'],
  },
];
export const muscleById = Object.fromEntries(MUSCLES.map(m => [m.id, m]));
export const SIDE_NAME = { r: '右', l: '左' };
export const MUSCLE_KEYS = MUSCLES.flatMap(m => ['r', 'l'].map(s => `${m.id}_${s}`)); // 与网格的 zone 一致

export const ATTACH = {
  rcpmin_r: { o: [-0.24, 0.36, -0.36], i: [-1.4, 2.3, -2.29] },
  rcpmin_l: { o: [0.19, 0.32, -0.49], i: [1.32, 2.29, -2.29] },
  rcpmaj_r: { o: [-0.17, -2.01, -0.62], i: [-3.11, 2.15, -1.02] },
  rcpmaj_l: { o: [0.28, -2.2, -0.89], i: [3.13, 2.14, -0.97] },
  ocs_r: { o: [-3.99, 0.67, 2.26], i: [-3.71, 2.42, -1.13] },
  ocs_l: { o: [4.06, 0.54, 2.24], i: [3.8, 2.4, -0.97] },
  oci_r: { o: [-0.36, -2.41, -0.65], i: [-3.82, 0.36, 2.5] },
  oci_l: { o: [0.27, -2.48, -0.65], i: [3.99, 0.25, 2.43] },
};

// ---------- 非刚体部件（椎动脉、浅层肌、补画的神经）按高度绑到相邻两个节段 ----------
// 每个节段一个参考高度（椎体中心或寰椎重心；颅骨取枕髁上方），两个参考高度之间线性过渡
export const SEGMENT_LEVEL = { t1: -10.55, c7: -8.65, c6: -7.26, c5: -5.72, c4: -4.05, c3: -2.67, c2: -0.43, c1: 0.73, skull: 2.3 };

// ---------- 补画的神经（两个开放数据集都没有，按骨性标志和文献描述画，位置为示意） ----------
// 只写右侧的控制点，左侧按 x 取反。每个点注明绑定的节段：骨骼转动时神经跟着该节段走
export const NERVES = [
  {
    id: 'subocc', name: '枕下神经', en: 'Suboccipital nerve（C1 后支）',
    text: '在枕骨与寰椎后弓之间穿出，走在椎动脉与寰椎后弓之间，进入枕下三角，支配四条枕下肌。',
    // 起点：寰椎后弓上缘（x = −1 处后弓高 0.63–0.89 cm）与其上方的椎动脉（y ≈ 1.0–1.5 cm）之间
    trunk: [
      { p: [-1.7, 1.0, 0.9], seg: 'c1' },
      { p: [-2.3, 0.85, 0.1], seg: 'c1' },
      { p: [-2.8, 0.6, -0.2], seg: 'c1' },
    ],
    // 肌支：末端放在各肌深面
    branches: [
      [{ p: [-2.3, 0.85, 0.1], seg: 'c1' }, { p: [-2.0, 0.7, -0.45], seg: 'c2' }],   // → 头后大直肌
      [{ p: [-2.0, 0.95, 0.4], seg: 'c1' }, { p: [-1.1, 1.3, -1.1], seg: 'c1' }],    // → 头后小直肌
      [{ p: [-2.8, 0.6, -0.2], seg: 'c1' }, { p: [-3.5, 1.3, 0.2], seg: 'c1' }],     // → 头上斜肌
      [{ p: [-2.8, 0.6, -0.2], seg: 'c1' }, { p: [-2.6, -0.5, 0.35], seg: 'c2' }],   // → 头下斜肌
    ],
  },
  {
    id: 'gon', name: '枕大神经', en: 'Greater occipital nerve（C2 后支内侧支）',
    text: '在枕下三角下方、头下斜肌深面穿出，绕过头下斜肌转向上行，穿头半棘肌，再穿斜方肌或其腱膜，到达枕部头皮。',
    // 依据：Lainé 2022（绕头下斜肌、穿头半棘肌）；位置按网格量取（右侧，x = −1.9 附近）：
    //   头下斜肌下缘 y ≈ −2.0（z ≈ 0.1–0.6），后面 z ≈ −0.1；头后大直肌后面 y = 0–1 处 z ≈ −1.6 到 −1.8；
    //   头半棘肌 y = 1.5 处 z ≈ −1.5 到 −2.0，y = 2.5–3 处后面 z ≈ −3.1，止于 y ≈ 3；颅骨后面 y = 4、5、6 处 z ≈ −4.5、−5.5、−5.8。
    //   出头半棘肌以后贴颅骨外 0.3–0.4 cm 上行（斜方肌与皮下组织没有网格），不再离开颅骨面。
    trunk: [
      { p: [-2.3, -0.8, 1.5], seg: 'c2' },     // C2 后支内侧支：头下斜肌深面
      { p: [-2.1, -2.3, 0.75], seg: 'c2' },    // 绕头下斜肌下缘
      { p: [-1.95, -2.35, -0.05], seg: 'c2' },
      { p: [-1.9, -1.6, -0.45], seg: 'c2' },   // 头下斜肌后面、头半棘肌前面（卡压点 1）
      { p: [-1.85, -0.4, -1.75], seg: 'c2' },  // 贴头后大直肌后面上行
      { p: [-1.85, 0.7, -2.0], seg: 'c1' },
      { p: [-1.9, 1.4, -1.85], seg: 'c1' },    // 穿入头半棘肌（卡压点 2）
      { p: [-2.0, 2.6, -2.75], seg: 'skull' }, // 在头半棘肌内
      { p: [-2.1, 3.3, -3.45], seg: 'skull' }, // 穿出头半棘肌
      { p: [-2.2, 4.2, -4.95], seg: 'skull' }, // 出肌后贴颅骨上行，画到这里为止，再往上已是皮下，在三角页视角里会伸出画面
    ],
    branches: [],
  },
];

// ---------- 枕大神经的两个最深的卡压点（Janis 2010），右侧坐标，左侧按 x 取反；与上面的走行点重合 ----------
export const COMPRESSION = [
  { id: 'cp1', n: 1, name: '头下斜肌与头半棘肌之间', p: [-1.9, -1.6, -0.45], seg: 'c2' },
  { id: 'cp2', n: 2, name: '穿入头半棘肌处', p: [-1.9, 1.4, -1.85], seg: 'c1' },
];

// ---------- 枕下三角的三个角（右侧；左侧按 x 取反），画成虚线框 ----------
// 上角：头后大直肌与头上斜肌在枕骨止点处相会；内下角：头后大直肌与头下斜肌同起于枢椎棘突；外角：头上斜肌与头下斜肌同附着于寰椎横突
export const TRIANGLE = [
  { p: [-3.35, 2.05, -1.2], seg: 'skull' },
  { p: [-0.6, -1.9, -0.8], seg: 'c2' },
  { p: [-3.8, 0.5, 2.2], seg: 'c1' },
];

// ---------- 视角 ----------
// dir：从观察点指向镜头的方向；dist：距离（cm）；target：看向的点（默认枕下肌群中心上方 0.4 cm）；
// follow：按这个姿势算出寰椎的位置作为 target（屈颈后头前移，镜头要跟过去）；hidden：不出按钮，只供主题和卡片调用
export const CAMS = {
  back: { label: '后面', dir: [0, -0.32, -1], dist: 24 },
  right: { label: '右侧面', dir: [-1, 0.05, -0.12], dist: 40 },
  top: { label: '上面', dir: [0, 1, -0.02], dist: 22, target: [0, 0.4, 0.6] },
  obliqueR: { label: '右后斜', dir: [-0.7, -0.2, -0.72], dist: 24, shift: 90 }, // 颅骨朝右伸，多让一些
  far: { label: '全貌', dir: [-0.5, 0.15, -0.85], dist: 60, target: [0, -1.5, 0] },
  // 结构页选中肌肉：与后面观同一景别稍近，略转向右侧（文字标签都在右侧）
  near: { label: '后面近景', dir: [-0.22, -0.3, -1], dist: 21, target: [-0.5, 0.3, 0], hidden: true },
  // 运动页的侧面：推近到枕骨下缘至 C3，枕下肌是画面主体；颅骨和下颌朝右伸：稍拉远、模型多让 150 像素，渐隐区里只剩背景
  side: { label: '侧面近景', dir: [-1, 0.08, -0.25], dist: 26, target: [0, -0.2, 0.2], hidden: true, shift: 150 },
  // 头前伸：右侧面拉远，把颅骨到 C7 整段放进画面
  fhp: { label: '头前伸', dir: [-1, 0.06, -0.08], dist: 58, target: [0, -2.6, 0.6], hidden: true },
  // 屈曲旋转试验：右后上方俯看（演示时隐藏颅骨），镜头跟着屈颈后的寰椎
  frt: { label: '屈曲旋转', dir: [-0.35, 0.8, -0.48], dist: 30, follow: { flex: 1 }, hidden: true },
  // 枕大神经：右后方稍偏外，看神经绕头下斜肌、穿头半棘肌
  gon: { label: '枕大神经', dir: [-0.8, 0.1, -0.6], dist: 24, target: [-1.6, 1.4, -1.2], hidden: true, shift: 110 },
};

const P0 = { nod: 0, rot: 0, fhp: 0, flex: 0 };

// ---------- 四个主题 ----------
// 进入主题时按 cam、layers、pose 摆好一次，之后自由转动。lengths：画布右下角显示肌肉长度面板。
// items：信息栏的条目，按顺序构成导览；同一时间只显示一条，分三层：
//   conclusion 结论（≤ 25 字）+ key 关键数字 { v 数字, l 说明 } + tags 限定语（一行灰字）
//   points 要点（2–3 条短句）；evidence 证据（点「证据」展开）+ refs 文献
// 选中条目时模型响应：focus 高亮肌肉，muscle 选中肌肉（显示起止点），see 突出某个结构，cam 换视角，layers 改图层，
//   demo 时间轴演示，lengthRef 长度的参照姿势，arcs 转角扇形，skullGhost 颅骨半透明
// hot：模型上编号热点的位置（右侧）：{ p, seg } 为节段坐标；{ muscle } 取该肌右侧起止点连线中点；{ tri: true } 取右侧枕下三角中心
const muscleItem = m => ({
  id: m.id, title: m.name, muscle: m.id, conclusion: m.note, hot: { muscle: m.id }, cam: 'near',
  evidence: m.evidence, refs: m.refs,
});
export const TOPICS = [
  {
    id: 'structure', label: '结构', cam: 'back', pose: P0, lengths: false,
    layers: { superficial: false, skull: true, triangle: false, subocc: false, gon: false, artery: true },
    lead: '颈后最深层，左右各四条，连接枕骨、寰椎和枢椎。点编号或模型上的肌肉看详情。',
    items: [
      ...MUSCLES.map(muscleItem),
      { id: 'atlas', title: '寰椎（C1）', cam: 'top', layers: { skull: false }, see: 'atlas', hot: { p: [-3.4, 0.7, 2.2], seg: 'c1' },
        conclusion: '颅骨在寰椎上点头，寰椎在枢椎上转头。',
        points: ['没有椎体，是一个骨环，托着颅骨', '点头发生在它和颅骨之间（枕—寰）'] },
      { id: 'axis', title: '枢椎（C2）', cam: 'top', layers: { skull: false }, see: 'axis', hot: { p: [-0.25, -3.25, -1.05], seg: 'c2' }, // 枢椎棘突尖下后方，后面观可见
        conclusion: '颅骨在寰椎上点头，寰椎在枢椎上转头。',
        points: ['向上伸出齿突，寰椎绕齿突转动', '转头发生在它和寰椎之间（寰—枢）'] },
    ],
  },
  {
    id: 'motion', label: '运动', cam: 'side', pose: P0, lengths: true,
    layers: { superficial: false, skull: true, triangle: false, subocc: false, gon: false, artery: true },
    lead: '点头在枕—寰，转头在寰—枢。拖时间轴或滑杆，看肌肉长度怎么变。',
    items: [
      { id: 'nod', title: '点头', cam: 'side', layers: { skull: true }, demo: 'nod',
        conclusion: '点头发生在枕—寰之间。', key: { v: '约 18°', l: '全程' }, tags: ['个体差异较大'],
        points: ['仰头时止于颅骨的三条肌肉缩短，低头时拉长', '头下斜肌不跨寰枕关节，长度不变'],
        evidence: ['在体测量：枕寰屈伸全程 17.9 ± 6.9°；转轴在枕髁上方 7–18 mm。'], refs: ['Como 2024'] },
      { id: 'rot', title: '转头', cam: 'top', layers: { skull: false }, demo: 'rot',
        conclusion: '转头发生在寰—枢之间。', key: { v: '每侧约 36°', l: '颅骨与寰椎之间只有约 2°' },
        points: ['向右转：右侧头下斜肌、头后大直肌缩短', '同时左侧这两条拉长'],
        evidence: ['在体测量：寰枢每侧轴向旋转 36.2 ± 4.5°，枕寰 1.7 ± 1.5°。'], refs: ['Ishii 2004'] },
    ],
  },
  {
    id: 'triangle', label: '三角与神经', cam: 'obliqueR', pose: P0, lengths: false, tour: 2,
    layers: { superficial: false, skull: true, triangle: true, subocc: true, gon: true, artery: true },
    lead: '三条肌肉围成枕下三角，里面有椎动脉和枕下神经。',
    // table：一句话的条目合成一张表（2026-12-19），group 是表里的分组；有要点的条目（枕大神经）仍单独成框，在表里占一行
    table: true,
    items: [
      { id: 'edges', group: '枕下三角', title: '三条边', focus: ['rcpmaj', 'ocs', 'oci'], see: 'triangle', cam: 'obliqueR', hot: { tri: true },
        conclusion: '内上头后大直肌，外上头上斜肌，外下头下斜肌。' },
      { id: 'floor', group: '枕下三角', title: '底与顶', see: 'floor', cam: 'obliqueR', hot: { p: [-1.6, 0.3, -0.2], seg: 'c1' },
        conclusion: '底是寰枕后膜和寰椎后弓，表面盖着头半棘肌。' },
      { id: 'artery', group: '三角里', title: '椎动脉', see: 'artery', cam: 'obliqueR', hot: { p: [-2.9, 1.25, 1.6], seg: 'c1' },
        conclusion: '椎动脉第三段（V3）走在寰椎后弓上面。' },
      { id: 'subocc', group: '三角里', title: '枕下神经', see: 'subocc', cam: 'obliqueR', hot: { p: [-3.5, 1.3, 0.2], seg: 'c1' }, // 到头上斜肌的肌支末端，避开三角中心的热点
        conclusion: '在椎动脉与寰椎后弓之间穿出，支配四条枕下肌。', tags: ['C1 后支'] },
      { id: 'gon', group: '枕大神经', title: '枕大神经', see: 'gon', cam: 'gon', hot: { p: [-2.1, 3.3, -3.45], seg: 'skull' },
        conclusion: '枕大神经绕头下斜肌、穿头半棘肌上行。', key: { v: '6 个', l: '沿途卡压点' },
        tags: ['25 个标本（卡压点）', '小样本 n=4（穿行比例）', '神经为示意'],
        points: ['最深一处在头下斜肌与头半棘肌之间', '第二处是穿入头半棘肌的位置', '穿斜方肌本身占 75%，穿其腱膜占 25%'],
        evidence: [
          '一项小样本解剖研究（4 具标本）中，枕大神经都绕过头下斜肌、穿过头半棘肌；穿斜方肌本身的占 75%，穿其腱膜的占 25%。',
          '另一项研究解剖了 25 个头颈标本，描述了沿途 6 个卡压点，最深的是头下斜肌与头半棘肌之间，其次是它穿入头半棘肌处。',
          '本页的枕下神经和枕大神经是按骨性标志补画的，位置为示意。',
        ],
        refs: ['Lainé 2022', 'Janis 2010'] },
      { id: 'cp1', group: '枕大神经', title: '卡压点 1', see: 'cp1', cam: 'gon', hot: { p: [-1.9, -1.6, -0.45], seg: 'c2' },
        conclusion: '头下斜肌与头半棘肌之间，最深的一处。' },
      { id: 'cp2', group: '枕大神经', title: '卡压点 2', see: 'cp2', cam: 'gon', hot: { p: [-1.9, 1.4, -1.85], seg: 'c1' },
        conclusion: '穿入头半棘肌处，由深到浅第二处。' },
    ],
  },
  {
    id: 'clinic', label: '临床', cam: 'fhp', pose: P0, lengths: true,
    layers: { superficial: false, skull: true, triangle: false, subocc: false, gon: false, artery: true },
    lead: '三个临床话题。选一个，模型会摆好姿势和视角。',
    items: [
      { id: 'fhp', title: '头前伸', cam: 'fhp', demo: 'fhp', layers: { skull: true },
        conclusion: '头前伸时枕下肌处在缩短位，而且更用力。',
        key: { v: '11% → 35%', l: '头后小直肌肌电（最大自主收缩的百分比）；头后大直肌 14% → 39%' },
        tags: ['体外模型', '20 名无症状者', '相关研究，非因果'],
        points: ['下颈段屈曲，枕—寰—枢伸展，视线保持水平', '所有颈部肌肉里枕下肌缩短最多', '紧张型头痛患者头前伸更明显，触发点更常见'],
        evidence: [
          '体外模型：头前移时下颈段屈曲、枕—寰—枢伸展，以保持视线水平；所有颈部肌肉里枕下肌缩短最多。',
          '头从中立位前伸时，头后小直肌的肌电活动由约 11% 升到约 35% 最大自主收缩，头后大直肌由约 14% 升到约 39%（20 名无症状者，肌内细丝电极）。',
          '慢性紧张型头痛患者的头前伸程度大于对照组，且更常见枕下肌活动性触发点。这是相关研究，不能说明姿势是头痛的原因。',
        ],
        refs: ['Patwardhan 2018', 'Hallgren 2017', 'Fernández-de-las-Peñas 2006'] },
      { id: 'frt', title: '屈曲旋转试验', cam: 'frt', demo: 'frt', layers: { skull: true }, skullGhost: true, lengthRef: { flex: 1 }, arcs: true,
        conclusion: '屈颈后转头，测的主要是寰枢关节。',
        key: { v: '25° 对 42°', l: '受限侧旋转幅度：颈源性头痛 对 偏头痛' },
        tags: ['60 人研究', '参照标准不完善，准确性可能被高估', '正常值随年龄下降'],
        points: ['先被动屈颈到最大，再左右旋转比较两侧', '屈颈后 C1–C2 旋转只少约 16%，C2–C3 以下少 61–77%'],
        evidence: [
          '磁共振测量：屈颈后 C1–C2 的旋转只减少约 16%，C2–C3 以下减少 61–77%，支持该试验主要反映寰枢关节的活动度。',
          '一项 60 人的研究：受限侧旋转幅度颈源性头痛组平均约 25°，偏头痛组约 42°；以 30° 为阳性界值，有经验的检查者 85% 判断正确。',
          '有作者指出，这些研究的参照标准（手法检查）并不完善，试验的诊断准确性可能被高估；正常值还随年龄下降。',
          '治疗研究：C1–C2 自我 SNAG 练习、头下斜肌干针都报告过寰枢旋转幅度的短期改善。',
          '模型里的扇形是寰椎相对枢椎的转角：屈颈后每侧约 30°（按少约 16% 计算）。临床上量的是整个头颈的转角，数值不能直接对照；阳性示例把一侧画成停在约 25°，只作示意。',
        ],
        refs: ['Takasaki 2011', 'Hall 2010', 'Paquin 2022', 'Schäfer 2020', 'Hall 2007', 'Chys 2025'] },
      { id: 'proprio', title: '本体感觉', cam: 'back', see: 'spindle', layers: { skull: true },
        conclusion: '三种枕下肌里，头下斜肌的肌梭最密。',
        key: { v: '约 242 个/克', l: '头下斜肌肌梭密度（头上斜肌约 190，头后直肌约 98）' },
        tags: ['胎儿标本', '综述推论'],
        points: ['深层肌的本体感觉参与头眼协调和姿势控制', '枕下肌改变、异常头位被认为与颈源性头晕有关'],
        evidence: [
          '胎儿标本中枕下肌的肌梭密度：头下斜肌约 242 个/克，头上斜肌约 190 个/克，头后直肌约 98 个/克。',
          '颈部深层肌的本体感觉输入参与头眼协调和姿势控制。枕下肌结构或功能改变、异常头部姿势被认为与颈源性头晕有关，目前主要来自综述推论。',
        ],
        refs: ['Kulkarni 2001', 'Sung 2022'] },
    ],
  },
];
export const topicById = Object.fromEntries(TOPICS.map(t => [t.id, t]));
export const ALL_ITEMS = TOPICS.flatMap(t => t.items);

// ---------- 时间轴演示：阶段为 [姿势, 时长 ms, 节点名（字幕短版）, 字幕]；第一段从中立位出发 ----------
// 播放结束停在最后一帧
export const DEMOS = {
  nod: [
    [{ nod: -1 }, 1300, '仰头', '仰头：止于颅骨的三条肌肉缩短'],
    [{ nod: 0 }, 1000, '中立', '回到中立'],
    [{ nod: 1 }, 1300, '低头', '低头：这三条拉长；头下斜肌不跨寰枕关节，始终不变'],
  ],
  rot: [
    [{ rot: 1 }, 1500, '右转', '向右转：右侧头下斜肌、头后大直肌缩短，左侧拉长'],
    [{ rot: 0 }, 1100, '中立', '回到中立'],
    [{ rot: -1 }, 1500, '左转', '向左转：左侧这两条缩短，右侧拉长'],
  ],
  fhp: [
    [{ fhp: 1 }, 2400, '前伸', '头前移：下颈段屈曲，枕—寰—枢伸展，视线保持水平'],
  ],
  frt: [
    [{ flex: 1 }, 1500, '屈颈', '① 先把颈部屈到最大，长度从这里算起'],
    [{ flex: 1, rot: 1 }, 1600, '右转', '② 再向右转'],
    [{ flex: 1, rot: -1 }, 2400, '左转', '② 再向左转'],
    [{ flex: 1, rot: 0 }, 1300, '比较', '③ 比较两侧转角'],
  ],
};

// 肌梭密度（Kulkarni 2001，胎儿标本，个/克）：本体感觉条目按它分三档着色、写标签。头后直肌原文合并报告
export const SPINDLE = { oci: 242, ocs: 190, rcpmaj: 98, rcpmin: 98 };
// 文献把头后大、小直肌合在一起测（「头后直肌」），所以两条用同一个数，标签只标一次
export const SPINDLE_NAME = { oci: '头下斜肌', ocs: '头上斜肌', rcpmaj: '头后直肌（大、小合计）' };

// 文献简表（卡片里按「作者 年份」引用）
export const REFS = {
  'Como 2024': 'Como CJ 等. J Biomech 2024. doi:10.1016/j.jbiomech.2024.112236',
  'Ishii 2004': 'Ishii T 等. Spine 2004. doi:10.1097/01.brs.0000116998.55056.3c',
  'Patwardhan 2018': 'Patwardhan AG 等. Eur Spine J 2018. doi:10.1007/s00586-017-5367-1',
  'Hallgren 2017': 'Hallgren RC 等. J Am Osteopath Assoc 2017. doi:10.7556/jaoa.2017.004',
  'Fernández-de-las-Peñas 2006': 'Fernández-de-las-Peñas C 等. Headache 2006. doi:10.1111/j.1526-4610.2006.00288.x',
  'Takasaki 2011': 'Takasaki H 等. Man Ther 2011. doi:10.1016/j.math.2010.10.002',
  'Hall 2010': 'Hall TM 等. J Headache Pain 2010. doi:10.1007/s10194-010-0222-3',
  'Paquin 2022': 'Paquin JP 等. Arch Physiother 2022. doi:10.1186/s40945-022-00153-2',
  'Schäfer 2020': 'Schäfer AGM 等. Ther Adv Musculoskelet Dis 2020. doi:10.1177/1759720X20964139',
  'Hall 2007': 'Hall T 等. J Orthop Sports Phys Ther 2007. doi:10.2519/jospt.2007.2379',
  'Chys 2025': 'Chys M 等. J Clin Med 2025. doi:10.3390/jcm14186619',
  'Kulkarni 2001': 'Kulkarni V 等. Neurol India 2001. PMID 11799407',
  'Sung 2022': 'Sung YH. Medicina (Kaunas) 2022. doi:10.3390/medicina58121791',
  'Lainé 2022': 'Lainé G 等. Surg Radiol Anat 2022. doi:10.1007/s00276-022-02906-x',
  'Janis 2010': 'Janis JE 等. Plast Reconstr Surg 2010. doi:10.1097/PRS.0b013e3181ef7f0c',
};
