// 腰骶丛的纤维路由定义：节段只在这里定义一次，推导逻辑见 js/engine.js。
// 节段和支配的出处见 docs/sources.md「腰骶丛」一节。修改后运行 `npm test` 校验。
import { createModel, fiber } from '../../engine.js';

const ROOTS = ['l1', 'l2', 'l3', 'l4', 'l5', 's1', 's2', 's3', 's4'];

// 拓扑：谁发出谁。L4 一部分进腰丛（股神经、闭孔神经），一部分与 L5 合成腰骶干进骶丛。
// 坐骨神经是胫神经与腓总神经两部分包在同一鞘内，这里画成一条神经再分为两支。
const LINKS = [
  ['l1', 'iliohypogastric'], ['l1', 'ilioinguinal'], ['l1', 'genitofemoral'], ['l2', 'genitofemoral'],
  ['l2', 'lfcn'], ['l3', 'lfcn'],
  ['l1', 'psoas_n'], ['l2', 'psoas_n'], ['l3', 'psoas_n'],
  ['l2', 'femoral'], ['l3', 'femoral'], ['l4', 'femoral'],
  ['l2', 'obturator'], ['l3', 'obturator'], ['l4', 'obturator'],
  ['l4', 'ls_trunk'], ['l5', 'ls_trunk'],
  ['ls_trunk', 'sup_gluteal'], ['s1', 'sup_gluteal'],
  ['ls_trunk', 'inf_gluteal'], ['s1', 'inf_gluteal'], ['s2', 'inf_gluteal'],
  ['ls_trunk', 'sciatic'], ['s1', 'sciatic'], ['s2', 'sciatic'], ['s3', 'sciatic'],
  ['s1', 'pfcn'], ['s2', 'pfcn'], ['s3', 'pfcn'],
  ['s2', 'pudendal'], ['s3', 'pudendal'], ['s4', 'pudendal'],
  ['femoral', 'saphenous'],
  ['sciatic', 'tibial'], ['sciatic', 'common_fibular'],
  ['tibial', 'sural'],
  ['common_fibular', 'deep_fibular'], ['common_fibular', 'superficial_fibular'],
];

// 各神经实际含有的节段。未列出的中间结构（腰骶干）= 所有能到达它的根。
const COMPOSITION = {
  iliohypogastric: ['l1'],
  ilioinguinal: ['l1'],
  genitofemoral: ['l1', 'l2'],
  lfcn: ['l2', 'l3'],
  psoas_n: ['l1', 'l2', 'l3'],
  femoral: ['l2', 'l3', 'l4'],
  obturator: ['l2', 'l3', 'l4'],
  saphenous: ['l3', 'l4'],
  sup_gluteal: ['l4', 'l5', 's1'],
  inf_gluteal: ['l5', 's1', 's2'],
  sciatic: ['l4', 'l5', 's1', 's2', 's3'],
  pfcn: ['s1', 's2', 's3'],
  pudendal: ['s2', 's3', 's4'],
  tibial: ['l4', 'l5', 's1', 's2', 's3'],
  common_fibular: ['l4', 'l5', 's1', 's2'],
  deep_fibular: ['l4', 'l5', 's1'],
  superficial_fibular: ['l5', 's1'],
  sural: ['s1', 's2'],
};

// 具名分支从母神经上分出的平面（plane 的含义见下方 ZONES 注释）。胫神经、腓总神经算坐骨神经的分支，
// 多在腘窝上角分出（plane 3）；腘绳肌支、股二头肌短头支在这之前已从坐骨神经发出。
const SUBBRANCH_PLANE = { saphenous: 1, tibial: 3, common_fibular: 3, sural: 3, deep_fibular: 3.2, superficial_fibular: 3.2 };

