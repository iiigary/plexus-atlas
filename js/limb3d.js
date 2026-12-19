// 肢体「肌肉」页的真实网格视图（BodyParts3D 4.0，CC BY 4.0）。
// 网格由 tools/build-limb-meshes.mjs 生成，路径见数据包 META.limbMeshes。臂丛里 BodyParts3D 没有的肌肉（背阔肌）
// 取自 assets/plexus/ 的 Z-Anatomy 网格（CC BY-SA 4.0，与「3D 解剖」视图共用，坐标系相同）。
// 每块肌肉的状态（与 SVG 分区的类名相同：active-motor、active-lesion…）由 limb.js 每次高亮时传进来，
// 所以图上的说法和下方摘要始终一致。按需渲染：只有拖动、补间、状态变化时才画。
// 前面观和后面观左右并排画在同一块画布上：左半是受控镜头（前面观），右半的镜头总在它绕竖轴转 180° 的位置，
// 拖动任一半，两边一起转，始终一前一后。
import { PlexusModel, META, LIMB } from './atlas.js';
import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { loadMeshPack } from './meshpack.js';

const FOV = 30;

// 补充包只取主包里没有的肌肉；加载失败时照常显示，缺的肌肉由 limb.js 在图下方放文字按钮代替
async function loadParts() {
  const { main: mainAsset, extra: extraAsset } = META.limbMeshes;
  const [main, extra] = await Promise.all([
    loadMeshPack(mainAsset),
    !extraAsset ? [] : loadMeshPack(extraAsset).catch(err => { console.warn('补充肌肉网格加载失败', err); return []; }),
  ]);
  const have = new Set(main.map(p => p.zone).filter(Boolean));
  return [...main, ...extra.filter(p => p.zone && !have.has(p.zone))];
}

let root, canvas, labelBox, renderer, scene, camera, cameraBack, controls;
let ready = false, visible = false, raf = 0;
let onClick = () => {}, onHover = () => {};
const zones = new Map();   // id → { mat, meshes[], c: Vector3, label, status, linked, flashUntil }
const pickables = [];      // 肌肉 + 骨骼（骨骼只用来挡住后面的点击）
const bgMats = { muscle: null, bone: null, rib: null };
let hoverId = null, fitDist = 150;
const frontLights = [], backLights = [];
const center = new THREE.Vector3();
let C = {};

// ---------- 颜色：直接读页面的主题变量，跟随明暗主题 ----------
function readColors() {
  const cs = getComputedStyle(document.documentElement);
  const v = n => new THREE.Color(cs.getPropertyValue(n).trim() || '#888');
  const mix = (a, b, t) => a.clone().lerp(b, t);
  const base = v('--muscle-base'), stroke = v('--skin-stroke'), surface = v('--surface');
  const dark = document.documentElement.dataset.theme === 'dark';
  C = {
    dark,
    rest: mix(base, stroke, dark ? 0.45 : 0.6),
    bgMuscle: mix(base, stroke, dark ? 0.2 : 0.35),
    bone: mix(surface, stroke, dark ? 0.6 : 0.18),
    active: v('--muscle-active'),
    lesion: v('--lesion-color'),
    keep: v('--keep-color'),
    muted: v('--muted'),
    accent: v('--accent'),
    base,
  };
}

// 状态 → 外观
const LOOKS = {
  'quiz-ok': () => ({ color: C.keep, opacity: 1 }),
  'quiz-missed': () => ({ color: C.lesion, opacity: 0.55 }),
  'quiz-extra': () => ({ color: C.muted, opacity: 1 }),
  picked: () => ({ color: C.accent, opacity: 1 }),
  'active-lesion': () => ({ color: C.lesion, opacity: 1 }),
  'active-lesion-partial': () => ({ color: C.rest.clone().lerp(C.lesion, 0.55), opacity: 1 }),
  spared: () => ({ color: C.rest.clone().lerp(C.keep, 0.6), opacity: 0.6 }),
  'active-motor': () => ({ color: C.active, opacity: 1 }),
  'active-part': () => ({ color: C.rest.clone().lerp(C.active, 0.5), opacity: 0.9 }),
};

