// 枕下肌群的 3D 场景：BodyParts3D 网格（assets/suboccipital/）+ 补画的神经。
// 骨骼按节段做刚体变换；八条枕下肌在起止两块骨的变换之间按顶点位置插值；椎动脉、浅层肌、神经按高度绑到相邻节段。
// 按需渲染：只有拖动、补间、姿势、样式变化或讲解动效进行时才画。
import * as THREE from 'three';
import { OrbitControls } from '../../vendor/OrbitControls.js';
import { loadMeshPack } from '../meshpack.js';
import {
  MESH_BASE, ATTACH, NERVES, CAMS, TRIANGLE, COMPRESSION, LANDMARKS, JOINTS, SPINDLE, SPINDLE_NAME,
  segmentOfPart, muscleById,
} from './data.js';
import { segmentTransforms, muscleLengths, bindByHeight, muscleWeight, blend, apply, rotDeg, NEUTRAL } from './kinematics.js';

let canvas, labelBox, hotBox, captionEl, gizmoEl, renderer, scene, camera, controls;
let ready = false, raf = 0, camTween = null;
let handlers = { pick: () => {}, hover: () => {} };
const bones = [];          // { mesh, seg }
const muscles = new Map(); // key → { mesh, mat, outline, rest, weights, from, to, def, side }
const soft = [];           // 椎动脉、浅层肌：{ mesh, mat, rest, bind, kind, which }
const nerveObjs = [];      // { def, side, group, lines, mat }（每侧各一份材质，远侧可单独变淡）
const triangleObjs = [];
const cpObjs = [];         // 卡压点标记（只画右侧）
const ghosts = [];         // 头前伸时中立位的颅骨、寰椎、枢椎轮廓
const attachObjs = [];     // 选中肌肉的起点、止点小球和连线（每侧一组）
let plumb = null, arcGroup = null;
const pickables = [];
let C = {};
let pose = { ...NEUTRAL }, M = segmentTransforms(pose), absLengths = muscleLengths(M), lengths = absLengths;
let refLengths = null;     // 长度的参照姿势（默认中立位；屈曲旋转试验用屈颈位）
const NEUTRAL_M = segmentTransforms(NEUTRAL);
// see：当前要突出讲的结构（atlas / axis / triangle / floor / artery / subocc / gon / cp1 / cp2 / spindle）
// arcs：显示转头扇形；lengthRef：长度参照姿势；skullGhost：颅骨半透明；dimLeft：左侧（远侧）神经变淡
// hots：编号热点 [{ n, hot, on }]
let look = {
  focus: [], selected: null, hover: null, see: null, arteryDim: false, ghost: false, arcs: false, lengthRef: null,
  skullGhost: false, dimLeft: false, hots: [],
  layers: { superficial: false, skull: true, triangle: false, subocc: false, gon: false, artery: true },
};
const arcMax = { r: 0, l: 0 };   // 左右扇形的角度，由时间轴算好传进来（拖回去时扇形也跟着缩）
const DEFAULT_TARGET = [0, 0.4, 0];
const FADE = [-9.6, -7.4]; // 浅层肌在 C7 一带（y −9.6 到 −7.4）渐隐，不再拖到胸段
const SAME = 3;            // 长度变化小于 3% 按「不变」着色，模型和长度面板一致
const WHITE = new THREE.Color('#ffffff');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- 颜色：读页面变量，跟随明暗主题 ----------
function readColors() {
  const cs = getComputedStyle(document.documentElement);
  const v = n => new THREE.Color(cs.getPropertyValue(n).trim() || '#888');
  C = {
    bone: v('--so-bone'), c1: v('--so-c1'), c2: v('--so-c2'), muscle: v('--so-muscle'), select: v('--so-select'),
    shorten: v('--so-shorten'), lengthen: v('--so-lengthen'), superficial: v('--so-superficial'),
    artery: v('--so-artery'), nerve: v('--so-nerve'), triangle: v('--so-triangle'), cp: v('--so-cp'), ghost: v('--so-ghost'),
    arc: v('--so-arc'), origin: v('--so-origin'), insert: v('--so-insert'),
    sp: [v('--so-sp1'), v('--so-sp2'), v('--so-sp3')], warn: v('--so-warn'),
  };
}

const V3 = p => new THREE.Vector3(p[0], p[1], p[2]);
const mirror = (p, side) => (side === 'l' ? [-p[0], p[1], p[2]] : p);
const bump = x => (x > 0 && x < 1 ? Math.sin(Math.PI * x) : 0);
const clamp01 = x => Math.max(0, Math.min(1, x));
const easeOut = x => 1 - Math.pow(1 - x, 3);

// ---------- 构建 ----------
function stdMat(opts = {}) {
  return new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0, ...opts });
}

// 描边：沿法线外扩、只画背面的外壳（不需要后处理）
function outlineMat() {
  return new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color() }, width: { value: 0.07 } },
    vertexShader: 'uniform float width; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * width, 1.0); }',
    fragmentShader: 'uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.0); }',
    side: THREE.BackSide,
  });
}

// 浅层肌按高度渐隐
function fadeLow(mat) {
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vFadeY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFadeY = position.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vFadeY;')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>\ngl_FragColor.a *= smoothstep(${FADE[0].toFixed(2)}, ${FADE[1].toFixed(2)}, vFadeY);`);
  };
}

const onTop = (opts = {}) => new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, ...opts });

