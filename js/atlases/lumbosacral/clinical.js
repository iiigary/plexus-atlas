// 临床卡片：查体试验 / 典型体征 / 常见病因。按节点 id 对应，检查器里显示。出处见 docs/sources.md「腰骶丛」。
export const CLINICAL = {
  l4: {
    tests: ['伸膝（股四头肌）', '髋内收', '踝背伸（胫骨前肌）', '膝反射（L3–L4，以 L4 为主）'],
    signs: ['小腿内侧感觉减退'],
    causes: ['L3–L4 椎间盘后外侧突出', 'L4–L5 极外侧突出'],
  },
  l5: {
    tests: ['伸拇（拇长伸肌）、踝背伸', '足内翻（胫骨后肌）', '髋外展（臀中肌）', '内侧腘绳肌反射（以 L5 为主）'],
    signs: ['足下垂，足内翻、髋外展也无力', '小腿外侧、足背感觉减退'],
    causes: ['L4–L5 椎间盘后外侧突出', 'L5–S1 极外侧突出'],
  },
  s1: {
    tests: ['踝跖屈（小腿三头肌）', '髋后伸（臀大肌）', '跟腱反射（以 S1 为主）', '直腿抬高试验：敏感，特异性差'],
    signs: ['足外侧缘、足跟外侧感觉减退'],
    causes: ['L5–S1 椎间盘后外侧突出'],
  },
  femoral: {
    tests: ['伸膝（股四头肌）', '屈髋：骨盆内损伤才明显无力', '髋内收应正常（闭孔神经）', '膝反射'],
    signs: ['大腿前内侧、小腿内侧感觉减退'],
    causes: ['腹膜后或髂腰肌血肿', '髋部、盆腔手术中的牵拉或压迫', '产科手术'],
  },
  saphenous: {
    tests: ['伸膝应正常'],
    signs: ['小腿内侧、足内侧缘感觉减退或疼痛'],
    causes: ['收肌管卡压', '膝关节手术', '大隐静脉手术', '半月板旁囊肿'],
  },
  obturator: {
    tests: ['髋内收'],
    signs: ['大腿内侧一小片感觉减退（约半数人没有）'],
    causes: ['骨盆骨折', '盆腔、髋部手术', '产程过长', '闭孔疝'],
  },
  lfcn: {
    tests: ['肌力正常'],
    signs: ['大腿前外侧麻木、烧灼感'],
    causes: ['肥胖或体重增加', '妊娠', '糖尿病', '紧束的腰带或衣物'],
  },
  ls_trunk: {
    signs: ['足下垂'],
    causes: ['骶骨骨折', '分娩时胎头压迫'],
  },
  sciatic: {
    tests: ['屈膝（腘绳肌）', '踝背伸、跖屈', '跟腱反射', '肌电图查股二头肌短头（与腓骨颈处损伤鉴别）'],
    signs: ['足下垂，腓总神经部常受累更重'],
    causes: ['髋关节置换', '外部压迫', '髋部骨折或脱位', '臀部肌内注射'],
  },
  common_fibular: {
    tests: ['踝背伸、伸拇', '足外翻', '足内翻、跖屈应正常（胫神经）'],
    signs: ['足下垂', '小腿外侧下部和足背感觉减退', '多数不痛'],
    causes: ['习惯性跷二郎腿', '久蹲', '截石位', '短腿石膏', '腓骨上端骨折、膝关节脱位', '体重明显下降'],
  },
  deep_fibular: {
    tests: ['踝背伸、伸趾', '足外翻应正常'],
    signs: ['第 1 趾蹼背侧感觉减退'],
  },
  superficial_fibular: {
    tests: ['足外翻'],
    signs: ['小腿外侧下部和足背麻木，第 1 趾蹼除外'],
    causes: ['穿出深筋膜处卡压（多只有感觉症状）'],
  },
  tibial: {
    tests: ['踝跖屈、足内翻、屈趾', '跟腱反射'],
    signs: ['踝管综合征：足底麻木、烧灼感，足跟可保留'],
    causes: ['踝管综合征（约四成找不到原因）', '腘窝囊肿、外伤、肿瘤（少见）'],
  },
  sup_gluteal: {
    tests: ['髋外展', 'Trendelenburg 试验'],
    signs: ['患侧单腿站立时对侧骨盆下沉'],
    causes: ['髋关节置换（直接外侧入路）', '臀部注射（少数报道）'],
  },
  inf_gluteal: {
    tests: ['髋后伸（臀大肌）'],
    causes: ['髋关节置换（后入路）'],
  },
};