// 支配靶区（id 与下肢图里的分区一一对应）。F(神经, 主要节段, 分出平面 plane, part)。
// plane：0 骨盆内 · 0.5 骨盆内、腹股沟韧带以上（股神经的髂肌支）· 1 腹股沟韧带 / 坐骨大孔出口 ·
//        2 臀部至大腿上部（腘绳肌支都在臀大肌下缘以上发出）· 2.5 大腿中段 · 2.9 大腿远段（股二头肌短头支，
//        只知道在大腿发出，高度没有定量数据）· 3 腘窝 / 腓骨颈 · 3.2 腓骨颈以下 · 4 小腿 · 4.8 踝管近侧 · 5 踝管 · 6 足
// 皮区的节段取该皮神经的节段组成（没有逐块皮区的节段数据）。
// 单块肌的节段在教材之间常差一个节段（UW 肌肉图谱与 Elsevier 解剖图谱就常这样），术中刺激研究显示各根的
// 支配范围比教材写的更宽。这里取多数来源一致的值，分歧写在 docs/sources.md。
const F = fiber;
const ZONES = [
  { id: 'm_psoas', kind: 'motor', name: '腰大肌', fibers: [F('psoas_n', 'l1 l2 l3')] },
  { id: 'm_iliacus', kind: 'motor', name: '髂肌', fibers: [F('femoral', 'l2 l3', 0.5)] },
  { id: 'm_sartorius', kind: 'motor', name: '缝匠肌', fibers: [F('femoral', 'l2 l3', 1)] },
  { id: 'm_quadriceps', kind: 'motor', name: '股四头肌', fibers: [F('femoral', 'l2 l3 l4', 1)] },
  { id: 'm_adductors', kind: 'motor', name: '内收肌群', fibers: [F('obturator', 'l2 l3 l4', 1)] },
  { id: 'm_glut_med', kind: 'motor', name: '臀中肌/臀小肌/阔筋膜张肌', fibers: [F('sup_gluteal', 'l4 l5 s1', 1)] },
  { id: 'm_glut_max', kind: 'motor', name: '臀大肌', fibers: [F('inf_gluteal', 'l5 s1 s2', 1)] },
  { id: 'm_hamstrings', kind: 'motor', name: '半腱肌/半膜肌/股二头肌长头', fibers: [F('tibial', 'l5 s1 s2', 2)] },
  { id: 'm_biceps_short', kind: 'motor', name: '股二头肌短头', fibers: [F('common_fibular', 'l5 s1 s2', 2.9)] },
  { id: 'm_triceps_surae', kind: 'motor', name: '腓肠肌/比目鱼肌', fibers: [F('tibial', 's1 s2', 3)] },
  { id: 'm_tib_post', kind: 'motor', name: '胫骨后肌', fibers: [F('tibial', 'l4 l5', 4)] },
  { id: 'm_long_flexors', kind: 'motor', name: '趾长屈肌/拇长屈肌', fibers: [F('tibial', 's2 s3', 4)] },
  { id: 'm_foot_intrinsic', kind: 'motor', name: '足底肌', fibers: [F('tibial', 's2 s3', 6)] },
  { id: 'm_tib_ant', kind: 'motor', name: '胫骨前肌', fibers: [F('deep_fibular', 'l4 l5', 4)] },
  { id: 'm_ext_long', kind: 'motor', name: '拇长伸肌/趾长伸肌', fibers: [F('deep_fibular', 'l5 s1', 4)] },
  { id: 'm_fibularis', kind: 'motor', name: '腓骨长肌/腓骨短肌', fibers: [F('superficial_fibular', 'l5 s1', 4)] },

  { id: 's_iliohypo', kind: 'cutaneous', name: '耻骨上区(髂腹下)', fibers: [F('iliohypogastric', 'l1')] },
  { id: 's_ilioinguinal', kind: 'cutaneous', name: '腹股沟及股内侧上部(髂腹股沟)', fibers: [F('ilioinguinal', 'l1', 1)] },
  { id: 's_genitofemoral', kind: 'cutaneous', name: '股三角表面(生殖股·股支)', fibers: [F('genitofemoral', 'l1 l2', 1)] },
  { id: 's_lfcn', kind: 'cutaneous', name: '大腿前外侧(股外侧皮)', fibers: [F('lfcn', 'l2 l3', 1)] },
  { id: 's_fem_ant', kind: 'cutaneous', name: '大腿前内侧(股·前皮支)', fibers: [F('femoral', 'l2 l3 l4', 1)] },
  { id: 's_obturator', kind: 'cutaneous', name: '大腿内侧(闭孔·皮支)', fibers: [F('obturator', 'l2 l3 l4', 1)] },
  { id: 's_saphenous', kind: 'cutaneous', name: '小腿内侧及足内侧缘(隐)', fibers: [F('saphenous', 'l3 l4', 3)] },
  { id: 's_pfcn', kind: 'cutaneous', name: '大腿后侧及小腿上部(股后皮)', fibers: [F('pfcn', 's1 s2 s3', 1)] },
  // 腓肠外侧皮神经在腓骨头以上由腓总神经发出（Marciniak 2013），腓骨颈处的损伤可以不累及它
  { id: 's_lat_calf', kind: 'cutaneous', name: '小腿外侧上部(腓总·腓肠外侧皮神经)', fibers: [F('common_fibular', 'l4 l5 s1 s2', 2.9)] },
  { id: 's_sup_fib', kind: 'cutaneous', name: '小腿外侧下部及足背(腓浅)', fibers: [F('superficial_fibular', 'l5 s1', 4)] },
  { id: 's_deep_fib', kind: 'cutaneous', name: '第1趾蹼背侧(腓深)', fibers: [F('deep_fibular', 'l4 l5 s1', 6)] },
  { id: 's_sural', kind: 'cutaneous', name: '足外侧缘及足跟外侧(腓肠)', fibers: [F('sural', 's1 s2', 5)] },
  { id: 's_calcaneal', kind: 'cutaneous', name: '足跟内侧(胫·跟内侧支)', fibers: [F('tibial', 'l4 l5 s1 s2 s3', 4.8)] },
  { id: 's_plantar_med', kind: 'cutaneous', name: '足底内侧及内侧3½趾(足底内侧神经)', fibers: [F('tibial', 'l4 l5 s1 s2 s3', 6)] },
  { id: 's_plantar_lat', kind: 'cutaneous', name: '足底外侧及外侧1½趾(足底外侧神经)', fibers: [F('tibial', 'l4 l5 s1 s2 s3', 6)] },

  { id: 'd_l1', kind: 'dermatome', name: 'L1（腹股沟）', fibers: [F('l1', 'l1')] },
  { id: 'd_l2', kind: 'dermatome', name: 'L2（大腿前部）', fibers: [F('l2', 'l2')] },
  { id: 'd_l3', kind: 'dermatome', name: 'L3（大腿内侧至膝内侧）', fibers: [F('l3', 'l3')] },
  { id: 'd_l4', kind: 'dermatome', name: 'L4（小腿内侧、内踝、足内侧缘）', fibers: [F('l4', 'l4')] },
  { id: 'd_l5', kind: 'dermatome', name: 'L5（小腿外侧、足背）', fibers: [F('l5', 'l5')] },
  { id: 'd_s1', kind: 'dermatome', name: 'S1（足底、足外侧、足跟外侧）', fibers: [F('s1', 's1')] },
  { id: 'd_s2', kind: 'dermatome', name: 'S2（大腿及小腿后侧）', fibers: [F('s2', 's2')] },
  { id: 'd_s3', kind: 'dermatome', name: 'S3（坐骨结节、臀沟内侧）', fibers: [F('s3', 's3')] },
];