function build(parts) {
  const ghostMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.2, depthWrite: false });
  for (const p of parts) {
    const seg = segmentOfPart(p);
    if (p.kind === 'bone' || p.kind === 'rib') {
      const mesh = new THREE.Mesh(p.geometry, stdMat({ roughness: 0.8 }));
      mesh.matrixAutoUpdate = false;
      mesh.userData = { kind: 'bone', seg };
      scene.add(mesh);
      bones.push({ mesh, seg });
      pickables.push(mesh);
      if (seg === 'skull' || seg === 'c1' || seg === 'c2') {
        const g = new THREE.Mesh(p.geometry, ghostMat);
        g.renderOrder = 6;
        g.visible = false;
        scene.add(g);
        ghosts.push(g);
      }
    } else if (p.kind === 'muscle') {
      const id = p.zone.slice(0, -2), side = p.zone.slice(-1);
      const def = muscleById[id], at = ATTACH[p.zone];
      const g = p.geometry, pos = g.attributes.position;
      const rest = Float32Array.from(pos.array);
      const weights = new Float32Array(pos.count);
      for (let i = 0; i < pos.count; i++) weights[i] = muscleWeight(at.o, at.i, [rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]]);
      g.attributes.position.setUsage(THREE.DynamicDrawUsage);
      const mat = stdMat({ transparent: true });
      const mesh = new THREE.Mesh(g, mat);
      mesh.userData = { kind: 'muscle', key: p.zone };
      const outline = new THREE.Mesh(g, outlineMat());
      outline.visible = false;
      scene.add(mesh, outline);
      muscles.set(p.zone, { mesh, mat, outline, rest, weights, from: def.from, to: def.to, def, side });
      pickables.push(mesh);
    } else if (p.kind === 'bg' || p.kind === 'vessel') {
      const g = p.geometry, pos = g.attributes.position;
      const rest = Float32Array.from(pos.array);
      const bind = [];
      for (let i = 0; i < pos.count; i++) bind.push(bindByHeight(rest[3 * i + 1]));
      g.attributes.position.setUsage(THREE.DynamicDrawUsage);
      const mat = p.kind === 'vessel' ? stdMat({ roughness: 0.4, transparent: true })
        : stdMat({ transparent: true, opacity: 0.55, depthWrite: false });
      if (p.kind === 'bg') fadeLow(mat);
      const mesh = new THREE.Mesh(g, mat);
      mesh.userData = { kind: p.kind, key: p.key };
      mesh.renderOrder = p.kind === 'bg' ? 2 : 0;
      scene.add(mesh);
      const which = /semispinalis/.test(p.key) ? 'semispinalis' : /splenius/.test(p.key) ? 'splenius' : 'artery';
      soft.push({ mesh, rest, bind, kind: p.kind, mat, which });
      if (p.kind === 'bg') pickables.push(mesh);
    }
  }
  // 神经：右侧控制点按定义，左侧取 x 的相反数
  for (const def of NERVES) {
    for (const side of ['r', 'l']) {
      const mat = new THREE.MeshStandardMaterial({ roughness: 0.45, transparent: true });
      const lines = [def.trunk, ...def.branches].map(line => line.map(pt => ({ p: mirror(pt.p, side), seg: pt.seg })));
      const group = new THREE.Group();
      scene.add(group);
      nerveObjs.push({ def, side, group, lines, mat });
    }
  }
  // 卡压点在枕大神经主干上的位置（按控制点之间的折线长度折算），神经「长」过去时红点跳一下
  const gonTrunk = NERVES.find(n => n.id === 'gon').trunk;
  const cum = [0];
  for (let i = 1; i < gonTrunk.length; i++) cum.push(cum[i - 1] + V3(gonTrunk[i].p).distanceTo(V3(gonTrunk[i - 1].p)));
  // 枕下三角：WebGL 的线只有 1 像素宽，投影上看不见，所以边框用一段段短管子拼成虚线
  const triMat = onTop();
  const triFill = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, depthTest: false });
  for (const side of ['r', 'l']) {
    const corners = TRIANGLE.map(c => ({ p: mirror(c.p, side), seg: c.seg }));
    const line = new THREE.Group();
    scene.add(line);
    const fill = new THREE.Mesh(new THREE.BufferGeometry(), triFill);
    fill.renderOrder = 9;
    scene.add(fill);
    triangleObjs.push({ corners, line, fill, side, mat: triMat });
  }
  // 卡压点：小球，始终画在最上层
  const cpMat = onTop();
  for (const cp of COMPRESSION) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), cpMat);
    mesh.renderOrder = 12;
    mesh.visible = false;
    scene.add(mesh);
    const idx = gonTrunk.findIndex(pt => pt.p.every((x, i) => x === cp.p[i]));
    cpObjs.push({ cp, mesh, frac: cum[idx] / cum[cum.length - 1] });
  }
  // 选中肌肉的起点、止点和连线
  const oMat = onTop(), iMat = onTop();
  for (const side of ['r', 'l']) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), oMat);
    const i = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), iMat);
    const line = new THREE.Mesh(new THREE.BufferGeometry(), onTop({ opacity: 0.9 }));
    [o, i, line].forEach(m => { m.renderOrder = 12; m.visible = false; scene.add(m); });
    attachObjs.push({ side, o, i, line });
  }
  // 头前伸时的铅垂线：过中立位两侧枕髁中点
  const cond = [0, (LANDMARKS.condyleR[1] + LANDMARKS.condyleL[1]) / 2, (LANDMARKS.condyleR[2] + LANDMARKS.condyleL[2]) / 2];
  plumb = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 22, 8), onTop({ opacity: 0.85 }));
  plumb.position.set(cond[0], cond[1] - 3, cond[2]);
  plumb.renderOrder = 11;
  plumb.visible = false;
  scene.add(plumb);
  // 转头扇形：画在枢椎的坐标系里，表示寰椎相对枢椎转过的角度
  arcGroup = new THREE.Group();
  arcGroup.matrixAutoUpdate = false;
  arcGroup.visible = false;
  scene.add(arcGroup);
  applyPose();
  restyle();
}

// ---------- 讲解动效：t0 为开始时间；动效进行时每帧重画 ----------
const fx = { tri: null, gon: null, sel: null };
const TRI_EDGE = 0.45, TRI_GAP = 0.5;        // 三角每条边描 0.45 秒，依次间隔 0.5 秒
const TRI_MUSCLE = ['rcpmaj', 'oci', 'ocs'];  // 三条边依次对应的肌肉：上角→内下角、内下角→外角、外角→上角
const GON_DUR = 1.6, SEL_DUR = 0.6;
const fxT = (f, now) => (f ? (now - f) / 1000 : Infinity);
export function play(name) {
  if (!ready || reduced()) return;
  fx[name] = performance.now();
  invalidate();
}
function fxActive(now) {
  return fxT(fx.tri, now) < TRI_GAP * 2 + TRI_EDGE + 0.1 || fxT(fx.gon, now) < GON_DUR + 0.4 || fxT(fx.sel, now) < SEL_DUR + 0.3;
}

