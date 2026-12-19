// 极简 CDP 客户端：启动无头 Chrome，连到第一个页面
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export async function launch({ width = 1280, height = 720, scale = 1.5, port = 9333 } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'rec-'));
  const proc = spawn(CHROME, [
    '--headless=new', '--use-angle=metal', '--hide-scrollbars', `--remote-debugging-port=${port}`,
    `--window-size=${width},${height}`, `--force-device-scale-factor=${scale}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--mute-audio', 'about:blank',
  ], { stdio: 'ignore' });
  let targets;
  for (let i = 0; i < 50; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.length) break; } catch {}
    await new Promise(r => setTimeout(r, 200));
  }
  const page = targets.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r, { once: true }));
  let id = 0; const pending = new Map(); const listeners = new Map();
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id); pending.delete(m.id);
      m.error ? rej(new Error(m.error.message + ' ' + (m.error.data || ''))) : res(m.result);
    } else if (m.method) (listeners.get(m.method) || []).slice().forEach(f => f(m.params));
  });
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params }));
  });
  const on = (method, f) => { if (!listeners.has(method)) listeners.set(method, []); listeners.get(method).push(f); };
  const once = method => new Promise(r => { const f = p => { listeners.set(method, listeners.get(method).filter(x => x !== f)); r(p); }; on(method, f); });
  const close = () => { try { ws.close(); } catch {} proc.kill(); setTimeout(() => rmSync(profile, { recursive: true, force: true }), 500); };
  return { send, on, once, close };
}
