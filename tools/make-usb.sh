#!/bin/bash
# 生成可直接复制到 U 盘的离线文件夹「康复解剖图谱-U盘版」（只含运行所需文件，约 8 MB）。
# 页面清单从 js/pages.js 读，加新页面不用改这里。
# 用法：bash tools/make-usb.sh
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="康复解剖图谱-U盘版"
# 独立页面的 html 文件名、全部页面名（顿号分隔）
read -r HTML NAMES < <(node --input-type=module -e "
import { PAGES } from './js/pages.js';
console.log(PAGES.filter(p => p.kind === 'page').map(p => p.id + '.html').join(','), PAGES.map(p => p.name).join('、'));")
IFS=, read -r -a PAGE_HTML <<< "$HTML"

rm -rf "$OUT"
mkdir "$OUT"
cp -R index.html "${PAGE_HTML[@]}" css js vendor assets CREDITS.md LICENSE LICENSE-CONTENT.md serve.ps1 serve.py start.command "$OUT/"
# .bat 必须是 CRLF 换行，否则 Windows 的 cmd 可能解析出错
perl -pe 's/\r?\n/\r\n/' start.bat > "$OUT/start.bat"
cat > "$OUT/使用说明.txt" <<EOF
Gary_Rehab 康复解剖图谱 · 离线版（$NAMES）

Windows：双击 start.bat，浏览器会自动打开。上课期间不要关掉弹出的黑色窗口。
Mac：双击 start.command（需要已安装 Python 3）。

不要直接双击文件夹里的 .html 文件，那样页面打不开。
各页面从页面左上角的切换按钮进入。
在线版：https://iiigary.github.io/plexus-atlas/

可以自由用于非商业教学，商业用途需先取得授权。许可证与素材署名见 LICENSE-CONTENT.md、LICENSE 和 CREDITS.md。
EOF
perl -pi -e 's/\r?\n/\r\n/' "$OUT/使用说明.txt"
find "$OUT" -name .DS_Store -delete
du -sh "$OUT"