// ---------- 姿势 ----------
function applyPose() {
  M = segmentTransforms(pose);
  absLengths = muscleLengths(M);
  lengths = refLengths
    ? Object.fromEntries(Object.entries(absLengths).map(([k, v]) => [k, { ...v, ratio: v.len / refLengths[k].len }]))
    : absLengths;
  const mat4 = {};
  for (const [s, m] of Object.entries(M)) mat4[s] = new THREE.Matrix4().fromArray(m);
  for (const b of bones) b.mesh.matrix.copy(mat4[b.seg]);
  for (const mu of muscles.values()) {
    const arr = mu.mesh.geometry.attributes.position.array, A = M[mu.from], B = M[mu.to];
    for (let i = 0; i < mu.weights.length; i++) {
      const q = blend(A, B, mu.weights[i], [mu.rest[3 * i], mu.rest[3 * i + 1], mu.rest[3 * i + 2]]);
      arr[3 * i] = q[0]; arr[3 * i + 1] = q[1]; arr[3 * i + 2] = q[2];
    }
    finishGeom(mu.mesh.geometry);
  }
  for (const s of soft) {
    const arr = s.mesh.geometry.attributes.position.array;
    for (let i = 0; i < s.bind.length; i++) {
      const [a, b, w] = s.bind[i];
      const q = blend(M[a], M[b], w, [s.rest[3 * i], s.rest[3 * i + 1], s.rest[3 * i + 2]]);
      arr[3 * i] = q[0]; arr[3 * i + 1] = q[1]; arr[3 * i + 2] = q[2];
    }
    finishGeom(s.mesh.geometry);
  }
  for (const n of nerveObjs) {
    n.group.children.forEach(c => c.geometry.dispose());
    n.group.clear();
    n.lines.forEach((line, k) => {
      const pts = line.map(pt => V3(apply(M[pt.seg], pt.p)));
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, pts.length * 10, k === 0 ? 0.09 : 0.055, 8, false), n.mat);
      mesh.renderOrder = 4;
      n.group.add(mesh);
    });
  }
  buildTriangle(performance.now());
  for (const c of cpObjs) c.mesh.position.copy(V3(apply(M[c.cp.seg], c.cp.p)));
  placeAttach();
  buildArcs();
  stepFx(performance.now());
  invalidate();
}

// 三角虚线：动效进行时每条边只画出已描到的部分
function buildTriangle(now) {
  const t = fxT(fx.tri, now);
  for (const tr of triangleObjs) {
    const pts = tr.corners.map(c => V3(apply(M[c.seg], c.p)));
    tr.line.children.forEach(c => c.geometry.dispose());
    tr.line.clear();
    const DASH = 0.32, GAP = 0.2;
    pts.forEach((a, k) => {
      const b = pts[(k + 1) % 3], len = a.distanceTo(b);
      const upto = len * (t === Infinity ? 1 : clamp01((t - k * TRI_GAP) / TRI_EDGE));
      for (let s = 0; s < upto; s += DASH + GAP) {
        const e = Math.min(upto, s + DASH);
        const seg = new THREE.LineCurve3(a.clone().lerp(b, s / len), a.clone().lerp(b, e / len));
        const m = new THREE.Mesh(new THREE.TubeGeometry(seg, 1, 0.05, 6, false), tr.mat);
        m.renderOrder = 10;
        tr.line.add(m);
      }
    });
    tr.fill.geometry.setFromPoints(pts);
    tr.fill.geometry.computeBoundingSphere();
  }
}

function placeAttach() {
  for (const a of attachObjs) {
    const key = look.selected ? `${look.selected}_${a.side}` : null;
    if (!key) continue;
    const mu = muscles.get(key), at = ATTACH[key];
    const o = V3(apply(M[mu.from], at.o)), i = V3(apply(M[mu.to], at.i));
    a.o.position.copy(o);
    a.i.position.copy(i);
    a.line.geometry.dispose();
    a.line.geometry = new THREE.TubeGeometry(new THREE.LineCurve3(o, i), 24, 0.045, 6, false);
  }
}

// 转头扇形：从寰椎后结节的方向（中立位朝后）起，扫过寰椎相对枢椎转过的角度
function buildArcs() {
  if (!arcGroup) return;
  arcGroup.children.forEach(c => c.geometry.dispose());
  arcGroup.clear();
  arcGroup.matrix.fromArray(M.c2);
  arcGroup.matrixWorldNeedsUpdate = true;
  const jt = JOINTS.find(j => j.seg === 'c1');
  const A = V3(jt.axes.rot).normalize();
  const center = V3(jt.pivot).addScaledVector(A, 1.4); // 抬到寰椎上方，上面观不被骨头挡住
  const u = new THREE.Vector3(0, 0, -1).addScaledVector(A, A.z).normalize(); // 朝后，垂直于转轴
  const v = new THREE.Vector3().crossVectors(A, u);
  const R = 4.6;
  const sector = (deg, sign, live, color = C.arc) => {
    if (deg < 0.5) return;
    const n = Math.max(4, Math.round(deg / 2)), pos = [center.x, center.y, center.z], idx = [];
    const edge = [];
    for (let k = 0; k <= n; k++) {
      const phi = sign * THREE.MathUtils.degToRad(deg) * k / n;
      const p = center.clone().addScaledVector(u, R * Math.cos(phi)).addScaledVector(v, R * Math.sin(phi));
      pos.push(p.x, p.y, p.z);
      edge.push(p);
      if (k) idx.push(0, k, k + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    const fill = new THREE.Mesh(g, onTop({ opacity: live ? 0.28 : 0.16, side: THREE.DoubleSide, color }));
    fill.renderOrder = 11;
    const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), n * 2, 0.06, 6, false), onTop({ color }));
    const spoke = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(center, edge[edge.length - 1]), 1, 0.05, 6, false), onTop({ color }));
    rim.renderOrder = spoke.renderOrder = 11;
    arcGroup.add(fill, rim, spoke);
  };
  // 转头为正（向右）时寰椎绕 +y 负向转
  const cur = rotDeg(pose);
  sector(arcMax.r, -1, cur > 0.5, limitedR() ? C.warn : C.arc);
  sector(arcMax.l, 1, cur < -0.5);
  // 起始方向的参考线
  const ref = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(center, center.clone().addScaledVector(u, R)), 1, 0.04, 6, false), onTop({ color: C.arc, opacity: 0.6 }));
  ref.renderOrder = 11;
  arcGroup.add(ref);
  // 阳性界值：两侧各一条细虚线
  if (look.arcThr) for (const sign of [-1, 1]) {
    const phi = sign * THREE.MathUtils.degToRad(look.arcThr);
    const dir = u.clone().multiplyScalar(Math.cos(phi)).addScaledVector(v, Math.sin(phi));
    // 线宽 1 像素在投影上看不见，用一段段细管子画虚线：从半径一半处画到扇形外 1 厘米
    const mat = onTop({ color: C.arc, opacity: 0.9 });
    for (let s = R * 0.5; s < R + 1; s += 0.55) {
      const a = center.clone().addScaledVector(dir, s), b = center.clone().addScaledVector(dir, Math.min(s + 0.32, R + 1));
      const seg = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, 0.04, 6, false), mat);
      seg.renderOrder = 12;
      arcGroup.add(seg);
    }
  }
  arcGroup.userData = { center, u, v, R };
}
// 受限侧：阳性示例里右侧转到受限角度时，扇形和读数换成警示色
const limitedR = () => !!look.limitR && arcMax.r >= look.limitR - 0.5;
const arcEnd = (deg, sign, out = 1.2) => {
  const { center, u, v, R } = arcGroup.userData;
  const phi = sign * THREE.MathUtils.degToRad(deg);
  const p = center.clone().addScaledVector(u, (R + out) * Math.cos(phi)).addScaledVector(v, (R + out) * Math.sin(phi));
  return apply(M.c2, [p.x, p.y, p.z]);
};

