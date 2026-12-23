<div align="center">

# Gary_Rehab 康复解剖图谱

**康复与物理治疗教学用的交互式解剖图谱：课堂投影讲解，课后离线自学。**

[**打开在线版 →**](https://iiigary.github.io/plexus-atlas/) &nbsp;·&nbsp; [离线使用](#本地运行) &nbsp;·&nbsp; [内容来源](#内容是怎么做出来的) &nbsp;·&nbsp; [报告错误](https://github.com/iiigary/plexus-atlas/issues/new)

![code](https://img.shields.io/badge/code-AGPL--3.0-1E2640) ![content](https://img.shields.io/badge/content-CC%20BY--NC--SA%204.0-1E2640) ![data](https://img.shields.io/badge/3D%20data-CC%20BY%20%2F%20CC%20BY--SA%204.0-C4573A) ![offline](https://img.shields.io/badge/离线可用-无需安装-7F9B77) ![lang](https://img.shields.io/badge/界面-简体中文-6F93AE)

</div>

![2D 通路图：选中桡神经，沿纤维路径回溯到 C5–T1，右侧同步高亮所支配的肌肉](docs/screenshots/pathway.png)

## 一眼看懂

| 数量 | 内容 |
| ---: | --- |
| **3** | 个页面：臂丛、腰骶丛、枕下肌群 |
| **64** | 个通路结构：神经根、干、股、束和各级分支，点任意一个都能上下溯源 |
| **16** | 组损伤预设（根性、丛性和各周围神经），共 **37** 个损伤平面，可在高位、低位之间对比 |
| **48** | 块（组）上下肢肌肉，可在真实 3D 网格上点选溯源，另有四对枕下肌 |
| **48 + 23** | 道题库题和病例题，另有自动生成的选择题和错题本 |
| **130** | 条解剖、临床事实逐条核对过文献，出处见 [docs/sources.md](docs/sources.md) |

## 页面

| 类别 | 页面 | 内容 |
| --- | --- | --- |
| 神经丛 | **臂丛** | C5–T1 到上肢：通路图、肌肉 / 皮区 / 皮节、损伤模拟、3D 解剖、自测 |
| 神经丛 | **腰骶丛** | L1–S4 到下肢：同上，重点对比足下垂、伸膝无力等症状的不同损伤平面 |
| 肌群与关节 | **枕下肌群** | 四对枕下肌的 3D 结构、点头与转头、枕下三角与神经、三个临床主题 |

## 功能

- **双向溯源**：点神经根、神经、肌肉或皮区，沿真实纤维路径高亮上下游。
- **损伤模拟**：按损伤平面列出瘫痪、部分受累和保留的肌肉与体征；也可自由切断任意结构。
- **3D 解剖**：真实神经走行叠在骨骼、肌肉网格上，看位置与毗邻。
- **自测**：定位题、反向题、病例题和错题本。
- **课堂用**：投影模式、深色主题、打印版式；页面状态记在网址里，可直接分享链接。

| 损伤模拟：上臂丛 C5–C6 根性撕脱 | 3D 解剖：正中神经 |
| :---: | :---: |
| ![损伤模拟](docs/screenshots/lesion.png) | ![3D 解剖](docs/screenshots/anatomy-3d.png) |
| **腰骶丛：腓骨颈处腓总神经损伤** | **枕下肌群：屈曲旋转试验阳性示例** |
| ![腰骶丛损伤](docs/screenshots/lumbosacral-lesion.png) | ![枕下肌群](docs/screenshots/suboccipital.png) |

## 内容是怎么做出来的

1. **3D 数据**：神经走行来自 Z-Anatomy，骨骼和肌肉网格来自 BodyParts3D。两个数据集里没有的少数段（如外侧束、内侧束、枕下神经）为补画，按骨骼网格上的骨性标志定位。
2. **解剖与临床文字**：节段、支配、病因、查体和题目逐条对照文献核对，结论和出处记在 [docs/sources.md](docs/sources.md)。
3. **损伤推导**：瘫痪和感觉缺失的范围由纤维路由模型推算，不是逐条手写，`npm test` 会校验模型、损伤和题库彼此一致。

> **说明**：仅供解剖学习，不用于临床诊断。节段按常用教材取值，教材间可相差约一个节段。补画部分是示意，不代表个体走行。

## 本地运行

无需安装依赖，可离线使用：

- **Windows**：双击 `start.bat`，使用期间不要关掉弹出的窗口。
- **macOS**：双击 `start.command`，或运行 `python3 serve.py` 后访问 <http://localhost:8765>。

页面使用 ES 模块，不能直接双击 `index.html` 打开。没有网络的课室可以用 `bash tools/make-usb.sh` 生成「康复解剖图谱-U盘版」（约 8 MB），整个复制到 U 盘即可。

改代码前请看 [开发说明](docs/development.md)。

## 纠错与建议

- **内容错误**：在 [Issue](https://github.com/iiigary/plexus-atlas/issues/new) 里写明页面、条目和问题，有出处请一并附上。
- **新功能或新页面**：先开 Issue 说明用在哪个教学场景（讲解、对比损伤平面、自测）。

## 许可与署名

说明文字、题目和文档采用 CC BY-NC-SA 4.0：非商业教学和自学可以自由使用，商业用途请先联系取得授权。代码采用 [AGPL-3.0](LICENSE)。具体划分见 [LICENSE-CONTENT.md](LICENSE-CONTENT.md)。第三方数据按各自许可使用：

- 神经与动脉走行、背阔肌：[Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy)（CC BY-SA 4.0）
- 骨骼、肌肉网格：[BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html)（© The Database Center for Life Science，CC BY 4.0）
- 部分病例：[rjg/brachialplexus](https://github.com/rjg/brachialplexus)（MIT）

完整条目见 [CREDITS.md](CREDITS.md)。
