# 由 Z-Anatomy 生成 3D 解剖视图的数据

输出是 `assets/plexus/`（臂丛）和 `assets/lumbosacral-plexus/`（腰骶丛），按 CC BY-SA 4.0 发布，见各目录的 `LICENSE.md`。已生成的文件随仓库提供，只有更新数据时才需要重跑。

## 准备

- Blender 4 及以上。macOS 上用 `brew install --cask blender` 安装。
- Z-Anatomy 的 `Startup.blend`：

```bash
mkdir -p raw/z-anatomy && curl -fL -o raw/z-anatomy/Z-Anatomy.zip https://raw.githubusercontent.com/Z-Anatomy/Models-of-human-anatomy/master/Z-Anatomy.zip
```

核对下载的是同一个文件（现有数据由它生成，2026-11-27 下载）；对不上就先停下，看下面「许可」：

```bash
echo "e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736  raw/z-anatomy/Z-Anatomy.zip" | shasum -a 256 -c
```

```bash
unzip -q raw/z-anatomy/Z-Anatomy.zip -d raw/z-anatomy/src
```

- `assets/limb/`、`assets/lower-limb/` 已生成（BodyParts3D 骨骼，用作配准目标）。

`raw/` 已被 git 忽略。Blender 一律用 `--disable-autoexec` 运行，不执行 `.blend` 里内嵌的脚本，也不安装压缩包里的插件。

## 许可

2026-12-23 查阅 Z-Anatomy 的[许可说明](https://docs.google.com/document/d/1peWW_7IiVgTTAwcI_auv38YSJ6qGWRuTMxzzhkRpXIk/)（仓库的 `License.txt` 已改为指向它）：

- 2027 年之前分享的内容是 CC BY-SA 4.0，2027 年起是 CC BY-NC-SA 4.0（非商用）。上面校验值对应的版本属于前者。
- 换用新版本之前先看它的许可：非商用的数据会让整个站点不能用于商业场合，要先和用户商量。
- 说明里还写着：把模型放进专门读取它的应用，要公开改过的模型和应用代码。本仓库两者都已公开；如果以后要闭源，先处理这一条。
- 内耳（CC BY-NC-SA 4.0）和肾（CC BY-NC 4.0）来自第三方，现在就是非商用，不要导出。

## 步骤

1. 导出神经、动脉中心线和相关网格，写出 `raw/z-anatomy/curves.json` 与 `bones.json`：

```bash
blender -b --disable-autoexec raw/z-anatomy/src/Z-Anatomy/Startup.blend --python tools/zanatomy/curves.py -- raw/z-anatomy
```

腰骶丛写到 `raw/z-anatomy/lumbosacral/`：

```bash
blender -b --disable-autoexec raw/z-anatomy/src/Z-Anatomy/Startup.blend --python tools/zanatomy/curves.py -- raw/z-anatomy/lumbosacral lumbosacral
```

2. 把 Z-Anatomy 骨骼配准到 BodyParts3D 骨骼，写出 `raw/z-anatomy/align.json`，并打印每块骨的残差：

```bash
node tools/zanatomy/align.mjs brachial   # 腰骶丛：lumbosacral
```

3. 按本页的节点拆分走行、补画缺失段落，写出 `assets/plexus/`（腰骶丛：`npm run build:lumbosacral3d`，写出 `assets/lumbosacral-plexus/`）：

```bash
npm run build:plexus
```

4. 校验：

```bash
npm test
```

腰骶丛损伤标记的高度取自 Z-Anatomy 骨骼上的标志点。要重算，先导出标志点，再列出换算后的高度，对照 `js/atlases/lumbosacral/lesion-sites.js` 的注释：

```bash
blender -b --disable-autoexec raw/z-anatomy/src/Z-Anatomy/Startup.blend --python tools/zanatomy/landmarks.py -- raw/z-anatomy/lumbosacral
```

```bash
node tools/zanatomy/build-lumbosacral3d.mjs --landmarks
```

`inspect.py` 不在主流程里。Z-Anatomy 更新、对象改名时，用它列出相关对象的名称和三角形数：

```bash
blender -b --disable-autoexec raw/z-anatomy/src/Z-Anatomy/Startup.blend --python tools/zanatomy/inspect.py -- raw/z-anatomy/inspect.json
```

## 补画与调整

腰骶丛的补画见 `build-lumbosacral3d.mjs` 开头的注释和 `assets/lumbosacral-plexus/LICENSE.md`：周围神经走行可用，丛内各神经的根支与节段对不上，所以「根 → 神经」的连接全部补画。


Z-Anatomy 的臂丛在锁骨下段很粗糙，有以下几类问题：

- 外侧束、内侧束长度为零；
- 腋神经、下干后股、正中神经接错了位置；
- 肌皮神经起点悬空；
- 尺神经在上臂近段落在肱动脉外侧。

`build-plexus3d.mjs` 用腋动脉作参照，按「各束以腋动脉第 2 段命名」重建了这一段，具体见脚本注释。补画和调整过的结构列在 `plexus3d.json` 的 `drawn` 与 `adjusted` 里，界面上鼠标悬停时会说明。