function finishGeom(g) {
  g.attributes.position.needsUpdate = true;
  g.computeVertexNormals();
  g.computeBoundingSphere();
}

export function setPose(next) {
  pose = { ...NEUTRAL, ...next };
  if (ready) { applyPose(); restyle(); }
}
export const getLengths = () => lengths;
export function setArcs(r, l) {
  if (Math.abs(r - arcMax.r) < 0.05 && Math.abs(l - arcMax.l) < 0.05) return;
  arcMax.r = r; arcMax.l = l;
  if (ready) { buildArcs(); updateLabels(); invalidate(); }
}

// ---------- 外观 ----------
const moving = () => Object.values(pose).some(v => Math.abs(v) > 1e-3);
const gonMode = () => ['gon', 'cp1', 'cp2'].includes(look.see);
// 长度变化按四舍五入后的整数百分比判断颜色；小于 3% 算不变，和长度面板一致
export const pctOf = r => Math.round((r - 1) * 100);
export const changeOf = r => { const p = pctOf(r); return Math.abs(p) < SAME ? 0 : Math.sign(p); };
const showLengthColor = () => moving() || !!refLengths;

function muscleLook(key, mu, now = performance.now()) {
  const id = mu.def.id;
  const f = new Set(look.focus || []);
  const isSel = look.selected === id, lit = isSel || f.has(id);
  const anyFocus = f.size > 0 || look.selected != null;
  let color = C.muscle.clone(), opacity = anyFocus && !lit ? 0.2 : 1, visible = true;
  if (showLengthColor()) {
    const ch = changeOf(lengths[key].ratio);
    color = ch < 0 ? C.shorten.clone() : ch > 0 ? C.lengthen.clone() : color.lerp(C.bone, 0.45);
  } else if (look.see === 'spindle') {
    // 肌梭密度三档，同一色相由浅到深：98 → 190 → 242
    color = C.sp[SPINDLE[id] >= 242 ? 2 : SPINDLE[id] >= 190 ? 1 : 0].clone();
  }
  if (lit && !showLengthColor() && look.see !== 'spindle') color.lerp(WHITE, 0.08);
  if (look.hover === key && !isSel) color.lerp(WHITE, 0.25);
  if (['atlas', 'axis', 'floor', 'artery', 'subocc'].includes(look.see) && !lit) opacity = ['atlas', 'axis'].includes(look.see) ? 0.12 : 0.22;
  if (gonMode()) { visible = id === 'oci'; opacity = 1; }
  // 三角动效：描到哪条边，对应的肌肉亮一下
  const tt = fxT(fx.tri, now);
  if (tt !== Infinity) {
    const k = TRI_MUSCLE.indexOf(id);
    if (k >= 0) color.lerp(WHITE, 0.5 * bump((tt - k * TRI_GAP) / TRI_EDGE));
  }
  return { color, opacity, visible, outline: lit && visible && opacity > 0.5 };
}

function styleMuscles(now) {
  for (const [key, mu] of muscles) {
    const l = muscleLook(key, mu, now);
    mu.mat.color.copy(l.color);
    mu.mat.opacity = l.opacity;
    mu.mat.depthWrite = l.opacity > 0.5;
    mu.mesh.visible = l.visible;
    mu.mesh.renderOrder = l.opacity > 0.5 ? 1 : 3;
    mu.outline.visible = l.outline;
    mu.outline.material.uniforms.color.value.copy(C.select);
  }
}

// 动效逐帧：枕大神经生长、卡压点跳动、起止点闪动与连线、三角描边与肌肉闪亮
function stepFx(now) {
  if (!ready) return;
  const tg = fxT(fx.gon, now), gonFrac = tg === Infinity ? 1 : easeOut(clamp01(tg / GON_DUR));
  for (const n of nerveObjs) {
    if (n.def.id !== 'gon') continue;
    const trunk = n.group.children[0];
    if (trunk) trunk.geometry.setDrawRange(0, gonFrac >= 1 ? Infinity : Math.floor(gonFrac * trunk.geometry.index.count / 6) * 6);
  }
  for (const c of cpObjs) {
    const base = look.see === c.cp.id ? 1.5 : 1;
    const pulse = tg === Infinity ? 0 : bump((tg / GON_DUR - c.frac) * 4); // 生长经过时跳一下
    c.mesh.scale.setScalar(base * (1 + 0.9 * pulse));
    c.mesh.visible = gonMode() && (tg === Infinity || gonFrac >= c.frac - 0.02);
  }
  const ts = fxT(fx.sel, now);
  for (const a of attachObjs) {
    const on = !!look.selected && !gonMode();
    a.o.visible = a.i.visible = a.line.visible = on;
    if (!on) continue;
    a.o.scale.setScalar(1 + 0.9 * (ts === Infinity ? 0 : bump(ts / 0.35)));
    a.i.scale.setScalar(1 + 0.9 * (ts === Infinity ? 0 : bump((ts - 0.25) / 0.35)));
    const lf = ts === Infinity ? 1 : clamp01(ts / SEL_DUR);
    a.line.geometry.setDrawRange(0, lf >= 1 ? Infinity : Math.floor(lf * a.line.geometry.index.count / 6) * 6);
  }
  if (fx.tri) buildTriangle(now);
  styleMuscles(now);
}

