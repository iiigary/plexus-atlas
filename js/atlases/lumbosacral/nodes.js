// 通路图的节点：坐标（2D 示意布局）、名称和说明文字。节段由 model.js 推导，这里不写。
// 说明文字的出处见 docs/sources.md「腰骶丛」一节。
export const STAGES = [
  { key: 'root', x: 70, title: '根 Roots', sub: '脊神经前支' },
  { key: 'lumbar', x: 300, title: '腰丛 Lumbar', sub: '腰大肌内' },
  { key: 'sacral', x: 540, title: '骶丛 Sacral', sub: '梨状肌前面' },
  { key: 'thigh', x: 770, title: '大腿 Thigh', sub: '至腘窝' },
  { key: 'leg', x: 975, title: '小腿 Leg', sub: '腘窝以下' },
];

const R = (id, y, n, motor, sensory, clinical) => ({
  id, stage: 'root', col: 0, x: 70, y, w: 80, h: 36, label: `${n} 神经根`, sub: '', en: `${n} Anterior Ramus`, motor, sensory, clinical,
});

export const NODES = [
  R('l1', 80, 'L1', '参与支配腰大肌', '腹股沟区（L1 皮节）',
    '发出髂腹下神经、髂腹股沟神经，并与 L2 合成生殖股神经。'),
  R('l2', 132, 'L2', '参与支配腰大肌、髂肌、缝匠肌、股四头肌、内收肌群', '大腿前部（L2 皮节）',
    '前股进入闭孔神经，后股进入股神经和股外侧皮神经。'),
  R('l3', 184, 'L3', '参与支配股四头肌、内收肌群、髂腰肌', '大腿内侧至膝内侧（L3 皮节）',
    '膝反射的节段为 L3–L4（以 L4 为主）。'),
  R('l4', 236, 'L4', '参与支配股四头肌、内收肌群、胫骨前肌、胫骨后肌、臀中肌',
    '小腿内侧、内踝、足内侧缘（L4 皮节）',
    '一部分进入腰丛（股神经、闭孔神经），一部分与 L5 合成腰骶干进入骶丛。L3–L4 椎间盘后外侧突出压迫的是 L4。'),
  R('l5', 288, 'L5', '参与支配胫骨前肌、拇长伸肌、胫骨后肌、腓骨肌、臀中肌、腘绳肌',
    '小腿外侧与足背（L5 皮节）',
    '全部经腰骶干进入骶丛。L4–L5 椎间盘后外侧突出压迫 L5，是足下垂最常见的原因之一。'),
  R('s1', 420, 'S1', '参与支配小腿三头肌、臀大肌、腘绳肌、腓骨肌', '足底、足外侧缘、足跟外侧（S1 皮节）',
    '跟腱反射的节段以 S1 为主。L5–S1 椎间盘后外侧突出压迫 S1。'),
  R('s2', 466, 'S2', '参与支配小腿三头肌、臀大肌、腘绳肌、趾长屈肌、足底肌', '大腿及小腿后侧（S2 皮节）',
    '进入坐骨神经、臀下神经、股后皮神经和阴部神经。'),
  R('s3', 512, 'S3', '参与支配趾长屈肌、拇长屈肌、足底肌', '坐骨结节、臀沟内侧（S3 皮节）',
    '进入坐骨神经、股后皮神经和阴部神经。'),
  R('s4', 558, 'S4', '参与支配盆底肌（经阴部神经）', '会阴、肛周（下肢图上不画）',
    '在本图里只进入阴部神经。'),

  // 腰丛：L1–L2 的小分支画成小框，第二行是节段
  { id: 'iliohypogastric', stage: 'subbranch', col: 1, x: 300, y: 66, w: 124, h: 32, label: '髂腹下神经', en: 'Iliohypogastric Nerve',
    motor: '腹内斜肌、腹横肌', sensory: '耻骨上区皮肤，外侧皮支到臀外上部',
    clinical: '主要来自 L1，可有 T12 参与，变异大。' },
  { id: 'ilioinguinal', stage: 'subbranch', col: 1, x: 300, y: 104, w: 124, h: 32, label: '髂腹股沟神经', en: 'Ilioinguinal Nerve',
    motor: '腹内斜肌、腹横肌', sensory: '腹股沟区、股内侧上部、阴囊（大阴唇）前部',
    clinical: '经腹股沟管走行，与精索（子宫圆韧带）伴行。' },
  { id: 'genitofemoral', stage: 'subbranch', col: 1, x: 300, y: 142, w: 124, h: 32, label: '生殖股神经', en: 'Genitofemoral Nerve',
    motor: '提睾肌（生殖支）', sensory: '股支：股三角表面皮肤；生殖支：阴囊（大阴唇）',
    clinical: '股支经腹股沟韧带深面到股三角，生殖支进入腹股沟管。' },
  { id: 'lfcn', stage: 'subbranch', col: 1, x: 300, y: 180, w: 124, h: 32, label: '股外侧皮神经', en: 'Lateral Femoral Cutaneous Nerve',
    motor: '无（纯感觉神经）', sensory: '大腿前外侧',
    clinical: '在髂前上棘内侧、腹股沟韧带下方受压，即感觉异常性股痛：大腿前外侧麻木、烧灼感，没有肌无力。' },
  { id: 'psoas_n', stage: 'subbranch', col: 1, x: 300, y: 218, w: 124, h: 32, label: '腰大肌肌支', en: 'Muscular Branches to Psoas Major',
    motor: '腰大肌', sensory: '无',
    clinical: '直接由腰丛前支发出，不经股神经；一项 24 侧的解剖研究见 L1–L4 都可发出，L2、L3 恒定，L1 最不恒定。所以股神经损伤时屈髋仍保留腰大肌的力量。' },
  { id: 'femoral', stage: 'branch', col: 1, x: 300, y: 266, w: 140, h: 40, label: '股神经', sub: 'Femoral Nerve', en: 'Femoral Nerve (L2–L4)',
    motor: '髂肌（盆内发支）、缝匠肌、股四头肌', sensory: '大腿前内侧（前皮支）；隐神经到小腿内侧和足内侧缘',
    clinical: '伸膝无力、膝反射减弱。骨盆内受损（腹膜后或髂腰肌血肿、盆腔手术）时髂肌也受累，屈髋也会无力。' },
  { id: 'obturator', stage: 'branch', col: 1, x: 300, y: 316, w: 140, h: 40, label: '闭孔神经', sub: 'Obturator Nerve', en: 'Obturator Nerve (L2–L4)',
    motor: '长收肌、短收肌、股薄肌、大收肌的内收部', sensory: '大腿内侧一小片；约半数人没有皮支',
    clinical: '髋内收无力、大腿内侧麻木。常见于骨盆骨折、盆腔或髋部手术、产程过长，少数为闭孔疝。' },
  { id: 'ls_trunk', stage: 'trunk', col: 1, x: 300, y: 366, w: 124, h: 36, label: '腰骶干', sub: 'Lumbosacral Trunk', en: 'Lumbosacral Trunk (L4–L5)',
    motor: '经骶丛参与支配臀肌、腘绳肌和小腿全部肌肉', sensory: '经骶丛分布到小腿外侧与足背',
    clinical: '由 L4 的一部分和 L5 全部汇成，越过骶骨翼进入骨盆。分娩时胎头在骨盆入口压迫它，可引起产后足下垂，多见于身材矮小、产程停滞的产妇。' },

  // 骶丛
  { id: 'sup_gluteal', stage: 'branch', col: 2, x: 540, y: 386, w: 140, h: 40, label: '臀上神经', sub: 'Superior Gluteal', en: 'Superior Gluteal Nerve (L4–S1)',
    motor: '臀中肌、臀小肌、阔筋膜张肌', sensory: '无',
    clinical: '髋外展无力，Trendelenburg 征阳性。髋关节置换的直接外侧入路有损伤风险。' },
  { id: 'inf_gluteal', stage: 'branch', col: 2, x: 540, y: 434, w: 140, h: 40, label: '臀下神经', sub: 'Inferior Gluteal', en: 'Inferior Gluteal Nerve (L5–S2)',
    motor: '臀大肌', sensory: '无',
    clinical: '髋后伸无力。髋关节置换的后入路有损伤风险。' },
  { id: 'sciatic', stage: 'branch', col: 2, x: 540, y: 484, w: 140, h: 40, label: '坐骨神经', sub: 'Sciatic Nerve', en: 'Sciatic Nerve (L4–S3)',
    motor: '腘绳肌（胫神经部）、股二头肌短头（腓总神经部），经两大分支支配膝以下全部肌肉', sensory: '经分支分布到小腿（内侧除外）和足',
    clinical: '常见原因：髋关节置换、外部压迫、髋部骨折或脱位、臀部注射。腓总神经部通常受累更重，所以常以足下垂为主要表现。' },
  { id: 'pfcn', stage: 'subbranch', col: 2, x: 540, y: 530, w: 124, h: 32, label: '股后皮神经', en: 'Posterior Femoral Cutaneous Nerve',
    motor: '无', sensory: '大腿后侧至腘窝',
    clinical: '与坐骨神经伴行出骨盆，梨状肌综合征等坐骨神经病变可同时累及它。' },
  { id: 'pudendal', stage: 'subbranch', col: 2, x: 540, y: 570, w: 124, h: 32, label: '阴部神经', en: 'Pudendal Nerve',
    motor: '会阴肌、肛门外括约肌、尿道外括约肌', sensory: '会阴、外生殖器',
    clinical: '支配会阴和括约肌，与下肢运动无关；下肢图上没有它的区域。' },

  // 大腿、小腿的分支
  { id: 'saphenous', stage: 'subbranch', col: 3, x: 770, y: 266, w: 124, h: 32, label: '隐神经', en: 'Saphenous Nerve',
    motor: '无（纯感觉神经）', sensory: '大腿远段内侧、小腿内侧和足内侧缘',
    clinical: '纯感觉神经。收肌管卡压、膝关节手术、大隐静脉手术可单独伤到它，只有感觉减退。' },
  { id: 'tibial', stage: 'branch', col: 3, x: 770, y: 444, w: 140, h: 40, label: '胫神经', sub: 'Tibial Nerve', en: 'Tibial Nerve (L4–S3)',
    motor: '腘绳肌（经坐骨神经胫神经部）、小腿后群（小腿三头肌、胫骨后肌、长屈肌）、足底肌', sensory: '足底；跟内侧支到足跟',
    clinical: '在踝管内受压即踝管综合征：足底烧灼感、麻木，足跟感觉可保留。在腘窝单独受损少见。' },
  { id: 'common_fibular', stage: 'branch', col: 3, x: 770, y: 524, w: 140, h: 40, label: '腓总神经', sub: 'Common Fibular', en: 'Common Fibular (Peroneal) Nerve (L4–S2)',
    motor: '股二头肌短头（在大腿发支），经腓深、腓浅神经支配小腿前群和外侧群', sensory: '经分支到小腿外侧下部和足背',
    clinical: '下肢最常见的单神经病，多在腓骨颈处受压（习惯性跷二郎腿、久蹲、截石位、石膏、腓骨上端骨折），通常不痛。' },
  { id: 'sural', stage: 'subbranch', col: 4, x: 975, y: 404, w: 124, h: 32, label: '腓肠神经', en: 'Sural Nerve',
    motor: '无（纯感觉神经）', sensory: '足外侧缘、足跟外侧',
    clinical: '纯感觉神经，节段主要为 S1、S2。' },
  { id: 'deep_fibular', stage: 'branch', col: 4, x: 975, y: 500, w: 140, h: 40, label: '腓深神经', sub: 'Deep Fibular', en: 'Deep Fibular (Peroneal) Nerve',
    motor: '胫骨前肌、拇长伸肌、趾长伸肌（小腿前群）', sensory: '第 1 趾蹼背侧',
    clinical: '踝背伸、伸趾无力，外翻正常；感觉只在第 1 趾蹼背侧减退。' },
  { id: 'superficial_fibular', stage: 'branch', col: 4, x: 975, y: 556, w: 140, h: 40, label: '腓浅神经', sub: 'Superficial Fibular', en: 'Superficial Fibular (Peroneal) Nerve',
    motor: '腓骨长肌、腓骨短肌（外侧群）', sensory: '小腿外侧下部和足背（第 1 趾蹼除外）',
    clinical: '近端受损时外翻无力；常见的远端卡压在它穿出深筋膜处，多只有感觉症状。' },
];

