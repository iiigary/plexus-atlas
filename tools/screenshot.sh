#!/usr/bin/env bash
# 用无头 Chrome 给 docs/screenshots/ 拍图。每次用一个全新的临时浏览器配置，不受缓存和上次状态影响。
# 需要本地预览服务器在跑（npm start，默认 8765 端口）。
# 用法：tools/screenshot.sh <页面和 # 后的状态> <输出文件> [宽x高]
# 例：  tools/screenshot.sh 'suboccipital.html#t=clinic&i=frt&tl=1&pos=1&theme=light' docs/screenshots/suboccipital.png
# 默认 1280x800、1.5625 倍像素（输出 2000 像素宽，与现有截图一致）。
# 已知：无头模式下枕下肌群页「结构」主题的 3D 模型是空白的（改动前的版本也一样，2026-12-19 对比过），预览窗格里正常。
#       拿它核对信息框可以，核对模型用预览窗格；docs/screenshots/ 的截图状态都能正常出模型。
set -euo pipefail
[ $# -ge 2 ] || { sed -n '2,6p' "$0"; exit 1; }
page=$1 out=$2 size=${3:-1280x800}
port=${PORT:-8765}
chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
curl -sf -o /dev/null "http://localhost:$port/" || { echo "预览服务器没在 $port 端口运行：先 npm start" >&2; exit 1; }
profile=$(mktemp -d)
trap 'rm -rf "$profile"' EXIT
"$chrome" --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars \
  --window-size="${size/x/,}" --force-device-scale-factor=1.5625 --virtual-time-budget=8000 \
  --user-data-dir="$profile" --screenshot="$out" "http://localhost:$port/$page" 2>/dev/null
echo "已保存 $out"