// 损伤预设（同 js/atlases/brachial/model.js）：sites = 被切断的结构；plane = 损伤平面
const LESION_PRESETS = {
  root: { defaultLevel: 'l5', levels: [
    { key: 'l4', name: 'L4 神经根', sites: ['l4'] },
    { key: 'l5', name: 'L5 神经根', sites: ['l5'] },
    { key: 's1', name: 'S1 神经根', sites: ['s1'] }] },
  sciatic: { defaultLevel: 'gluteal', levels: [
    { key: 'gluteal', name: '臀部', sites: ['sciatic'], plane: 1 },
    { key: 'thigh', name: '大腿中段', sites: ['sciatic'], plane: 2.5 }] },
  common_fibular: { defaultLevel: 'neck', levels: [
    { key: 'neck', name: '腓骨颈', sites: ['common_fibular'], plane: 3 },
    { key: 'deep', name: '腓深神经', sites: ['deep_fibular'] },
    { key: 'superficial', name: '腓浅神经', sites: ['superficial_fibular'] }] },
  tibial: { defaultLevel: 'popliteal', levels: [
    { key: 'popliteal', name: '腘窝', sites: ['tibial'], plane: 3 },
    { key: 'tarsal', name: '踝管', sites: ['tibial'], plane: 5 }] },
  femoral: { defaultLevel: 'inguinal', levels: [
    { key: 'pelvis', name: '骨盆内', sites: ['femoral'], plane: 0 },
    { key: 'inguinal', name: '腹股沟韧带下', sites: ['femoral'], plane: 1 },
    { key: 'saphenous', name: '隐神经（收肌管）', sites: ['saphenous'] }] },
  obturator: { defaultLevel: 'main', levels: [{ key: 'main', name: '闭孔管', sites: ['obturator'] }] },
  lfcn: { defaultLevel: 'main', levels: [{ key: 'main', name: '腹股沟韧带外侧端', sites: ['lfcn'] }] },
  gluteal: { defaultLevel: 'superior', levels: [
    { key: 'superior', name: '臀上神经', sites: ['sup_gluteal'] },
    { key: 'inferior', name: '臀下神经', sites: ['inf_gluteal'] }] },
};

export const PlexusModel = createModel({ ROOTS, LINKS, COMPOSITION, SUBBRANCH_PLANE, ZONES, LESION_PRESETS });