// 搜索别名：体征、试验、俗称 → 要跳转的结构或损伤
// action: { lesion, level? } 套用损伤预设；{ node } 选中节点；{ zone } 选中下肢图分区
export const SEARCH_ALIASES = [
  { terms: ['足下垂', '垂足', 'foot drop'], label: '腓总神经损伤 · 腓骨颈（足下垂，内翻正常）', action: { lesion: 'common_fibular', level: 'neck' } },
  { terms: ['足下垂', '垂足', 'foot drop'], label: '神经根损伤 · L5（足下垂，内翻、髋外展也无力）', action: { lesion: 'root', level: 'l5' } },
  { terms: ['足下垂', '垂足', 'foot drop'], label: '坐骨神经损伤 · 臀部（足下垂，屈膝、跖屈也无力）', action: { lesion: 'sciatic', level: 'gluteal' } },
  { terms: ['跷二郎腿', '腓骨颈', '腓骨头', '久蹲'], label: '腓总神经损伤 · 腓骨颈', action: { lesion: 'common_fibular', level: 'neck' } },
  { terms: ['感觉异常性股痛', 'meralgia', '股外侧皮'], label: '股外侧皮神经损伤（感觉异常性股痛）', action: { lesion: 'lfcn', level: 'main' } },
  { terms: ['踝管', 'tarsal tunnel', '足底麻木'], label: '胫神经损伤 · 踝管', action: { lesion: 'tibial', level: 'tarsal' } },
  { terms: ['直腿抬高', 'slr', 'lasegue', '拉塞格'], label: '神经根损伤 · S1（直腿抬高试验）', action: { lesion: 'root', level: 's1' } },
  { terms: ['跟腱反射', 'achilles', '踝反射'], label: '神经根损伤 · S1（跟腱反射以 S1 为主）', action: { lesion: 'root', level: 's1' } },
  { terms: ['膝反射', '膝跳反射', 'patellar'], label: '神经根损伤 · L4（膝反射以 L4 为主）', action: { lesion: 'root', level: 'l4' } },
  { terms: ['椎间盘', '腰椎间盘突出', 'disc'], label: '神经根损伤 · L5（L4–L5 椎间盘突出）', action: { lesion: 'root', level: 'l5' } },
  { terms: ['trendelenburg', '特伦德伦堡', '骨盆下沉'], label: '臀神经损伤 · 臀上神经（Trendelenburg 征）', action: { lesion: 'gluteal', level: 'superior' } },
  { terms: ['收肌管', '隐神经'], label: '股神经损伤 · 隐神经（收肌管）', action: { lesion: 'femoral', level: 'saphenous' } },
  { terms: ['伸膝无力', '腹膜后血肿', '髂腰肌血肿'], label: '股神经损伤 · 骨盆内', action: { lesion: 'femoral', level: 'pelvis' } },
  { terms: ['闭孔疝', '髋内收无力'], label: '闭孔神经损伤 · 闭孔管', action: { lesion: 'obturator', level: 'main' } },
  { terms: ['髋关节置换', '臀部注射'], label: '坐骨神经损伤 · 臀部', action: { lesion: 'sciatic', level: 'gluteal' } },
  { terms: ['产后足下垂', '骶骨骨折'], label: '腰骶干', action: { node: 'ls_trunk' } },
];