function restyle() {
  if (!ready) return;
  for (const b of bones) {
    let c = b.seg === 'c1' ? C.c1 : b.seg === 'c2' ? C.c2 : C.bone;
    b.mesh.material.color.copy(c);
    b.mesh.visible = b.seg !== 'skull' || look.layers.skull;
    // 讲「底」时只亮寰椎，其余骨淡一些
    const ghostSkull = look.skullGhost && b.seg === 'skull';
    const dimBone = (look.see === 'floor' && b.seg !== 'c1') || (look.see === 'atlas' && b.seg === 'c2') || (look.see === 'axis' && b.seg === 'c1');
    b.mesh.material.transparent = ghostSkull || dimBone;
    b.mesh.material.opacity = ghostSkull ? 0.18 : dimBone ? 0.4 : 1;
    b.mesh.material.depthWrite = !ghostSkull;
    b.mesh.renderOrder = ghostSkull ? 7 : 0;
  }
  for (const s of soft) {
    if (s.kind === 'vessel') {
      s.mat.color.copy(C.artery);
      const dim = look.arteryDim || (look.see && !['artery', 'floor', 'subocc'].includes(look.see));
      s.mat.opacity = dim ? 0.3 : 1;
      s.mat.depthWrite = !dim;
      s.mesh.visible = (look.layers.artery || look.see === 'artery') && !gonMode();
    } else {
      s.mat.color.copy(C.superficial);
      s.mesh.visible = gonMode() ? s.which === 'semispinalis' : (look.layers.superficial || (look.see === 'floor' && s.which === 'semispinalis'));
      s.mat.opacity = gonMode() || look.see === 'floor' ? 0.42 : 0.55;
    }
  }
  for (const n of nerveObjs) {
    n.mat.color.copy(C.nerve);
    const on = n.def.id === 'gon' ? (look.layers.gon || gonMode()) : ((look.layers.subocc || look.see === 'subocc') && !gonMode());
    n.group.visible = on;
    // 讲某一结构时，其余神经变淡
    const other = (look.see === 'subocc' && n.def.id === 'gon') || (gonMode() && n.def.id !== 'gon')
      || (['artery', 'floor', 'triangle'].includes(look.see));
    n.mat.opacity = (other ? 0.3 : 1) * (look.dimLeft && n.side === 'l' ? 0.3 : 1);
    n.mat.depthWrite = n.mat.opacity > 0.5;
  }
  const triOn = (look.layers.triangle || look.see === 'triangle') && !gonMode();
  for (const t of triangleObjs) {
    t.mat.color.copy(C.triangle);
    t.fill.material.color.copy(C.triangle);
    t.line.visible = t.fill.visible = triOn;
  }
  for (const c of cpObjs) c.mesh.material.color.copy(C.cp);
  for (const a of attachObjs) { a.o.material.color.copy(C.origin); a.i.material.color.copy(C.insert); a.line.material.color.copy(C.select); }
  const showGhost = look.ghost && pose.fhp > 0.02;
  ghosts.forEach(g => { g.visible = showGhost && look.layers.skull; g.material.color.copy(C.ghost); });
  plumb.visible = showGhost;
  plumb.material.color.copy(C.ghost);
  arcGroup.visible = look.arcs;
  stepFx(performance.now());
  updateLabels();
  invalidate();
}

export function setLook(patch) {
  const prev = look;
  look = { ...look, ...patch, layers: { ...look.layers, ...(patch.layers || {}) } };
  if ('lengthRef' in patch && JSON.stringify(patch.lengthRef) !== JSON.stringify(prev.lengthRef)) {
    refLengths = look.lengthRef ? muscleLengths(segmentTransforms({ ...NEUTRAL, ...look.lengthRef })) : null;
    if (ready) applyPose();
  }
  if ((look.arcs !== prev.arcs || look.limitR !== prev.limitR || look.arcThr !== prev.arcThr) && ready) buildArcs();
  if (patch.hots) buildHots();
  if (look.selected !== prev.selected) {
    if (look.selected) { if (ready) placeAttach(); play('sel'); } else fx.sel = null;
  }
  restyle();
}
export const getLook = () => look;

export function setTheme() {
  readColors();
  if (ready) buildArcs();
  restyle();
}

// ---------- 标签 ----------
const labels = [];
function labelEl(text, cls) {
  const el = document.createElement('div');
  el.className = 'so-label ' + (cls || '');
  el.textContent = text;
  labelBox.appendChild(el);
  return el;
}
const mid = key => { const at = ATTACH[key]; return [0, 1, 2].map(i => (at.o[i] + at.i[i]) / 2); };

function updateLabels() {
  labels.forEach(l => l.el.remove());
  labels.length = 0;
  const want = [];
  const lit = new Set([...(look.focus || []), ...(look.selected ? [look.selected] : [])]);
  if (gonMode()) lit.add('oci');
  // 本体感觉：右侧四条标肌梭密度
  if (look.see === 'spindle' && !showLengthColor()) {
    for (const [key, mu] of muscles) {
      const id = mu.def.id;
      if (mu.side !== 'r' || !SPINDLE_NAME[id]) continue;
      want.push({ text: `${SPINDLE_NAME[id]} 约 ${SPINDLE[id]} 个/克`, cls: 'focal', anchor: () => blend(M[mu.from], M[mu.to], 0.5, mid(key)) });
    }
  } else {
    // 高亮的肌肉两侧都标
    for (const [key, mu] of muscles) {
      if (!lit.has(mu.def.id)) continue;
      want.push({ text: mu.def.name, cls: 'focal', anchor: () => blend(M[mu.from], M[mu.to], 0.5, mid(key)) });
    }
  }
  // 选中肌肉：右侧标起点、止点
  if (look.selected && !gonMode()) {
    const key = `${look.selected}_r`, mu = muscles.get(key), at = ATTACH[key];
    want.push({ text: '起点', cls: 'attach', anchor: () => apply(M[mu.from], at.o) });
    want.push({ text: '止点', cls: 'attach', anchor: () => apply(M[mu.to], at.i) });
  }
  // 有编号热点时（结构页、三角页）只标当前条目讲的结构，其余靠编号，免得文字和编号挤在一起
  const hotMode = (look.hots || []).length > 0;
  if ((hotMode ? look.see === 'triangle' : (look.layers.triangle || look.see === 'triangle')) && !gonMode()) {
    for (const t of triangleObjs) {
      want.push({ text: '枕下三角', cls: 'tri', anchor: () => {
        const ps = t.corners.map(c => apply(M[c.seg], c.p));
        return [0, 1, 2].map(i => (ps[0][i] + ps[1][i] + ps[2][i]) / 3);
      } });
    }
  }
  for (const n of nerveObjs.filter(n => n.side === 'r' && n.group.visible && (!hotMode || (n.def.id === 'gon' ? gonMode() : look.see === 'subocc')))) {
    const line = n.lines[0], pt = n.def.id === 'gon' ? line[gonMode() ? 8 : 6] : line[1];
    want.push({ text: n.def.name, cls: 'nerve', anchor: () => apply(M[pt.seg], pt.p) });
  }
  if (!gonMode() && (look.see === 'artery' || (!hotMode && look.layers.artery && (look.layers.subocc || look.see === 'floor')))) {
    want.push({ text: '椎动脉', cls: 'artery', anchor: () => apply(M.c1, [-2.9, 1.25, 1.6]) });
  }
  if (gonMode() || look.see === 'floor') {
    want.push({ text: '头半棘肌', cls: 'ctx', anchor: () => apply(M.skull, [-2.6, 2.6, -2.6]) });
  }
  if (gonMode()) {
    for (const c of cpObjs.filter(c => !hotMode || look.see === c.cp.id || look.see === 'gon')) {
      const on = look.see === c.cp.id;
      // 画布窄时只写编号，全名在信息框里
      const full = on && canvas.clientWidth >= 560;
      want.push({ text: full ? `卡压点 ${c.cp.n}：${c.cp.name}` : `卡压点 ${c.cp.n}`, cls: 'cp' + (on ? ' on' : ''), anchor: () => apply(M[c.cp.seg], c.cp.p) });
    }
  }
  if (look.see === 'floor') want.push({ text: '寰椎后弓', cls: 'bone-c1', anchor: () => apply(M.c1, [-1.6, 0.3, -0.2]) });
  if (look.see === 'atlas') {
    want.push({ text: '寰椎 C1', cls: 'bone-c1', anchor: () => apply(M.c1, [3.4, 0.6, 2.4]) });
    want.push({ text: '后弓', cls: 'bone-c1', anchor: () => apply(M.c1, [0, 0.6, -0.8]) });
  }
  if (look.see === 'axis') {
    want.push({ text: '齿突', cls: 'bone-c2', anchor: () => apply(M.c2, [0.6, 1.45, 3.4]) });
    want.push({ text: '枢椎 C2', cls: 'bone-c2', anchor: () => apply(M.c2, [2.2, -1.2, 1.5]) });
  }
  if (look.arcs) {
    const lim = limitedR();
    if (arcMax.r >= 0.5) want.push({ text: `右转 ${Math.round(arcMax.r)}°${lim ? ' · 受限' : ''}`, cls: 'arc' + (lim ? ' warn' : ''), anchor: () => arcEnd(arcMax.r, -1) });
    if (arcMax.l >= 0.5) want.push({ text: `左转 ${Math.round(arcMax.l)}°`, cls: 'arc', anchor: () => arcEnd(arcMax.l, 1) });
    if (look.arcThr && arcMax.r + arcMax.l >= 0.5) want.push({ text: `${look.arcThr}° 界值`, cls: 'ghost', anchor: () => arcEnd(look.arcThr, -1, 1.6) });
  }
  if (plumb.visible) want.push({ text: '中立位', cls: 'ghost', anchor: () => [0, 8.2, plumb.position.z] });
  for (const w of want) labels.push({ ...w, el: labelEl(w.text, w.cls) });
  placeLabels();
}

