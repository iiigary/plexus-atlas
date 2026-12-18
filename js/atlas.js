// 当前图谱：按网址参数 ?atlas= 载入对应的数据包（js/atlases/<id>/index.js），默认臂丛。
// 切换图谱就是换一个网址重新打开页面，各模块只从这里取模型和数据，不直接 import 某个图谱。
// 图谱列表取自 js/pages.js（页头切换按钮也在那里定义）；id 是 js/atlases/ 下的目录名
import { PAGES } from './pages.js';

export const ATLASES = PAGES.filter(p => p.kind === 'pack').map(p => p.id);
const asked = new URLSearchParams(location.search).get('atlas');
export const ATLAS_ID = ATLASES.includes(asked) ? asked : 'brachial';

const pack = await import(`./atlases/${ATLAS_ID}/index.js`);

export const {
  META, PlexusModel, STAGES, NODES, EDGES, SPATIAL, STAGE_NAMES, nodeMap,
  LIMB, LIMB_ZONES, LESIONS, CLINICAL, SEARCH_ALIASES, QUIZ_BANK, CASES,
} = pack;
// 只有带 3D 解剖视图的图谱有损伤标记位置
export const LESION_SITES = pack.LESION_SITES || {};
// 信息框的一句结论、关键数字和证据（各图谱的 summary.js）
export const LESION_SUMMARY = pack.LESION_SUMMARY || {};
export const NODE_SUMMARY = pack.NODE_SUMMARY || {};
export const REFS = pack.REFS || {};
