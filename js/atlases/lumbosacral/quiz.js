// 自测题库（定位题、反向题）与病例题。病例题的 expect 由测试对照模型推导结果校验。
// 题干里的临床事实出处见 docs/sources.md「腰骶丛」。
export const QUIZ_BANK = [
  { answerNode: 'common_fibular', q: '【临床定位】长期跷二郎腿后出现足下垂，足内翻和踝跖屈正常，小腿外侧下部和足背麻木，请点击受损神经：' },
  { answerNode: 'l5', q: '【节段定位】足下垂，同时足内翻和髋外展也无力，伴腰痛向小腿外侧放射，最可能是哪一条神经根受压？' },
  { answerNode: 'lfcn', q: '【临床定位】孕晚期出现大腿前外侧烧灼样麻木，肌力和反射正常，请点击受累神经：' },
  { answerNode: 'femoral', q: '【临床定位】腹膜后血肿后伸膝无力、膝反射消失，大腿前内侧与小腿内侧麻木，髋内收正常，请点击受损神经：' },
  { answerNode: 'obturator', q: '【临床定位】产程过长后髋内收无力，大腿内侧一小片麻木，伸膝正常，请点击受损神经：' },
  { answerNode: 'sup_gluteal', q: '【临床定位】髋关节置换（直接外侧入路）术后髋外展无力，Trendelenburg 征阳性，请点击受损神经：' },
  { answerNode: 'saphenous', q: '【解剖溯源】经收肌管下行、只管小腿内侧和足内侧缘皮肤的股神经分支是哪一条？' },
  { answerNode: 'ls_trunk', q: '【解剖结构】由 L4 一部分和 L5 全部汇成、越过骶骨翼把腰神经纤维送进骶丛的结构是哪一个？' },
  { answerNode: 's1', q: '【节段定位】跟腱反射消失、足外侧缘麻木，最可能是哪一条神经根受累？' },
  { answerNode: 'l4', q: '【节段定位】膝反射减弱、小腿内侧麻木，伸膝和踝背伸都无力，最可能是哪一条神经根受累？' },
  { answerNode: 'tibial', q: '【临床定位】足底烧灼样麻木、足跟内侧感觉正常，踝跖屈和内翻正常，受压的是哪一条神经？' },
  { answerNode: 'deep_fibular', q: '【解剖溯源】只管第 1 趾蹼背侧皮肤和小腿前群肌肉的是哪一条神经？' },
  { answerNode: 'psoas_n', q: '【解剖溯源】股神经在骨盆内受损后屈髋仍有一定力量，是因为腰大肌由腰丛直接发支支配。请点击这条分支：' },

  { lesion: { key: 'common_fibular', level: 'neck', mode: 'motor' }, q: '【反向题】腓骨颈处腓总神经损伤：点出所有瘫痪的肌肉。' },
  { lesion: { key: 'tibial', level: 'tarsal', mode: 'cutaneous' }, q: '【反向题】踝管综合征：点出所有感觉减退的皮区。' },
  { lesion: { key: 'femoral', level: 'inguinal', mode: 'motor' }, q: '【反向题】股神经在腹股沟韧带下方受损：点出所有瘫痪的肌肉。' },
  { lesion: { key: 'root', level: 'l5', mode: 'dermatome' }, q: '【反向题】L5 神经根受压：点出感觉减退的皮节。' },
  { lesion: { key: 'sciatic', level: 'gluteal', mode: 'motor' }, q: '【反向题】坐骨神经在臀部受损：点出所有瘫痪的肌肉。' },
];

// 病例题：给出体征，点出受损结构。expect 是点中答案后模型推出的结果（测试校验）。
export const CASES = [
  { answerNode: 'l5', q: '【病例】搬重物后腰痛向小腿外侧放射，足背麻木。查体：伸拇、踝背伸无力，足内翻、髋外展也比对侧弱。请点击受损结构：',
    expect: { full: ['d_l5'], partial: ['m_ext_long', 'm_tib_ant', 'm_tib_post', 'm_glut_med'], none: ['m_quadriceps', 'm_triceps_surae', 'm_adductors'] } },
  { answerNode: 'common_fibular', q: '【病例】节食减重 15 kg 后出现足下垂，足不能背伸和外翻，足内翻、踝跖屈正常，小腿外侧下部和足背麻木。请点击受损结构：',
    expect: { full: ['m_tib_ant', 'm_ext_long', 'm_fibularis', 's_sup_fib'], none: ['m_tib_post', 'm_triceps_surae', 'm_glut_med'] } },
  { answerNode: 'femoral', q: '【病例】盆腔手术后伸膝无力、膝反射消失，屈髋减弱，大腿前内侧和小腿内侧麻木；髋内收正常。请点击受损结构：',
    expect: { full: ['m_quadriceps', 'm_iliacus', 's_saphenous'], none: ['m_adductors', 'm_psoas', 'm_tib_ant'] } },
  { answerNode: 'tibial', q: '【病例】腘窝肿物切除术后，踝跖屈、足内翻、屈趾无力，足底麻木，足背感觉正常。请点击受损结构：',
    expect: { full: ['m_triceps_surae', 'm_tib_post', 'm_long_flexors', 's_plantar_med'], none: ['m_tib_ant', 'm_fibularis', 's_sup_fib'] } },
  { answerNode: 'sup_gluteal', q: '【病例】髋关节置换术后行走时骨盆向健侧下沉，髋外展无力，没有感觉障碍。请点击受损结构：',
    expect: { full: ['m_glut_med'], none: ['m_glut_max', 'm_quadriceps'] } },
  { answerNode: 'l4', q: '【病例】腰痛向大腿前方和小腿内侧放射，膝反射减弱，伸膝、髋内收、踝背伸都比对侧弱。请点击受损结构：',
    expect: { full: ['d_l4'], partial: ['m_quadriceps', 'm_adductors', 'm_tib_ant'], none: ['m_triceps_surae', 'm_glut_max'] } },
  { answerNode: 's1', q: '【病例】腰痛向小腿后外侧放射，足外侧缘麻木，跟腱反射消失，踝跖屈力量较对侧弱。请点击受损结构：',
    expect: { full: ['d_s1'], partial: ['m_triceps_surae', 'm_glut_max'], none: ['m_tib_ant', 'm_quadriceps'] } },
  { answerNode: 'obturator', q: '【病例】骨盆骨折后髋内收无力，大腿内侧一小片麻木，伸膝正常。请点击受损结构：',
    expect: { full: ['m_adductors', 's_obturator'], none: ['m_quadriceps', 's_fem_ant'] } },
];
