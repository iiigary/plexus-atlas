// 信息框的首行：一句结论（gist，≤ 25 字）、可选的关键数字（key）、证据（refs，键名见 REFS）。
// 只概括同一条目里已写的、核对过的事实，不新增断言；出处与核对结论记在 docs/sources.md「腰骶丛」。
// 损伤按 LESIONS 的预设和部位取，节点按 NODES 的 id 取。

export const LESION_SUMMARY = {
  root: {
    l4: { gist: '伸膝、髋内收、踝背伸部分无力，膝反射减弱。', refs: [] },
    l5: { gist: '足下垂，足内翻和髋外展也可无力。', refs: [] },
    s1: { gist: '跖屈无力、跟腱反射减弱，足外侧缘麻。', key: { v: '0.92 / 0.28', l: '直腿抬高试验的敏感度 / 特异度（手术人群）' }, refs: ['van der Windt 2010'] },
  },
  sciatic: {
    gluteal: { gist: '腘绳肌和膝以下全瘫，臀肌保留。', refs: ['Cherian 2019', 'Yuen 1995'] },
    thigh: { gist: '膝以下全瘫，腘绳肌大部分保留。', refs: [] },
  },
  common_fibular: {
    neck: { gist: '足下垂、外翻无力，内翻和跖屈正常。', refs: [] },
    deep: { gist: '踝背伸、伸趾无力，只有第 1 趾蹼麻。', refs: [] },
    superficial: { gist: '外翻无力，小腿外侧下部和足背麻。', refs: ['Kumar 2023'] },
  },
  tibial: {
    popliteal: { gist: '跖屈、内翻、屈趾无力，足底感觉丧失。', refs: [] },
    tarsal: { gist: '足底麻木、烧灼，跖屈和内翻正常。', key: { v: '约 93%', l: '足底内、外侧神经在踝管内分叉' }, refs: ['Havel 1988'] },
  },
  femoral: {
    pelvis: { gist: '伸膝无力、屈髋减弱，膝反射减弱或消失。', refs: ['Santilli 2024'] },
    inguinal: { gist: '伸膝无力，屈髋保留，髋内收正常。', refs: [] },
    saphenous: { gist: '小腿内侧至足内侧缘麻痛，伸膝正常。', refs: ['Kumar 2023'] },
  },
  obturator: {
    main: { gist: '髋内收无力；约半数无皮支，可无感觉障碍。', key: { v: '57%', l: '闭孔神经阻滞后无皮肤感觉缺失（30 例）' }, refs: ['Bouaziz 2002'] },
  },
  lfcn: {
    main: { gist: '大腿前外侧麻木、烧灼，肌力正常。', key: { v: '约 32 / 10 万', l: '每年发病率（美国一县人群）' }, refs: ['Parisi 2011'] },
  },
  gluteal: {
    superior: { gist: '髋外展无力，Trendelenburg 征阳性。', refs: ['Abitbol 1990'] },
    inferior: { gist: '臀大肌瘫痪，髋后伸无力。', refs: ['Ling 2006'] },
  },
};

export const NODE_SUMMARY = {
  l1: { gist: '发出髂腹下、髂腹股沟神经，参与生殖股神经。', refs: [] },
  l2: { gist: '前股进闭孔神经，后股进股神经。', refs: [] },
  l3: { gist: '进入股神经和闭孔神经，膝反射节段之一。', refs: [] },
  l4: { gist: '既进腰丛，又经腰骶干进骶丛。', refs: [] },
  l5: { gist: '全部经腰骶干进入骶丛。', refs: [] },
  s1: { gist: '跟腱反射的主要节段。', refs: [] },
  s2: { gist: '进入坐骨、臀下、股后皮和阴部神经。', refs: [] },
  s3: { gist: '进入坐骨、股后皮和阴部神经。', refs: [] },
  s4: { gist: '本图里只进入阴部神经。', refs: [] },
  iliohypogastric: { gist: '主要来自 L1，可有 T12 参与，变异大。', refs: ['Manolakos 2022'] },
  ilioinguinal: { gist: '多经腹股沟管，与精索或子宫圆韧带伴行。', refs: ['Manolakos 2024'] },
  genitofemoral: { gist: '生殖支进腹股沟管，股支到股三角。', refs: [] },
  lfcn: { gist: '纯感觉，受压即感觉异常性股痛。', refs: [] },
  psoas_n: { gist: '直接发自腰丛前支，不经股神经。', refs: ['Mahan 2017'] },
  femoral: { gist: '支配股四头肌，损伤后伸膝无力。', refs: [] },
  obturator: { gist: '支配内收肌群，损伤后髋内收无力。', refs: [] },
  ls_trunk: { gist: 'L4 一部分与 L5 汇成，连接腰丛和骶丛。', refs: ['Katirji 2002'] },
  sup_gluteal: { gist: '支配臀中肌、臀小肌和阔筋膜张肌。', refs: [] },
  inf_gluteal: { gist: '支配臀大肌。', refs: [] },
  sciatic: { gist: '胫神经部与腓总神经部同行，多在腘窝上角分开。', refs: [] },
  pfcn: { gist: '纯感觉，伴坐骨神经出骨盆。', refs: [] },
  pudendal: { gist: '支配会阴和括约肌，与下肢运动无关。', refs: [] },
  saphenous: { gist: '纯感觉，管小腿内侧和足内侧缘。', refs: ['Kumar 2023'] },
  tibial: { gist: '支配小腿后群和足底肌。', refs: ['Kumar 2023', 'Dash 1998'] },
  common_fibular: { gist: '绕腓骨颈、位置表浅，下肢最常见单神经病。', refs: ['Kumar 2023', 'Cruz-Martinez 2000'] },
  sural: { gist: '纯感觉，管足外侧缘。', refs: [] },
  deep_fibular: { gist: '支配小腿前群，管第 1 趾蹼。', refs: [] },
  superficial_fibular: { gist: '支配腓骨长、短肌，管足背大部。', refs: [] },
};

