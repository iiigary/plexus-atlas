// 当前图谱：按网址参数 ?atlas= 载入对应的数据包（js/atlases/<id>/index.js），默认臂丛。
// 切换图谱就是换一个网址重新打开页面，各模块只从这里取模型和数据，不直接 import 某个图谱。
// 页头切换按钮的顺序和文字；id 是 js/atlases/ 下的目录名
export const ATLAS_LIST = [{ id: 'brachial', name: '臂丛' }, { id: 'lumbosacral', name: '腰骶丛' }];
export const ATLASES = ATLAS_LIST.map(a => a.id);
const asked = new URLSearchParams(location.search).get('atlas');
export const ATLAS_ID = ATLASES.includes(asked) ? asked : 'brachial';

const pack = await import(`./atlases/${ATLAS_ID}/index.js`);

export const {
  META, PlexusModel, STAGES, NODES, EDGES, SPATIAL, STAGE_NAMES, nodeMap,
  LIMB, LIMB_ZONES, LESIONS, CLINICAL, SEARCH_ALIASES, QUIZ_BANK, CASES,
} = pack;
// 只有带 3D 解剖视图的图谱有损伤标记位置
export const LESION_SITES = pack.LESION_SITES || {};