function placeLabels() {
  const rect = canvas.getBoundingClientRect();
  const v = new THREE.Vector3();
  const toScreen = p => { v.copy(V3(p)).project(camera); return { x: ((v.x + 1) / 2) * rect.width, y: ((1 - v.y) / 2) * rect.height, off: v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05 }; };
  // 热点画在标签上层；标签先让开热点（圆外再留 4 像素）
  const circles = hots.filter(h => h.shown).map(h => ({ x: h.sx, y: h.sy, r: h.r + 4 }));
  const items = labels.map(l => { const p = l.anchor(); return { l, p, s: toScreen(p) }; });
  // 选中热点自己的名称标签：锚点就在热点上的那个，固定排在热点右侧，隔一个热点直径
  const sel = hots.find(h => h.shown && h.on);
  let own = null;
  if (sel) {
    let best = 26;
    for (const it of items) {
      if (it.s.off || ['attach', 'arc', 'ghost'].includes(it.l.cls.split(' ')[0])) continue;
      const d = Math.hypot(it.s.x - sel.sx, it.s.y - sel.sy);
      if (d < best) { best = d; own = it; }
    }
  }
  const placed = [];
  const att = items.filter(i => i.l.cls === 'attach');
  const order = [...(own ? [own] : []), ...att, ...items.filter(i => i !== own && !att.includes(i))];
  for (const it of order) {
    const { l, s } = it;
    l.el.style.display = s.off ? 'none' : '';
    if (s.off) continue;
    const w = l.el.offsetWidth, h = l.el.offsetHeight;
    let x, y;
    if (it === own) {
      // 默认右侧；右侧压着别的热点时依次试左、上、下
      const others = circles.filter(c => c.x !== sel.sx || c.y !== sel.sy);
      const gap = sel.r * 2;
      const tries = [[sel.sx + sel.r + gap, sel.sy - h / 2], [sel.sx - sel.r - gap - w, sel.sy - h / 2],
        [sel.sx - w / 2, sel.sy - sel.r - gap - h], [sel.sx - w / 2, sel.sy + sel.r + gap]];
      [x, y] = tries.find(([tx, ty]) => !others.some(c => c.x + c.r > tx && c.x - c.r < tx + w && c.y + c.r > ty && c.y - c.r < ty + h)) || tries[0];
    } else if (l.cls === 'attach') {
      // 起点、止点：紧贴自己的圆点，排在圆点外侧上方（外侧 = 远离正中线），间距不超过一个圆点直径；
      // 压着热点或已放标签时依次试内侧上方、外侧下方、内侧下方，始终不离开圆点
      const mx = toScreen([0, it.p[1], it.p[2]]).x, out = s.x >= mx ? 1 : -1, d = 7;
      const at = (sx, sy) => [sx > 0 ? s.x + d : s.x - d - w, sy < 0 ? s.y - d - h : s.y + d];
      const tries = [at(out, -1), at(-out, -1), at(out, 1), at(-out, 1)];
      const bad = ([tx, ty]) => circles.some(c => c.x + c.r > tx && c.x - c.r < tx + w && c.y + c.r > ty && c.y - c.r < ty + h)
        || placed.some(q => tx < q.x + q.w + 2 && q.x < tx + w + 2 && ty < q.y + q.h + 2 && q.y < ty + h + 2);
      [x, y] = tries.find(t => !bad(t)) || tries[0];
    } else {
      x = s.x - w / 2; y = s.y - h * 1.3;
      const hitL = yy => placed.some(p => x < p.x + p.w + 4 && p.x < x + w + 4 && yy < p.y + p.h + 2 && p.y < yy + h + 2);
      const hitC = yy => circles.find(c => c.x + c.r > x && c.x - c.r < x + w && c.y + c.r > yy && c.y - c.r < yy + h);
      // 依次试原位、紧贴热点上下、再往上下各挪几格；取第一个既不压热点也不压已放标签的位置，
      // 找不到时至少不压热点
      const y0 = y, c0 = hitC(y0), tries = [y0];
      if (c0) tries.push(c0.y - c0.r - h, c0.y + c0.r);
      for (let k = 1; k <= 4; k++) tries.push(y0 - k * (h + 3), y0 + k * (h + 3));
      y = tries.find(t => !hitC(t) && !hitL(t)) ?? tries.find(t => !hitC(t)) ?? y0;
    }
    // 不出画布：贴边时往里收
    x = Math.max(2, Math.min(rect.width - w - 2, x)); y = Math.max(2, Math.min(rect.height - h - 2, y));
    placed.push({ x, y, w, h });
    l.el.style.transform = `translate(${x}px, ${y}px)`;
  }
}

