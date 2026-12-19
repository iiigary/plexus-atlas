// 逐帧录制枕下肌群页演示：页面时钟每步推进 1/30 秒（clock.js），每步截一帧。
// 用法：node record.mjs <工作目录> [--test 只录到第几段]；一般由 make.sh 调用，需要预览服务器在 8765 端口
// 读：工作目录/voice/<段>.aiff（按配音时长定每段长度）；写：工作目录/frames/f00000.jpg…、frames/timeline.json（每段起始秒）
import { launch } from './cdp.mjs';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const WORK = process.argv[2], OUT = `${WORK}/frames`; mkdirSync(OUT, { recursive: true });
const ONLY = process.argv.includes('--test') ? Number(process.argv[process.argv.indexOf('--test') + 1]) : Infinity;
const PORT = process.env.PORT || 8765;
const FPS = 30, W = 1280, H = 680;
const script = JSON.parse(readFileSync(new URL('./suboccipital.json', import.meta.url)));
const voiceDur = Object.fromEntries(script.map(s => [s.id, Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `${WORK}/voice/${s.id}.aiff`]).toString())]));

const c = await launch({ width: W, height: H, scale: 1.5 });
await c.send('Page.enable'); await c.send('Runtime.enable');
await c.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1.5, mobile: false });
// 接管页面时钟（见 clock.js）：每帧推进 1/30 秒，画面节奏与渲染快慢无关
await c.send('Page.addScriptToEvaluateOnNewDocument', { source: readFileSync(new URL('./clock.js', import.meta.url), 'utf8') });
await c.send('Page.navigate', { url: `http://localhost:${PORT}/suboccipital.html` });
await c.once('Page.loadEventFired');
await new Promise(r => setTimeout(r, 3000)); // 网格加载

const ev = async expr => (await c.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result.value;
// 画一个鼠标指针（页面里没有真实指针可截）
await ev(`(() => {
  const d = document.createElement('div'); d.id = '__cur';
  d.innerHTML = '<svg width="26" height="30" viewBox="0 0 26 30"><path d="M3 2 L3 24 L8.5 18.5 L12.5 27.5 L16 26 L12 17 L20 17 Z" fill="#111" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg><i></i>';
  d.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(-100px,-100px);';
  const ring = d.querySelector('i');
  ring.style.cssText = 'position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;background:rgba(37,99,235,.35);opacity:0;transform:scale(.4)';
  d.querySelector('svg').style.cssText = 'position:absolute;left:-3px;top:-2px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))';
  document.body.appendChild(d);
})()`);

await ev('__v.start()');
let frame = 0;
const cur = { x: W * 0.55, y: H * 0.62, ring: 0 };
async function shot() {
  await ev(`(() => { __v.step(${1000 / FPS}); const d = document.getElementById('__cur'); d.style.transform = 'translate(${cur.x}px,${cur.y}px)';
    const r = d.querySelector('i'); r.style.opacity = ${cur.ring.toFixed(3)}; r.style.transform = 'scale(${(0.4 + (1 - cur.ring) * 0.9).toFixed(3)})'; })()`);
  await ev(`new Promise(r => __v.rRAF(() => __v.rRAF(() => { __v.flush(); r(); })))`);
  const { data } = await c.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
  writeFileSync(`${OUT}/f${String(frame).padStart(5, '0')}.jpg`, Buffer.from(data, 'base64'));
  frame++;
  if (cur.ring > 0) cur.ring = Math.max(0, cur.ring - 0.12);
}
const now = () => frame / FPS;
const wait = async s => { const end = frame + Math.round(s * FPS); while (frame < end) await shot(); };
const until = async t => { while (now() < t) await shot(); };
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const mouse = (type, x, y, extra = {}) => c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', ...extra });
async function moveTo(x, y, s = 0.7, held = false) {
  const x0 = cur.x, y0 = cur.y, nF = Math.max(1, Math.round(s * FPS));
  for (let i = 1; i <= nF; i++) {
    const k = ease(i / nF); cur.x = x0 + (x - x0) * k; cur.y = y0 + (y - y0) * k;
    await mouse('mouseMoved', cur.x, cur.y, held ? { buttons: 1 } : { button: 'none' });
    await shot();
  }
}
async function box(sel) {
  const r = await ev(`(() => { const e = ${sel}; if (!e) return null; e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2, b.width, b.height]; })()`);
  if (!r) throw new Error('找不到 ' + sel);
  return r;
}
async function click(sel, s = 0.7) {
  const [x, y] = await box(sel);
  await moveTo(x, y, s);
  await wait(0.12);
  await mouse('mousePressed', x, y, { clickCount: 1, buttons: 1 });
  await mouse('mouseReleased', x, y, { clickCount: 1 });
  cur.ring = 1;
  await wait(0.1);
}
async function drag(x0, y0, x1, y1, s) {
  await moveTo(x0, y0, 0.6);
  await mouse('mousePressed', x0, y0, { clickCount: 1, buttons: 1 });
  await moveTo(x1, y1, s, true);
  await mouse('mouseReleased', x1, y1, { clickCount: 1 });
}
const byText = (scope, t) => `[...document.querySelectorAll('${scope}')].find(e => e.textContent.trim().includes(${JSON.stringify(t)}))`;
const tab = id => `document.querySelector('#topicTabs [data-topic=${id}]')`;
const ix = id => `document.querySelector('#index [data-id=${id}]')`;
async function key(k, code, keyCode) {
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: keyCode });
  await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: keyCode });
  await shot();
}

