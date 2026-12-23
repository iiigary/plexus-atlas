# assets/lumbosacral-plexus 的许可证

本目录的文件**不在**项目自身许可证（代码 AGPL-3.0、内容 CC BY-NC-SA 4.0）的范围内，按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 发布。

| 文件 | 内容 |
|---|---|
| `plexus3d.json` | 腰骶丛图谱「3D 解剖」视图的腰骶丛与下肢神经走行、动脉中心线、预设视角、结构标签 |
| `meshes.json`、`meshes.bin` | 椎骨 T12–L3 网格（L4、L5、骶骨在 `assets/lower-limb`） |

## 署名

- **Z-Anatomy – The libre 3D atlas of anatomy**，CC BY-SA 4.0，<https://github.com/Z-Anatomy/Models-of-human-anatomy>
- **BodyParts3D – The Database Center for Life Science**，CC BY 4.0，<https://dbarchive.biosciencedbc.jp/en/bodyparts3d/>（Z-Anatomy 的几何派生自 BodyParts3D）

## 改动

生成脚本见 `tools/zanatomy/build-lumbosacral3d.mjs`。相对 Z-Anatomy 的 `Startup.blend`（2023-05-02 版）：

1. 只取右侧腰骶丛、下肢神经、相关动脉，以及上表所列网格；神经、动脉取曲线的中心线。
2. 坐标做相似变换（缩放 0.974），以髋骨、骶骨、股骨、第 5 腰椎对齐到 `assets/lower-limb` 的 BodyParts3D 骨骼，表面平均残差 2.6–5.2 mm。两套数据的膝、踝姿势不同，小腿、足各用一个变换（胫腓骨、髌骨残差 2.0–5.0 mm，距骨、跟骨 1.1–1.2 mm），在膝、踝附近过渡。单位为 cm。
3. 按本页的节点（根、腰骶干、神经、分支）拆分走行。根取 Z-Anatomy 硬膜囊到椎间孔的一小段，节段按出口所在的椎间盘确定。
4. 补画了 Z-Anatomy 缺失或接错的部分：
   - 全部「根 → 神经」的连接（原数据里各神经的根支与节段对不上，如股神经主干从 L1 出口发出）；
   - 臀下神经、腰大肌肌支（原数据没有）；
   - 腰骶干与臀上、臀下神经之间的连接。
5. 腰骶干用 Z-Anatomy 坐骨神经的盆内段表示（原数据没有腰骶干对象）。
6. 网格量化为 16 位整数。

补画的部分是按解剖关系示意的，不是扫描数据。