export const SPATIAL = {
  l1: '自 L1–L2 椎间孔穿出，在腰大肌内参与组成腰丛。',
  l2: '自 L2–L3 椎间孔穿出，分出前、后股：前股进闭孔神经，后股进股神经和股外侧皮神经。',
  l3: '自 L3–L4 椎间孔穿出，同样分为前股（闭孔神经）和后股（股神经、股外侧皮神经）。',
  l4: '自 L4–L5 椎间孔穿出，分叉：上支进腰丛，下支与 L5 合成腰骶干。',
  l5: '自 L5–S1 椎间孔穿出，全部加入腰骶干。',
  s1: '前支在梨状肌前面与腰骶干汇合，组成骶丛。',
  s2: '前支在梨状肌前面加入骶丛。',
  s3: '前支在梨状肌前面加入骶丛。',
  s4: '本图只画出它进入阴部神经的部分。',
  iliohypogastric: '自腰大肌外侧缘穿出，斜越腰方肌前面，在髂嵴上方进入腹横肌。',
  ilioinguinal: '在髂腹下神经稍下方自腰大肌外侧缘穿出，进入腹股沟管，多经浅环穿出（出口位置有变异）。',
  genitofemoral: '穿出腰大肌前面，沿其表面下行，分为生殖支（进腹股沟管）和股支（经腹股沟韧带深面）。',
  lfcn: '自腰大肌外侧缘穿出，斜越髂肌，在髂前上棘内侧经腹股沟韧带下方（或穿过它）进入大腿。',
  psoas_n: '在腰大肌内直接由前支发出。',
  femoral: '在腰大肌与髂肌之间的沟内下行，盆内先发出髂肌支，经腹股沟韧带深面、股动脉外侧进入股三角后散开。',
  obturator: '自腰大肌内侧缘穿出，沿骨盆侧壁下行，经闭孔管出骨盆，多在闭孔管内分为前、后支。',
  ls_trunk: '在腰大肌内侧深面下行，越过骶骨翼进入小骨盆，与 S1 汇合。',
  sup_gluteal: '经梨状肌上孔（坐骨大孔梨状肌上方）出骨盆，支配臀中肌、臀小肌和阔筋膜张肌。',
  inf_gluteal: '经梨状肌下孔出骨盆，进入臀大肌深面。',
  sciatic: '多经梨状肌下孔出骨盆（少数穿过梨状肌），在外旋肌群后方、腘绳肌总腱外侧下行，多在腘窝上角分为胫神经与腓总神经。',
  pfcn: '经坐骨大孔出骨盆，与坐骨神经平行、在其内侧下行，到臀大肌下缘后走行于大腿后面。',
  pudendal: '在梨状肌与尾骨肌之间经坐骨大孔出骨盆，经坐骨小孔重新进入，走行于阴部管（Alcock 管）。',
  saphenous: '在股三角内由股神经发出，伴股动脉进入收肌管，在膝内侧穿出后伴大隐静脉下行到足内侧缘。',
  tibial: '坐骨神经的内侧终支，经腘窝下行，经比目鱼肌腱弓深面到小腿后群之间，绕内踝后方进入踝管，分出跟内侧支和足底内、外侧神经。',
  common_fibular: '坐骨神经的外侧终支，沿腘窝外上缘、股二头肌腱内侧下行，绕腓骨颈外侧，位置表浅，在腓骨长肌与腓骨之间分为腓深、腓浅神经。',
  sural: '由胫神经发出的腓肠内侧皮神经与腓总神经的交通支汇合而成（汇合方式变异大），沿小腿后面下行，绕外踝后方到足外侧缘。',
  deep_fibular: '在腓骨长肌和趾长伸肌深面进入小腿前区，伴胫前动脉沿骨间膜前面下行，到足背第 1 趾蹼。',
  superficial_fibular: '在小腿外侧区下行，多在小腿下半部穿出深筋膜（外踝上方约 9–17 cm，个体差异很大），分布到小腿外侧下部和足背。',
};

import { PlexusModel } from './model.js';

export const nodeMap = Object.fromEntries(NODES.map(n => [n.id, n]));

// 连线颜色：去往由前股、后股组成的神经，分别用两种颜色；其余为中性色（臀下神经属后股的说法没有找到可靠出处，暂不着色）
const DIVISION = {
  femoral: 'post', lfcn: 'post', sup_gluteal: 'post', common_fibular: 'post',
  obturator: 'ant', tibial: 'ant',
};
const divisionOf = id => DIVISION[id] || PlexusModel.parentsOf(id).map(divisionOf).find(Boolean) || null;
export const EDGES = PlexusModel.LINKS.map(([from, to]) => ({ from, to, type: divisionOf(to) || 'main' }));

export const STAGE_NAMES = { root: '神经根', trunk: '腰骶干', branch: '主要神经', subbranch: '分支' };
