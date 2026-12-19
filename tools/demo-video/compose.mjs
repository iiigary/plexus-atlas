// 合成：帧序列 + 底部字幕条 + 配音（按段首对齐）+ 轻音乐。输出两个版本：配音+音乐、只有音乐。
// 用法：node compose.mjs <工作目录> <输出目录>；工作目录里要有 frames/、voice/、cap/、music.wav（make.sh 生成）
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const [WORK, OUTDIR] = process.argv.slice(2), FR = `${WORK}/frames`;
const w = p => `${WORK}/${p}`;
const script = JSON.parse(readFileSync(new URL('./suboccipital.json', import.meta.url)));
const { fps, frames, marks } = JSON.parse(readFileSync(`${FR}/timeline.json`));
const total = frames / fps;
const ids = script.map(s => s.id);
const starts = ids.map(id => marks[id]);
const ends = ids.map((id, i) => (i + 1 < ids.length ? starts[i + 1] : total));

// 视频：画面 1920×1020，下方 60 像素字幕条；字幕各段淡入淡出
const vIn = ['-framerate', String(fps), '-i', `${FR}/f%05d.jpg`];
const capIn = ids.flatMap(id => ['-loop', '1', '-framerate', String(fps), '-t', String(total), '-i', w(`cap/${id}.png`)]);
let vf = `[0:v]pad=1920:1080:0:0:color=0x0f172a[b0];`;
ids.forEach((id, i) => {
  const a = starts[i] + 0.15, b = ends[i] - 0.05;
  vf += `[${i + 1}:v]format=rgba,fade=t=in:st=${a.toFixed(2)}:d=0.35:alpha=1,fade=t=out:st=${(b - 0.35).toFixed(2)}:d=0.35:alpha=1[c${i}];`;
  vf += `[b${i}][c${i}]overlay=0:1020:enable='between(t,${a.toFixed(2)},${b.toFixed(2)})'[b${i + 1}];`;
});
vf += `[b${ids.length}]format=yuv420p[v]`;
const silent = w('video.mp4');
execFileSync('ffmpeg', ['-v', 'error', '-y', ...vIn, ...capIn, '-filter_complex', vf, '-map', '[v]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-r', String(fps), '-movflags', '+faststart', silent], { stdio: 'inherit' });

// 音频：配音各段从段首 +0.3 秒开始；音乐在有配音时压低（侧链压缩）
const voIn = ids.flatMap(id => ['-i', w(`voice/${id}.aiff`)]);
let af = ids.map((id, i) => `[${i + 2}:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${Math.round((starts[i] + 0.3) * 1000)}|${Math.round((starts[i] + 0.3) * 1000)}[v${i}]`).join(';');
af += `;${ids.map((_, i) => `[v${i}]`).join('')}amix=inputs=${ids.length}:normalize=0,apad,atrim=0:${total.toFixed(2)},loudnorm=I=-16:TP=-1.5[vo]`;
const fadeOut = `afade=t=out:st=${(total - 3).toFixed(2)}:d=3`;
// 配音版：音乐整体 -12 dB，说话时再被压低
const withVoice = `${af};[vo]asplit=2[vo1][vo2];[1:a]atrim=0:${total.toFixed(2)},volume=-12dB[m];[m][vo1]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=500[md];[md][vo2]amix=inputs=2:normalize=0,${fadeOut}[a]`;
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', silent, '-i', w('music.wav'), ...voIn, '-filter_complex', withVoice, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', `${OUTDIR}/枕下肌群-演示-配音.mp4`], { stdio: 'inherit' });
// 纯音乐版
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', silent, '-i', w('music.wav'), '-filter_complex', `[1:a]atrim=0:${total.toFixed(2)},loudnorm=I=-18,${fadeOut}[a]`, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', `${OUTDIR}/枕下肌群-演示-音乐.mp4`], { stdio: 'inherit' });
console.log('done', total.toFixed(1), 's');
