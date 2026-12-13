// 损伤部位在 3D 走行上的位置：LESION_SITES[预设][部位] = { node, y }，规则同 js/atlases/brachial/lesion-sites.js。
// y 是 assets/lumbosacral-plexus/plexus3d.json 的高度坐标（cm）。骨性标志的高度取 Z-Anatomy 骨骼上的标志点
// （tools/zanatomy/landmarks.py 导出，经与走行相同的配准换算；重算：build-lumbosacral3d.mjs --landmarks），
// 并与 BodyParts3D 骨骼网格的端点对照：
//   第 5 腰椎体 39.2–44.2，髂前上棘 38.4，坐骨大孔 32.6，坐骨棘 30.1，耻骨结节 28.8，闭孔沟 28.7，
//   大转子 28.0，收肌结节 −7.8，股骨外侧髁 −13.9（股骨下端 −14.5），腓骨头顶 −15.4，腓骨颈 −19.7，
//   胫骨下端（内踝尖）−51.9。
// 没有条目的部位（神经根、腓深、腓浅、臀上、臀下神经）标记放在切断结构的中点，整条结构画成受累。
// 位置要与模型的 plane 一致：同一结构上 plane 越大（越远端），y 越小。tests/check-plexus3d.mjs 会校验。
export const LESION_SITES = {
  sciatic: {
    // 梨状肌下缘出坐骨大孔处（坐骨大孔 32.6，走行从 32.5 开始），取坐骨棘高度
    gluteal: { node: 'sciatic', y: 30.1 },
    // 大腿中段：大转子（28.0）与股骨外侧髁（−13.9）的中点
    thigh: { node: 'sciatic', y: 7 },
  },
  common_fibular: {
    // 腓骨颈 −19.7；Z-Anatomy 的腓总神经在 −19.2 分为腓深、腓浅神经，只能放在走行末端
    neck: { node: 'common_fibular', y: -19.2 },
  },
  tibial: {
    // 腘窝内、股骨髁以上（腓肠肌支在腘窝发出，这里在它们近端）：取收肌结节高度
    popliteal: { node: 'tibial', y: -7.8 },
    // 踝管在内踝后下方：取内踝尖以下 0.5 cm
    tarsal: { node: 'tibial', y: -52.4 },
  },
  femoral: {
    // 骨盆内、髂肌支以近：腰大肌内，取第 5 腰椎体中部高度
    pelvis: { node: 'femoral', y: 41.7 },
    // 腹股沟韧带（髂前上棘—耻骨结节连线）在股神经处的高度为 31.4，取其下 1 cm；隐神经在 29.0 才发出
    inguinal: { node: 'femoral', y: 30.4 },
    // 隐神经（收肌管）：收肌管远段的顶是股收肌板，起于髂前上棘下方约 28 cm，长约 7.6 cm，
    // 下缘在收肌结节上方约 10 cm（Tubbs 2007）。本模型：髂前上棘 38.4 − 28 = 10.4，收肌结节 −7.8 + 10 = 2.2，取中点
    saphenous: { node: 'saphenous', y: 6.3 },
  },
  obturator: {
    // 闭孔沟 28.7；Z-Anatomy 的闭孔神经在 30.0 分为前、后支，只能放在走行末端
    main: { node: 'obturator', y: 30 },
  },
  lfcn: {
    // 在髂前上棘内侧经腹股沟韧带深面：走行穿过韧带连线处的高度 36.6
    main: { node: 'lfcn', y: 36.6 },
  },
};