// ---------- 分镜 ----------
const marks = {};
const SCENES = {
  async intro() {
    await wait(1.0);
    await drag(560, 420, 630, 410, 1.6);   // 转一下模型
    await wait(0.4);
    await drag(630, 410, 540, 425, 1.6);
    await wait(0.6);
  },
  async muscles() {
    for (const id of ['rcpmin', 'rcpmaj', 'ocs', 'oci']) { await click(ix(id)); await wait(2.6); }
  },
  async nod() {
    await click(tab('motion'));   // 进入时自动选中「点头」并播放一次
    await wait(5.5);
    await click(`document.getElementById('btnPlay')`);
    await wait(3.5);
  },
  async rot() {
    await click(ix('rot'));
    await wait(4.6);
    const [x, y, w] = await box(`document.getElementById('tlRange')`);
    await drag(x + w / 2 - 4, y, x - w * 0.22, y, 1.8);   // 从末尾往回拖到「右转」附近
    await wait(0.6);
    // 换到右侧面再离开：从「上面」视角（颅骨隐藏）直接切到三角页，镜头会在颅骨里面停约 4 帧
    await click(`document.querySelector('#camTabs [data-cam=right]')`);
    await wait(0.8);
  },
  async tri() {
    await click(tab('triangle'));   // 自动走前两条（三条边 → 底与顶）
    await wait(4.0);
    await click(ix('artery'));
    await wait(1.6);
    await click(ix('subocc'));
    await wait(1.4);
  },
  async gon() {
    await click(ix('gon'));
    await wait(3.6);
    await click(ix('cp1'));
    await wait(1.8);
    await click(ix('cp2'));
    await wait(1.6);
  },
  async fhp() {
    await click(tab('clinic'));
    await wait(0.8);
    await click(ix('fhp'));
    await wait(5.0);
  },
  async frt() {
    await click(ix('frt'));
    await wait(7.0);
    await click(byText('#frtMode button', '阳性'));
    await wait(7.0);
  },
  async class() {
    await click(`document.getElementById('btnTheme')`);
    await wait(1.0);
    await click(`document.getElementById('btnPresent')`);
    await wait(1.0);
    await moveTo(W * 0.45, H * 0.55, 0.6);
    await key('ArrowUp', 'ArrowUp', 38);   // 翻页笔「上一条」：回到头前伸
    await wait(3.2);
  },
  async end() {
    await key('p', 'KeyP', 80);
    await wait(0.4);
    await click(`document.getElementById('btnReset')`);
    await wait(1.2);
    await drag(540, 430, 620, 420, 3.0);
    await moveTo(W * 0.88, H * 0.85, 0.8);
    await wait(2.5);
  },
};

let n = 0;
for (const s of script) {
  if (n++ >= ONLY) break;
  const t0 = now(); marks[s.id] = t0;
  console.log(s.id, t0.toFixed(2));
  await SCENES[s.id]();
  await until(t0 + voiceDur[s.id] + 1.0);   // 配音从段首 +0.3 秒开始，说完再留 0.7 秒
}
writeFileSync(`${OUT}/timeline.json`, JSON.stringify({ fps: FPS, frames: frame, marks }, null, 1));
console.log('frames', frame, 'seconds', now().toFixed(1));
c.close(); process.exit(0);
