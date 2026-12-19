// 注入页面：接管时钟。V.start() 之后 performance.now / Date.now / rAF / setTimeout 都按 V.step(dt) 走，
// CSS 过渡和 Web Animations 每步按虚拟时间设 currentTime。Chrome 本身照常实时运行，输入和截图不受影响。
(() => {
  const rp = performance.now.bind(performance), rRAF = window.requestAnimationFrame.bind(window), rCAF = window.cancelAnimationFrame.bind(window);
  const rST = window.setTimeout.bind(window), rCT = window.clearTimeout.bind(window);
  const V = window.__v = { manual: false, t: 0, id: 1e7, raf: new Map(), timers: new Map(), anims: new WeakMap() };
  const d0 = Date.now() - rp();
  performance.now = () => (V.manual ? V.t : rp());
  Date.now = () => Math.round(d0 + performance.now());
  window.requestAnimationFrame = cb => { if (!V.manual) return rRAF(() => cb(performance.now())); const id = ++V.id; V.raf.set(id, cb); return id; };
  window.cancelAnimationFrame = id => { V.raf.delete(id); rCAF(id); };
  window.setTimeout = (cb, ms = 0, ...a) => { if (!V.manual || typeof cb !== 'function') return rST(cb, ms, ...a); const id = ++V.id; V.timers.set(id, { cb, at: V.t + Math.max(0, ms), a }); return id; };
  window.clearTimeout = id => { V.timers.delete(id); rCT(id); };
  V.rRAF = rRAF;
  // 不推进时间，只跑排队的 rAF：画布尺寸变化（ResizeObserver）清空画布后，重画排在下一帧，截图前先补上
  V.flush = () => { const cbs = [...V.raf.values()]; V.raf.clear(); for (const cb of cbs) { try { cb(V.t); } catch (e) { console.error(e); } } };
  V.start = () => { V.t = rp(); V.manual = true; };
  V.step = dt => {
    const end = V.t + dt;
    for (;;) {
      let next = null;
      for (const [id, x] of V.timers) if (x.at <= end && (!next || x.at < next[1].at)) next = [id, x];
      if (!next) break;
      V.timers.delete(next[0]); V.t = Math.max(V.t, next[1].at);
      try { next[1].cb(...next[1].a); } catch (e) { console.error(e); }
    }
    V.t = end;
    const cbs = [...V.raf.values()]; V.raf.clear();
    for (const cb of cbs) { try { cb(V.t); } catch (e) { console.error(e); } }
    V.sync();
  };
  V.sync = () => {
    for (const a of document.getAnimations()) {
      let s = V.anims.get(a);
      if (s == null) { s = V.t - (a.currentTime || 0); V.anims.set(a, s); }
      const timing = a.effect && a.effect.getComputedTiming();
      const el = V.t - s;
      if (timing && Number.isFinite(timing.endTime) && el >= timing.endTime) { try { a.finish(); } catch (e) {} continue; }
      if (a.playState !== 'paused') a.pause();
      a.currentTime = el;
    }
  };
})();
// WebGL 保留绘图缓冲：否则切换主题时偶尔截到被清空的画布（2026-12-19 录制时出现过 4 处）
(() => {
  const g = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, opts) {
    if (/webgl/.test(type)) opts = { ...(opts || {}), preserveDrawingBuffer: true };
    return g.call(this, type, opts);
  };
})();