function buildScene(parts) {
  const mk = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0, ...extra });
  bgMats.bone = mk(C.bone, { roughness: 0.8 });
  bgMats.rib = mk(C.bone, { roughness: 0.8, transparent: true, opacity: 0.45, depthWrite: false });
  bgMats.muscle = mk(C.bgMuscle, { transparent: true });

  const box = new THREE.Box3();
  for (const p of parts) {
    let mat;
    if (p.zone) {
      if (!zones.has(p.zone)) {
        zones.set(p.zone, { id: p.zone, mat: mk(C.rest, { transparent: true }), meshes: [], c: new THREE.Vector3(), w: 0, status: null, linked: false, flashUntil: 0 });
      }
      mat = zones.get(p.zone).mat;
    } else mat = bgMats[p.kind === 'bg' ? 'muscle' : p.kind];
    const mesh = new THREE.Mesh(p.geometry, mat);
    mesh.userData = { zoneId: p.zone, kind: p.kind };
    scene.add(mesh);
    if (p.kind !== 'rib') pickables.push(mesh);
    if (p.zone) {
      const z = zones.get(p.zone);
      z.meshes.push(mesh);
      // 标签放在各部件质心的加权平均处
      z.c.multiplyScalar(z.w).add(new THREE.Vector3(...p.c).multiplyScalar(p.vCount)).divideScalar(z.w + p.vCount);
      z.w += p.vCount;
    }
    p.geometry.computeBoundingBox();
    box.union(p.geometry.boundingBox);
  }
  box.getCenter(center);
  const size = box.getSize(new THREE.Vector3());
  // 1.04：上下只留很窄的边（原来 1.14，模型上方空出一截，2026-12-19 收紧）
  fitDist = (size.y / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * 1.04 + size.z / 2;

  zones.forEach(z => {
    const el = document.createElement('span');
    el.className = 'l3-label';
    el.textContent = PlexusModel.zone(z.id).name;
    labelBox.appendChild(el);
    z.label = el;
  });
}

// ---------- 镜头 ----------
// 前面观：镜头在前方（+Z），右臂在左半画面的左侧；右半的后面观镜头由它绕竖轴转 180° 得到
function fitDistance() {
  return fitDist / Math.max(0.6, Math.min(1, camera.aspect / 0.62));
}

const halfTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
function syncBack() {
  cameraBack.position.copy(camera.position).sub(controls.target).applyQuaternion(halfTurn).add(controls.target);
  cameraBack.quaternion.copy(halfTurn).multiply(camera.quaternion);
  cameraBack.updateMatrixWorld();
}

// 回到正前方（左半正前、右半正后）：双击画布或「重置」
export function resetView() {
  if (!controls) return;
  controls.target.copy(center);
  camera.position.set(0, 0, fitDistance()).add(center);
  camera.lookAt(center);
  controls.update();
  invalidate();
}

// 画面左半是前面观，右半是后面观；返回指针所在的那一半的镜头和半幅内的归一化坐标
function viewAt(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  const half = r.width / 2;
  const back = clientX - r.left > half;
  const x = clientX - r.left - (back ? half : 0);
  return { cam: back ? cameraBack : camera, ndc: new THREE.Vector2((x / half) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1) };
}

// ---------- 拾取 ----------
const raycaster = new THREE.Raycaster();
function pick(ev) {
  const { cam, ndc } = viewAt(ev.clientX, ev.clientY);
  raycaster.setFromCamera(ndc, cam);
  let faded = null;
  for (const h of raycaster.intersectObjects(pickables, false)) {
    const { zoneId } = h.object.userData;
    const solid = h.object.material.opacity > 0.5;
    if (zoneId && solid) return zoneId;          // 实心肌肉：直接命中
    if (zoneId) { faded = faded || zoneId; continue; } // 变淡的浅层肌：先记下，继续往里找高亮的深层肌
    if (solid) break;                            // 骨骼或灰色背景肌挡住了
  }
  return faded;
}

function bindPointer() {
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointermove', e => {
    if (e.buttons) return;
    setHover(pick(e));
  });
  canvas.addEventListener('pointerleave', () => setHover(null));
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) { down = null; return; }
    down = null;
    const id = pick(e);
    if (id) onClick(id);
  });
}