// ---------- 编号热点：跟着模型走；被骨骼或肌肉挡住时变淡；不压在画布浮层（长度面板、读数）上 ----------
let hots = [], occT = 0;
function hotPos(h) {
  if (h.muscle) return blend(M[muscleById[h.muscle].from], M[muscleById[h.muscle].to], 0.5, mid(`${h.muscle}_r`));
  if (h.tri) { const ps = TRIANGLE.map(c => apply(M[c.seg], c.p)); return [0, 1, 2].map(i => (ps[0][i] + ps[1][i] + ps[2][i]) / 3); }
  return apply(M[h.seg], h.p);
}
function buildHots() {
  if (!hotBox) return;
  hotBox.replaceChildren();
  hots = (look.hots || []).map(h => {
    const el = document.createElement('button');
    el.className = 'so-hot' + (h.on ? ' on' : '');
    el.textContent = h.n;
    el.title = h.title || '';
    el.setAttribute('aria-label', `${h.n} ${h.title || ''}`);
    el.addEventListener('click', ev => { ev.stopPropagation(); handlers.hot?.(h.id); });
    hotBox.appendChild(el);
    return { ...h, el, hidden: false };
  });
  occT = 0;
  invalidate();
}
// 热点对应的结构：隐藏则热点隐藏，淡出（不透明度低于一半）则热点一起变淡
function hotTarget(h) {
  const m = (visible, opacity = 1) => ({ visible, opacity });
  if (h.hot.muscle) { const mu = muscles.get(`${h.hot.muscle}_r`); return [m(mu.mesh.visible, mu.mat.opacity)]; }
  if (h.hot.tri) return triangleObjs.filter(t => t.side === 'r').map(t => m(t.line.visible));
  if (['atlas', 'floor', 'axis'].includes(h.id)) return bones.filter(b => b.seg === (h.id === 'axis' ? 'c2' : 'c1')).map(b => m(b.mesh.visible, b.mesh.material.opacity));
  if (h.id === 'artery') return soft.filter(s => s.kind === 'vessel').map(s => m(s.mesh.visible, s.mat.opacity));
  const nerve = id => nerveObjs.filter(n => n.def.id === id && n.side === 'r').map(n => m(n.group.visible, n.mat.opacity));
  if (h.id === 'subocc' || h.id === 'gon') return nerve(h.id);
  // 卡压点在枕大神经上：神经显示而卡压点标记未显示时，热点变淡
  const cp = cpObjs.find(c => c.cp.id === h.id);
  if (cp) return nerve('gon').map(n => m(n.visible, cp.mesh.visible ? n.opacity : 0.3));
  return [m(true)];
}
function hotState(h) {
  const t = hotTarget(h).filter(o => o.visible);
  return !t.length ? 'gone' : Math.max(...t.map(o => o.opacity)) < 0.5 ? 'faded' : 'ok';
}
function placeHots(now) {
  if (!hots.length) return;
  const rect = canvas.getBoundingClientRect(), v = new THREE.Vector3();
  // 被信息框或长度面板盖住的热点变淡（仍可点），免得误点
  const cover = [...canvas.parentElement.querySelectorAll('.so-lenpanel:not(.is-hidden):not(.idle), .so-info:not(.is-hidden)')]
    .filter(e => getComputedStyle(e).display !== 'none').map(e => e.getBoundingClientRect());
  // 遮挡判断较费时：最多每 150 毫秒算一次
  const doOcc = now - occT > 150;
  if (doOcc) occT = now;
  const occluders = doOcc ? pickables.filter(o => o.visible && o.material.opacity >= 0.5) : null;
  for (const h of hots) {
    const w = V3(hotPos(h.hot));
    v.copy(w).project(camera);
    const x = ((v.x + 1) / 2) * rect.width, y = ((1 - v.y) / 2) * rect.height;
    const st = hotState(h);
    const off = st === 'gone' || v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1;
    const covered = cover.some(r => x + rect.left > r.left - 4 && x + rect.left < r.right + 4 && y + rect.top > r.top - 4 && y + rect.top < r.bottom + 4);
    h.el.style.display = off ? 'none' : '';
    h.shown = !off;
    if (off) continue;
    h.sx = x; h.sy = y; h.r = h.el.offsetWidth / 2;
    h.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    h.faded = st === 'faded' || covered;
    if (doOcc) {
      const own = h.hot.muscle ? [`${h.hot.muscle}_r`] : [];
      const dir = w.clone().sub(camera.position), d = dir.length();
      ray.set(camera.position, dir.normalize());
      ray.far = d - 0.5;
      const hit = ray.intersectObjects(occluders.filter(o => !own.includes(o.userData.key)), false)[0];
      ray.far = Infinity;
      h.occ = !!hit;
    }
    h.el.classList.toggle('hidden', !!h.occ || h.faded);
  }
}

// ---------- 方位标：把患者的前后左右上投到屏幕上 ----------
const AXES = [['前', [0, 0, 1]], ['后', [0, 0, -1]], ['左', [1, 0, 0]], ['右', [-1, 0, 0]], ['上', [0, 1, 0]]];
function drawGizmo() {
  if (!gizmoEl) return;
  const q = camera.quaternion.clone().invert();
  const R = 22, c = 42;
  let lines = '', texts = '';
  const used = [];
  for (const [name, d] of AXES) {
    const v = V3(d).applyQuaternion(q);
    const len = Math.hypot(v.x, v.y);
    if (len < 0.35) continue; // 几乎正对或背对镜头的方向不画，免得挤在中心
    const ux = v.x / len, uy = v.y / len;
    const x = c + v.x * R, y = c - v.y * R;
    const tx = x + ux * 9, ty = y - uy * 9;
    const front = name === '前';
    if (used.some(([ux2, uy2]) => Math.hypot(ux2 - tx, uy2 - ty) < 13)) continue; // 和已画的字挤在一起就不画这一向
    used.push([tx, ty]);
    lines += `<line x1="${c}" y1="${c}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="g-${front ? 'front' : 'axis'}"/>`;
    texts += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" class="g-text${front ? ' g-front-t' : ''}">${name}</text>`;
  }
  gizmoEl.innerHTML = `<svg viewBox="0 0 84 84" width="84" height="84" aria-hidden="true"><circle cx="${c}" cy="${c}" r="2.5" class="g-dot"/>${lines}${texts}</svg>`;
}

