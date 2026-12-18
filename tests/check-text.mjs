// 校验界面文字只用简体中文：拦下日文假名，以及 GB2312 之外的汉字（日文新字体、繁体字）。
// 起因：总览副标题曾误写成日文「腕神経叢」。确实要用的生僻字加进 ALLOW。
// 用法：node tests/check-text.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { PAGES } from '../js/pages.js';

// 腘：《通用规范汉字表》规范字，解剖术语「腘窝」「腘绳肌」，GB2312 没有收录
const ALLOW = new Set(['腘']);
const root = new URL('../', import.meta.url);
const files = ['index.html', ...PAGES.filter(p => p.kind === 'page').map(p => p.id + '.html'), ...readdirSync(new URL('js/', root), { recursive: true }).filter(f => f.endsWith('.js')).map(f => 'js/' + f)];

// GB2312 的全部汉字：一级、二级字库，区码 0xB0–0xF7
const gbk = new TextDecoder('gbk');
const simplified = new Set();
for (let a = 0xB0; a <= 0xF7; a++)
  for (let b = 0xA1; b <= 0xFE; b++) simplified.add(gbk.decode(new Uint8Array([a, b])));

const isHan = c => c >= 0x4E00 && c <= 0x9FFF;
const isKana = c => c >= 0x3040 && c <= 0x30FF && c !== 0x30FB; // 「・」常用作间隔号，放行

const bad = [];
for (const f of files) {
  readFileSync(new URL(f, root), 'utf8').split('\n').forEach((line, i) => {
    for (const ch of line) {
      const c = ch.codePointAt(0);
      if (ALLOW.has(ch)) continue;
      if (isKana(c) || (isHan(c) && !simplified.has(ch))) bad.push(`${f}:${i + 1} 「${ch}」 ${line.trim().slice(0, 60)}`);
    }
  });
}

if (bad.length) {
  console.error(`✗ 发现 ${bad.length} 处非简体中文字符：\n` + bad.join('\n'));
  process.exit(1);
}
console.log(`✓ 界面文字检查通过（${files.length} 个文件，无假名、无非简体字）`);