function setHover(id) {
  if (id === hoverId) return;
  hoverId = id;
  canvas.style.cursor = id ? 'pointer' : '';
  onHover(id);
  restyle();
}

// ---------- 样式 ----------
function restyle() {
  if (!ready) return;
  const anyStatus = [...zones.values()].some(z => z.status);
  const now = performance.now();
  zones.forEach(z => {
    const look = z.status ? LOOKS[z.status]() : null;
    const hot = z.id === hoverId || z.linked || z.flashUntil > now;
    const color = look ? look.color : C.rest;
    const opacity = look ? look.opacity : anyStatus ? 0.13 : 1;
    z.mat.color.copy(color);
    z.mat.opacity = hot && !look ? Math.max(opacity, 0.85) : opacity;
    z.mat.depthWrite = z.mat.opacity > 0.5;
    z.mat.emissive.copy(hot ? (look ? color : C.accent) : new THREE.Color(0));
    z.mat.emissiveIntensity = hot ? (z.flashUntil > now ? 0.6 : 0.35) : 0;
    z.label.className = 'l3-label' + (z.status ? ' ' + z.status : '') + (hot ? ' hot' : '');
  });
  // 有状态时灰色背景肌也变淡，免得挡住深层的高亮肌
  bgMats.muscle.opacity = anyStatus ? 0.12 : 1;
  bgMats.muscle.depthWrite = !anyStatus;
  invalidate();
}

// status：Map(分区 id → 状态)，没有列出的肌肉回到默认外观
export function setZoneStates(status) {
  zones.forEach((z, id) => {
    z.status = LOOKS[status.get(id)] ? status.get(id) : null;
  });
  restyle();
}

export function link(id, on) {
  const z = zones.get(id);
  if (!z) return;
  z.linked = on;
  restyle();
}

export function flash(id) {
  const z = zones.get(id);
  if (!z) return;
  z.flashUntil = performance.now() + 1300;
  restyle();
  setTimeout(restyle, 1350);
}

export function has(id) { return zones.has(id); }

export function setTheme() {
  if (!ready) return;
  readColors();
  bgMats.bone.color.copy(C.bone);
  bgMats.rib.color.copy(C.bone);
  bgMats.muscle.color.copy(C.bgMuscle);
  restyle();
}

// ---------- 标签：悬停的、被摘要芯片指着的肌肉；高亮的肌肉不多时也标上 ----------
// 受累肌肉一多（如上干损伤），标签会盖住模型，名称改由下方摘要列出，悬停芯片时再在图上标出
const MAX_STATUS_LABELS = 3;
const tmp = new THREE.Vector3(), toFront = new THREE.Vector3();
function updateLabels() {
  const w = canvas.clientWidth / 2, h = canvas.clientHeight;
  toFront.copy(camera.position).sub(controls.target);
  const items = [];
  const labelled = [...zones.values()].filter(z => z.status && z.status !== 'spared');
  const showStatus = labelled.length <= MAX_STATUS_LABELS;
  zones.forEach(z => {
    const hot = z.id === hoverId || z.linked || z.flashUntil > performance.now();
    const on = hot || (showStatus && z.status && z.status !== 'spared');
    if (!on) { z.label.style.visibility = 'hidden'; return; }
    // 每块肌肉只标一次：朝前的标在前面观（左半），朝后的标在后面观（右半）
    const back = tmp.copy(z.c).sub(controls.target).dot(toFront) < 0;
    tmp.copy(z.c).project(back ? cameraBack : camera);
    const x = ((tmp.x + 1) / 2) * w + (back ? w : 0), y = ((1 - tmp.y) / 2) * h;
    const x0 = back ? w : 0;
    if (tmp.z > 1 || x < x0 || x > x0 + w || y < 0 || y > h) { z.label.style.visibility = 'hidden'; return; }
    items.push({ z, x, y, pri: hot ? 2 : 1 });
  });
  items.sort((a, b) => b.pri - a.pri);
  const placed = [];
  for (const it of items) {
    const el = it.z.label;
    const bw = el.offsetWidth || 60, bh = el.offsetHeight || 18;
    const r = { x0: it.x - bw / 2, x1: it.x + bw / 2, y0: it.y - bh / 2, y1: it.y + bh / 2 };
    const clash = placed.some(p => r.x0 < p.x1 && r.x1 > p.x0 && r.y0 < p.y1 && r.y1 > p.y0);
    if (clash && it.pri < 2) { el.style.visibility = 'hidden'; continue; }
    placed.push(r);
    el.style.transform = `translate(${it.x}px, ${it.y}px) translate(-50%, -50%)`;
    el.style.visibility = 'visible';
  }
}

