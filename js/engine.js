// 纤维路由引擎：节段、溯源高亮、损伤受累范围都由这里推导，页面其他地方不再手写这些关系。
// 每个图谱（臂丛、腰骶丛）在 js/atlases/<图谱>/model.js 里给出一份定义，用 createModel 生成模型。
// 纯逻辑，不碰 DOM，浏览器和 Node 都能直接 import。
//
// 定义 def 的字段：
//   ROOTS            根，按节段顺序
//   LINKS            拓扑：[母, 子]，谁发出谁。一条边存在，不代表每条根的纤维都走这条边
//   COMPOSITION      各神经实际含有的节段；未列出的中间结构 = 所有能到达它的根
//   MINOR            次要/变异参与的节段：不参与损伤推导，通路图上画成虚线
//   SUBBRANCH_PLANE  具名分支从母神经上分出的平面
//   ZONES            支配靶区（肌肉、皮区、皮节），fibers 用 fiber() 写
//   LESION_PRESETS   损伤预设，每个预设有一个或多个部位 { key, name, sites, plane }
//   DERMATOMAL       除根以外，损伤后按皮节显示的中间结构（臂丛的三干）
//   HORNER_ROOT      该根受损时伴 Horner 综合征（臂丛为 T1；没有则不写）

// fiber(神经, 主要节段, 分出平面 plane, part)：part 表示这条纤维只支配该靶区的一部分，算「部分参与」
export const fiber = (nerve, roots, plane = 0, part = '') => ({ nerve, roots: roots.split(' '), plane, part });