// 证据文献：键名用于 refs，值是信息框「证据」里显示的完整条目
export const REFS = {
  'van der Windt 2010': 'van der Windt DA 等. Physical examination for lumbar radiculopathy due to disc herniation in patients with low-back pain. Cochrane Database Syst Rev 2010;(2):CD007431. PMID 20166095',
  'Cherian 2019': 'Cherian RP, Li Y. Clinical and electrodiagnostic features of nontraumatic sciatic neuropathy. Muscle Nerve 2019;59:309-314. PMID 30414322',
  'Yuen 1995': 'Yuen EC 等. The electrophysiologic features of sciatic neuropathy in 100 patients. Muscle Nerve 1995;18:414-420. PMID 7715627',
  'Kumar 2023': 'Kumar S 等. Nerve entrapment syndromes of the lower limb: a pictorial review. Insights Imaging 2023;14:166. PMID 37782348',
  'Havel 1988': 'Havel PE 等. Tibial nerve branching in the tarsal tunnel. Foot Ankle 1988;9:117-119. PMID 2852629',
  'Santilli 2024': 'Santilli AR 等. Femoral neuropathy: a clinical and electrodiagnostic review. Muscle Nerve 2024;69:64-71. PMID 37941415',
  'Bouaziz 2002': 'Bouaziz H 等. An evaluation of the cutaneous distribution after obturator nerve block. Anesth Analg 2002;94:445-449. PMID 11812716',
  'Parisi 2011': 'Parisi TJ 等. Meralgia paresthetica: relation to obesity, advanced age, and diabetes mellitus. Neurology 2011;77:1538-1542. PMID 21975198',
  'Abitbol 1990': 'Abitbol JJ 等. Gluteal nerve damage following total hip arthroplasty: a prospective analysis. J Arthroplasty 1990;5:319-322. PMID 2290087',
  'Ling 2006': 'Ling ZX, Kumar VP. The course of the inferior gluteal nerve in the posterior approach to the hip. J Bone Joint Surg Br 2006;88:1580-1583. PMID 17159167',
  'Manolakos 2022': 'Manolakos K 等. Anatomical variations of the iliohypogastric nerve: a systematic review. Cureus 2022;14:e24910. PMID 35698694',
  'Manolakos 2024': 'Manolakos K 等. Anatomical variations of ilioinguinal nerve: a systematic review of the literature. Surg Neurol Int 2024;15:225. PMID 39108371',
  'Mahan 2017': 'Mahan MA 等. Anatomy of psoas muscle innervation: cadaveric study. Clin Anat 2017;30:479-486. PMID 28321940',
  'Katirji 2002': 'Katirji B 等. Intrapartum maternal lumbosacral plexopathy. Muscle Nerve 2002;26:340-347. PMID 12210362',
  'Cruz-Martinez 2000': 'Cruz-Martinez A 等. Peroneal neuropathy after weight loss. J Peripher Nerv Syst 2000;5:101-105. PMID 10905469',
  'Dash 1998': 'Dash S 等. Posterior tibial neuropathy from ruptured Baker\'s cyst. Semin Arthritis Rheum 1998;27:272-276. PMID 9572709',
};