// ---------- 渲染 ----------
function invalidate() {
  if (!ready || !visible || raf) return;
  raf = requestAnimationFrame(frame);
}

function frame(now) {
  raf = 0;
  const damping = controls.update();
  syncBack();
  const w = canvas.clientWidth, h = canvas.clientHeight, half = w / 2;
  renderer.setScissorTest(true);
  [[camera, frontLights, 0], [cameraBack, backLights, half]].forEach(([cam, lights, x]) => {
    frontLights.forEach(l => { l.visible = lights === frontLights; });
    backLights.forEach(l => { l.visible = lights === backLights; });
    renderer.setViewport(x, 0, half, h);
    renderer.setScissor(x, 0, half, h);
    renderer.render(scene, cam);
  });
  renderer.setScissorTest(false);
  updateLabels();
  const flashing = [...zones.values()].some(z => z.flashUntil > now);
  if (damping || flashing) invalidate();
}

function resize() {
  if (!ready) return;
  const r = root.getBoundingClientRect();
  if (!r.width || !r.height) return;
  renderer.setSize(r.width, r.height, false);
  [camera, cameraBack].forEach(c => { c.aspect = r.width / 2 / r.height; c.updateProjectionMatrix(); });
  invalidate();
}

export function setVisible(on) {
  visible = on;
  if (root) root.classList.toggle('is-hidden', !on);
  if (on) { resize(); invalidate(); }
}

// 建好返回 true；WebGL 不可用或网格加载失败返回 false，调用方继续用 SVG 示意图
export async function init(container, handlers = {}) {
  root = container;
  if (!META.limbMeshes) return false;
  onClick = handlers.onZoneClick || onClick;
  onHover = handlers.onHover || onHover;
  root.innerHTML = `
    <canvas class="l3-canvas" aria-label="${LIMB.title}肌肉三维模型，左半前面观、右半后面观：拖动旋转，滚轮缩放，双击复位，点击肌肉溯源"></canvas>
    <div class="l3-labels" aria-hidden="true"></div>
    <span class="l3-title" style="left:25%">前面观</span><span class="l3-title" style="left:75%">后面观</span>`;
  canvas = root.querySelector('canvas');
  labelBox = root.querySelector('.l3-labels');
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (err) {
    return false;
  }
  try {
    readColors();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(FOV, 1, 1, 2000);
    cameraBack = camera.clone();
    scene.add(new THREE.HemisphereLight('#ffffff', '#475569', 0.75));
    // 灯跟着各自的镜头，前后面观的明暗一致；画哪一半就只开哪一组
    [[camera, frontLights], [cameraBack, backLights]].forEach(([cam, list]) => {
      const key = new THREE.DirectionalLight('#ffffff', 1.9);
      key.position.set(-40, 60, 80);
      const fill = new THREE.DirectionalLight('#ffffff', 0.45);
      fill.position.set(50, 10, -70);
      cam.add(key, fill);
      list.push(key, fill);
      scene.add(cam);
    });
    buildScene(await loadParts());
  } catch (err) {
    console.warn(`${LIMB.title}网格加载失败，改用示意图`, err);
    renderer.dispose();
    return false;
  }
  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.14;
  controls.minDistance = 15;
  controls.maxDistance = fitDist * 1.6;
  controls.enablePan = false; // 平移在后面观里方向是反的，两半并排时容易糊涂
  controls.addEventListener('change', invalidate);
  canvas.addEventListener('dblclick', resetView);
  bindPointer();
  new ResizeObserver(resize).observe(root);

  ready = true;
  resize();
  resetView();
  restyle();
  return true;
}