export function createModel(def) {
  const { ROOTS, LINKS, COMPOSITION, ZONES, LESION_PRESETS } = def;
  const MINOR = def.MINOR || {};
  const SUBBRANCH_PLANE = def.SUBBRANCH_PLANE || {};
  const DERMATOMAL = def.DERMATOMAL || [];
  const HORNER_ROOT = def.HORNER_ROOT || null;

  const outLinks = {}, inLinks = {};
  LINKS.forEach(([a, b]) => {
    (outLinks[a] = outLinks[a] || []).push(b);
    (inLinks[b] = inLinks[b] || []).push(a);
  });
  const zoneMap = Object.fromEntries(ZONES.map(t => [t.id, t]));
  const NODE_IDS = [...new Set(LINKS.flat())];

  function allPaths(from, to, acc = [from], out = []) {
    if (from === to) { out.push(acc); return out; }
    (outLinks[from] || []).forEach(n => allPaths(n, to, acc.concat(n), out));
    return out;
  }

  // 某条根到某结构的路径（测试保证唯一），到不了则为 null
  const pathCache = {};
  function pathOf(root, id) {
    const k = root + '>' + id;
    if (!(k in pathCache)) pathCache[k] = allPaths(root, id)[0] || null;
    return pathCache[k];
  }

  function rootsOf(id) {
    return COMPOSITION[id] || ROOTS.filter(r => pathOf(r, id));
  }

  // 所有「根 → 神经」的纤维路径
  const NERVE_PATHS = [];
  Object.keys(COMPOSITION).forEach(n => COMPOSITION[n].forEach(r => NERVE_PATHS.push(pathOf(r, n))));
  const MINOR_PATHS = [];
  Object.keys(MINOR).forEach(n => MINOR[n].forEach(r => MINOR_PATHS.push(pathOf(r, n))));

  function addPath(p, fromIdx, nodes, edges) {
    for (let i = fromIdx; i < p.length; i++) {
      nodes.add(p[i]);
      if (i > fromIdx) edges.add(p[i - 1] + '>' + p[i]);
    }
  }

  // 双向溯源：up = 该结构的纤维从哪些根、沿哪条路来；down = 流经该结构的纤维去往哪里
  function trace(id) {
    const upNodes = new Set([id]), upEdges = new Set(), downNodes = new Set([id]), downEdges = new Set();
    rootsOf(id).forEach(r => addPath(pathOf(r, id), 0, upNodes, upEdges));
    NERVE_PATHS.forEach(p => { const i = p.indexOf(id); if (i >= 0) addPath(p, i, downNodes, downEdges); });
    const nodes = new Set([...upNodes, ...downNodes]), edges = new Set([...upEdges, ...downEdges]);
    // 次要节段的通路：只保留主通路之外的部分
    const mn = new Set(), me = new Set();
    (MINOR[id] || []).forEach(r => addPath(pathOf(r, id), 0, mn, me));
    MINOR_PATHS.forEach(p => { const i = p.indexOf(id); if (i >= 0) addPath(p, i, mn, me); });
    const minorNodes = new Set([...mn].filter(n => !nodes.has(n)));
    const minorEdges = new Set([...me].filter(e => !edges.has(e)));
    return { upNodes, upEdges, downNodes, downEdges, nodes, edges, minorNodes, minorEdges };
  }

  // 单个靶区自己的路由（例如大鱼际肌只走 C8/T1 → 内侧束 → 正中神经）
  function traceZone(zoneId) {
    const t = zoneMap[zoneId];
    if (t.kind === 'dermatome') { const tr = trace(t.fibers[0].nerve); return { nodes: tr.nodes, edges: tr.edges }; }
    const nodes = new Set(), edges = new Set();
    t.fibers.forEach(f => f.roots.forEach(r => addPath(pathOf(r, f.nerve), 0, nodes, edges)));
    return { nodes, edges };
  }

  // 一条 fiber 中有多少根的纤维流经 ids 中的任一结构
  function fiberHits(f, ids) {
    return f.roots.filter(r => { const p = pathOf(r, f.nerve); return p && ids.some(id => p.includes(id)); }).length;
  }

  // 有纤维流经 id 的全部靶区
  function zonesFor(id) {
    const rs = rootsOf(id), out = new Set();
    ZONES.forEach(t => {
      const hit = t.kind === 'dermatome' ? rs.includes(t.fibers[0].nerve) : t.fibers.some(f => fiberHits(f, [id]));
      if (hit) out.add(t.id);
    });
    return out;
  }

  // 结构 id 与靶区的关系：'main' 主要支配 | 'part' 只经「部分参与」的纤维相连 | null 无关
  function relation(zoneId, id) {
    const t = zoneMap[zoneId];
    if (t.kind === 'dermatome') return rootsOf(id).includes(t.fibers[0].nerve) ? 'main' : null;
    const through = t.fibers.filter(f => fiberHits(f, [id]));
    if (!through.length) return null;
    return through.every(f => f.part) ? 'part' : 'main';
  }

  // 纤维在 site 处离开 site 的平面：site 就是纤维的终点神经 → f.plane；
  // site 是母神经、纤维走它的具名分支 → 该分支的分出平面，但靶区的肌支若在分出之前就已离开（f.plane 更小），
  // 取 f.plane（例如腘绳肌支在坐骨神经分为胫、腓总神经之前发出）；其余（根、干、股、束等中间结构）→ 0
  function exitPlane(f, path, site) {
    const i = path.indexOf(site);
    if (i === path.length - 1) return f.plane;
    const sb = SUBBRANCH_PLANE[path[i + 1]];
    return sb === undefined ? 0 : Math.min(f.plane, sb);
  }

  // 任意一组切断点的受累范围。
  // severity = 靶区 id → 'full'（主要节段全断）| 'partial'（部分节段断）；
  // spared = 与损伤在同一神经上、但从损伤点近端或另一条分支走的靶区
  function lesionAt(siteList, opts = {}) {
    const sites = [...new Set(siteList)];
    const plane = opts.plane || 0;
    const isNerve = sites.length > 0 && sites.every(s => s in COMPOSITION);
    const dermatomal = sites.filter(s => ROOTS.includes(s) || DERMATOMAL.includes(s));
    const involvesSubbranch = sites.some(s => s in SUBBRANCH_PLANE);
    // detail：靶区 id → { hit, kept }，各为 [{ nerve, roots, part }]，说明「部分受累」具体断了哪些、留了哪些
    const severity = new Map(), spared = [], detail = new Map();
    ZONES.forEach(t => {
      if (t.kind === 'dermatome') {
        // 皮节只对根（及 DERMATOMAL 里的中间结构）的损伤有意义；更远端的损伤按周围皮区分布
        if (dermatomal.some(s => rootsOf(s).includes(t.fibers[0].nerve))) severity.set(t.id, 'full');
        return;
      }
      let total = 0, hit = 0, bypass = false;
      const d = { hit: [], kept: [] };
      t.fibers.forEach(f => {
        total += f.roots.length;
        const cut = f.roots.filter(r => {
          const p = pathOf(r, f.nerve);
          const on = p ? sites.filter(s => p.includes(s)) : [];
          if (!on.length) return false;
          if (on.some(s => exitPlane(f, p, s) >= plane)) return true;
          bypass = true;
          return false;
        });
        hit += cut.length;
        const rest = f.roots.filter(r => !cut.includes(r));
        if (cut.length) d.hit.push({ nerve: f.nerve, roots: cut, part: f.part });
        if (rest.length) d.kept.push({ nerve: f.nerve, roots: rest, part: f.part });
      });
      if (hit) { severity.set(t.id, hit === total ? 'full' : 'partial'); detail.set(t.id, d); }
      else if (bypass) spared.push(t.id);
    });
    // 只伤到具名分支：同一母神经的其余分支照常工作
    sites.filter(s => s in SUBBRANCH_PLANE).forEach(s => {
      const parent = inLinks[s][0];
      ZONES.forEach(t => {
        if (t.kind === 'dermatome' || severity.has(t.id) || spared.includes(t.id)) return;
        if (t.fibers.some(f => fiberHits(f, [parent]))) spared.push(t.id);
      });
    });
    const tr = { upNodes: new Set(), upEdges: new Set(), downNodes: new Set(), downEdges: new Set(), nodes: new Set(), edges: new Set() };
    sites.forEach(s => { const one = trace(s); Object.keys(tr).forEach(k => one[k].forEach(v => tr[k].add(v))); });
    return {
      key: opts.key || null, level: opts.level || null, levelName: opts.levelName || '',
      marked: new Set(sites), isNerve, dermatomal: dermatomal.length > 0, involvesSubbranch,
      // 节前 = 全部损伤点都在根；Horner 征 = HORNER_ROOT 在发出白交通支之前受损
      preganglionic: sites.length > 0 && sites.every(s => ROOTS.includes(s)), horner: !!HORNER_ROOT && sites.includes(HORNER_ROOT),
      severity, spared, detail, ...tr,
    };
  }

  // 预设损伤
  function lesion(key, levelKey) {
    const preset = LESION_PRESETS[key];
    const level = preset.levels.find(l => l.key === levelKey) || preset.levels.find(l => l.key === preset.defaultLevel);
    return lesionAt(level.sites, { plane: level.plane, key, level: level.key, levelName: level.name });
  }

  function segLabel(id) {
    const idx = rootsOf(id).map(r => ROOTS.indexOf(r));
    const names = idx.map(i => ROOTS[i].toUpperCase());
    const contiguous = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
    const main = names.length > 1 && contiguous ? names[0] + '–' + names[names.length - 1] : names.join(', ');
    return MINOR[id] ? `(${minorLabel(id)}) ${main}` : main;
  }

  function minorLabel(id) {
    return (MINOR[id] || []).map(r => r.toUpperCase()).join(', ');
  }

  return {
    ROOTS, LINKS, COMPOSITION, MINOR, ZONES, LESION_PRESETS, SUBBRANCH_PLANE, DERMATOMAL, NODE_IDS,
    zone: id => zoneMap[id], parentsOf: id => inLinks[id] || [], childrenOf: id => outLinks[id] || [],
    pathOf, rootsOf, trace, traceZone, zonesFor, relation, lesion, lesionAt, segLabel, minorLabel,
  };
}