// ---------- 视角 ----------
function camGoal(name) {
  const c = CAMS[name] || CAMS.back;
  let target = c.target || DEFAULT_TARGET;
  if (c.follow) target = apply(segmentTransforms({ ...NEUTRAL, ...c.follow }).c1, DEFAULT_TARGET);
  const d = V3(c.dir).normalize().multiplyScalar(c.dist);
  return { pos: V3(target).add(d), target: V3(target) };
}

export function setCam(name, animate = true) {
  if (!ready) { pendingCam = name; return; }
  const goal = camGoal(name);
  if (!animate || reduced()) {
    camTween = null;
    camera.position.copy(goal.pos); controls.target.copy(goal.target); controls.update(); invalidate(); return;
  }
  camTween = { t0: performance.now(), dur: 520, fromPos: camera.position.clone(), fromTarget: controls.target.clone(), ...goal };
  invalidate();
}
let pendingCam = 'back';

// ---------- 点选 ----------
const ray = new THREE.Raycaster();
function hit(ev) {
  const rect = canvas.getBoundingClientRect();
  const m = new THREE.Vector2(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(m, camera);
  // 骨骼和浅层肌也参与求交：点在它们上面时不算点中后面的枕下肌
  const hits = ray.intersectObjects(pickables.filter(o => o.visible && !(o.material.opacity < 0.2)), false);
  const first = hits[0];
  return first && first.object.userData.kind === 'muscle' ? first.object.userData.key : null;
}

function bindPointer() {
  let down = null;
  canvas.addEventListener('pointerdown', ev => { down = [ev.clientX, ev.clientY]; });
  canvas.addEventListener('pointerup', ev => {
    if (!down || Math.hypot(ev.clientX - down[0], ev.clientY - down[1]) > 5) return;
    handlers.pick(hit(ev));
  });
  canvas.addEventListener('pointermove', ev => {
    if (ev.buttons) return;
    const k = hit(ev);
    if (k !== look.hover) {
      look.hover = k;
      canvas.style.cursor = k ? 'pointer' : '';
      handlers.hover(k);
      restyle();
    }
  });
  canvas.addEventListener('pointerleave', () => { if (look.hover) { look.hover = null; handlers.hover(null); restyle(); } });
}

// ---------- 渲染循环 ----------
function invalidate() { if (ready && !raf) raf = requestAnimationFrame(frame); }

function frame(now) {
  raf = 0;
  if (camTween) {
    const t = Math.min(1, (now - camTween.t0) / camTween.dur), e = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(camTween.fromPos, camTween.pos, e);
    controls.target.lerpVectors(camTween.fromTarget, camTween.target, e);
    if (t >= 1) camTween = null;
  }
  const animating = fxActive(now);
  if (animating) stepFx(now);
  else if (fx.tri || fx.gon || fx.sel) { fx.tri = fx.gon = fx.sel = null; stepFx(now); }
  const moved = controls.update();
  renderer.render(scene, camera);
  placeHots(now);
  placeLabels();
  drawGizmo();
  if (camTween || moved || animating) invalidate();
}

// 界面走查用（tests/ui/suboccipital-ui.js）：不透明的骨骼、肌肉投到画布上的范围，单位为画布像素。
// 只取不透明的部件（虚影、变淡的不算），每隔几个顶点取一个，够判断镜头有没有把模型推进渐隐区。
export function screenExtent() {
  const rect = canvas.getBoundingClientRect(), v = new THREE.Vector3();
  const ext = { bones: null, muscles: null };
  const add = (k, mesh) => {
    if (!mesh.visible || (mesh.material.transparent && mesh.material.opacity < 0.5)) return;
    const pos = mesh.geometry.attributes.position, e = (ext[k] ||= { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity });
    for (let i = 0; i < pos.count; i += 4) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).project(camera);
      if (v.z > 1) continue;
      const x = ((v.x + 1) / 2) * rect.width, y = ((1 - v.y) / 2) * rect.height;
      e.left = Math.min(e.left, x); e.right = Math.max(e.right, x); e.top = Math.min(e.top, y); e.bottom = Math.max(e.bottom, y);
    }
  };
  bones.forEach(b => add('bones', b.mesh));
  muscles.forEach(m => add('muscles', m.mesh));
  return ext;
}

// 信息框浮在画布右侧时，把画面整体左移 inset 像素，模型主体不被信息框和长度面板挡住
// 可用宽度不够时（中等宽度、窄屏）整体拉远 zoom 倍，各主题的镜头按 1280 宽调好，不必每个宽度再调一遍
let inset = 0, zoom = 1;
export function setInset(px, z = 1) { if (px !== inset || z !== zoom) { inset = px; zoom = z; if (renderer) resize(); } }
function resize() {
  const r = canvas.parentElement.getBoundingClientRect();
  if (!r.width || !r.height) return;
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height;
  camera.zoom = zoom;
  if (inset) camera.setViewOffset(r.width, r.height, inset, 0, r.width, r.height);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
  invalidate();
}

// ---------- 初始化 ----------
export async function init(root, h) {
  handlers = { ...handlers, ...h };
  canvas = root.querySelector('canvas');
  labelBox = root.querySelector('.so-labels');
  hotBox = root.querySelector('.so-hots');
  captionEl = root.querySelector('.so-caption');
  gizmoEl = root.querySelector('.so-gizmo');
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (err) {
    captionEl.textContent = '此浏览器无法创建 WebGL，3D 视图不可用。';
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, 1, 0.5, 400);
  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.12;
  controls.minDistance = 8;
  controls.maxDistance = 120;
  controls.addEventListener('start', () => { camTween = null; handlers.camMoved?.(); });
  controls.addEventListener('change', invalidate);
  scene.add(new THREE.HemisphereLight('#f8fafc', '#334155', 1.25));
  const key = new THREE.DirectionalLight('#ffffff', 1.4);
  key.position.set(-20, 30, -30);
  const fill = new THREE.DirectionalLight('#ffffff', 0.7);
  fill.position.set(25, 5, 30);
  scene.add(key, fill);
  readColors();
  captionEl.textContent = '正在加载 3D 网格…';
  let parts;
  try {
    parts = await loadMeshPack(MESH_BASE);
  } catch (err) {
    console.warn('枕下区网格加载失败', err);
    renderer.dispose();
    captionEl.textContent = '3D 数据加载失败（assets/suboccipital/ 下的文件缺失或损坏），3D 视图不可用。';
    return false;
  }
  captionEl.textContent = '';
  ready = true;
  build(parts);
  bindPointer();
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();
  setCam(pendingCam, false);
  return true;
}
