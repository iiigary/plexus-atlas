#!/usr/bin/env bash
# 制作枕下肌群页的演示视频（约 110 秒，1920×1080）：页面实录 + 底部字幕条 + 配音 + 轻音乐。
# 输出 docs/video/枕下肌群-演示-配音.mp4 和 …-音乐.mp4（docs/video/ 不进仓库）。
# 需要：macOS（say 的中文语音 Tingting）、Google Chrome、ffmpeg、Node；预览服务器在跑（npm start，默认 8765 端口）。
# 用法：tools/demo-video/make.sh [--test N]   --test 只录前 N 段，用来试新分镜
# 改内容：旁白和字幕在 suboccipital.json，镜头和点击在 record.mjs 的 SCENES；旁白只用页面数据里已核对过的事实。
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)
work="$root/docs/video/.work"
port=${PORT:-8765}
chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
curl -sf -o /dev/null "http://localhost:$port/" || { echo "预览服务器没在 $port 端口运行：先 npm start" >&2; exit 1; }
rm -rf "$work"; mkdir -p "$work/voice" "$work/cap"

echo "配音…"
node -e '
const s = require(process.argv[1]); const { execFileSync } = require("child_process");
for (const x of s) execFileSync("say", ["-v", "Tingting", "-r", "200", "-o", `${process.argv[2]}/voice/${x.id}.aiff`, x.say]);
' "$here/suboccipital.json" "$work"

echo "字幕…"
node -e '
const s = require(process.argv[1]); const fs = require("fs");
const esc = t => t.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
for (const x of s) fs.writeFileSync(`${process.argv[2]}/cap/${x.id}.html`, `<!doctype html><meta charset=utf-8><style>
html,body{margin:0;width:1920px;height:60px;background:#0f172a;overflow:hidden}
div{height:60px;display:flex;align-items:center;justify-content:center;gap:22px;font:400 29px "PingFang SC",sans-serif;color:#e5e7eb;letter-spacing:.5px}
b{font-weight:600;color:#7cb4ff}</style><div><b>${esc(x.cap[0])}</b><span>${esc(x.cap[1])}</span></div>`);
' "$here/suboccipital.json" "$work"
for f in "$work"/cap/*.html; do
  profile=$(mktemp -d)
  "$chrome" --headless=new --hide-scrollbars --window-size=1920,60 --force-device-scale-factor=1 \
    --user-data-dir="$profile" --screenshot="${f%.html}.png" "file://$f" 2>/dev/null
  rm -rf "$profile"
done

echo "音乐…"
python3 -I "$here/music.py" "$work/music-raw.wav" 115
ffmpeg -v error -y -i "$work/music-raw.wav" \
  -af "lowpass=f=5000,aecho=0.8:0.7:60|113|171:0.35|0.25|0.18,aformat=channel_layouts=stereo,extrastereo=m=1.5,loudnorm=I=-20" \
  -ar 44100 "$work/music.wav"

echo "录制（约 4 分钟）…"
PORT=$port node "$here/record.mjs" "$work" "$@"

echo "合成…"
node "$here/compose.mjs" "$work" "$root/docs/video"
echo "已保存 docs/video/枕下肌群-演示-配音.mp4、枕下肌群-演示-音乐.mp4（中间文件在 docs/video/.work）"
