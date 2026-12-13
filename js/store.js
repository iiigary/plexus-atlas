// 本机保存：做题记录与界面偏好。localStorage 不可用（隐私模式、预览环境）时静默退化为只在内存里。
// 界面偏好（主题、面板宽度等）各图谱共用，存在 PREFS_KEY；做题记录按图谱分开，存在 META.storeKey。
// 臂丛的两者是同一个键（沿用最初的键名），所以已有的记录和偏好都不丢。
import { META } from './atlas.js';

const PREFS_KEY = 'bp-atlas:v1';

function read(key) {
  try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (err) { return {}; }
}

const data = { results: read(META.storeKey).results || {}, prefs: read(PREFS_KEY).prefs || {} };

function write(key, patch) {
  try { localStorage.setItem(key, JSON.stringify({ ...read(key), ...patch })); } catch (err) { /* 存不了就算了 */ }
}

function save() {
  write(META.storeKey, { results: data.results });
  write(PREFS_KEY, { prefs: data.prefs });
}

export const store = {
  // 记录一道题的作答结果；key 由题目决定，同一题多次作答累加
  record(key, ok) {
    const r = data.results[key] || { right: 0, wrong: 0, last: null };
    if (ok) r.right++; else r.wrong++;
    r.last = ok;
    data.results[key] = r;
    save();
  },
  // 最近一次答错的题
  wrongKeys() {
    return Object.entries(data.results).filter(([, r]) => r.last === false).map(([k]) => k);
  },
  stats() {
    let right = 0, wrong = 0;
    Object.values(data.results).forEach(r => { right += r.right; wrong += r.wrong; });
    return { right, wrong, total: right + wrong, wrongNow: this.wrongKeys().length };
  },
  clearResults() {
    data.results = {};
    save();
  },
  pref(name, fallback) {
    return name in data.prefs ? data.prefs[name] : fallback;
  },
  setPref(name, value) {
    if (data.prefs[name] === value) return;
    data.prefs[name] = value;
    save();
  },
};
