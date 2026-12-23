# 署名与许可证

本项目自己写的说明文字、题目和文档采用 CC BY-NC-SA 4.0（非商用），代码采用 AGPL-3.0，划分见 [LICENSE-CONTENT.md](LICENSE-CONTENT.md)。下列第三方内容不在其范围内，仍按各自的许可证使用。

## 改编的内容

- **3D 解剖视图的神经与动脉走行、椎骨、斜角肌网格，以及两个视图共用的背阔肌网格**（`assets/plexus/`）
  来自 [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy)（`Startup.blend`，2023-05-02 版）。
  原始文件：`Z-Anatomy.zip`，2026-11-27 下载，SHA-256 `e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736`。
  署名：Z-Anatomy – The libre 3D atlas of anatomy；BodyParts3D – The Database Center for Life Science。
  许可证 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)：这一目录按同样的许可证发布，不适用本项目自己的许可证。
  Z-Anatomy 自 2027 年起分享的内容改用 CC BY-NC-SA 4.0（非商用），本项目用的是此前的版本（[许可说明](https://docs.google.com/document/d/1peWW_7IiVgTTAwcI_auv38YSJ6qGWRuTMxzzhkRpXIk/)，2026-12-23 查阅）。
  改动：
  - 取中心线，配准到 BodyParts3D 骨骼，按本页节点拆分。
  - 补画 Z-Anatomy 缺失或接错的段落：外侧束、内侧束、下干后股、正中神经内外侧根、肌皮神经与腋神经起始段等。
  - 把尺神经和臂、前臂内侧皮神经的上臂近段移到肱动脉内侧。

  完整清单见 `assets/plexus/LICENSE.md`，生成脚本见 `tools/zanatomy/`。
- **腰骶丛图谱 3D 解剖视图的神经与动脉走行、T12–L3 椎骨网格**（`assets/lumbosacral-plexus/`）
  同样来自 Z-Anatomy，署名和许可证同上一条（CC BY-SA 4.0）。
  改动：取中心线，配准到右下肢 BodyParts3D 骨骼（小腿、足另配）；全部「根 → 神经」的连接、
  臀下神经、腰大肌肌支为补画；腰骶干用 Z-Anatomy 坐骨神经的盆内段表示。完整清单见 `assets/lumbosacral-plexus/LICENSE.md`。
- **右上肢「肌肉」页与 3D 解剖视图的骨骼、肌肉网格**（`assets/limb/meshes.bin`、`meshes.json`）
  来自 [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) 4.0（`isa_BP3D_4.0_obj_99`）。
  署名：BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International。
  许可证 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，以官方[许可页](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html)（2025-02-27 更新）为准；
  原始 OBJ 文件头的注释仍写着旧的 CC BY-SA 2.1 Japan，那是更新前的说法。
  改动：只取右上肢的肌肉、骨骼和第 1–9 肋；焊接重复顶点；把合并的蚓状肌拆成 4 条；
  按本页的运动靶区归并部件；坐标换成 Y 向上、单位 cm，并量化为 16 位整数。生成脚本见 `tools/build-limb-meshes.mjs`。
  BodyParts3D 4.0 没有背阔肌：「肌肉」页和 3D 解剖视图都用 Z-Anatomy 的背阔肌（见上一条）。
- **右下肢「肌肉」页的骨骼、肌肉网格**（`assets/lower-limb/meshes.bin`、`meshes.json`）
  同样来自 BodyParts3D 4.0，署名和许可证同上一条。
  改动：只取右下肢的肌肉、骨骼和骶骨、第 4–5 腰椎；焊接重复顶点；按腰骶丛图谱的运动靶区归并部件；
  坐标换算和量化同上一条。生成脚本同上（`--atlas lumbosacral`）。
- **枕下肌群页（`suboccipital.html`）的骨骼、肌肉、椎动脉网格**（`assets/suboccipital/meshes.bin`、`meshes.json`）
  - 来源：BodyParts3D 4.0 的头颈部网格，包括颅骨、C1–T1 椎骨、头后小直肌、头后大直肌、头上斜肌、头下斜肌、
    头半棘肌、头夹肌和左右椎动脉。署名同上。
  - 许可：CC BY 4.0。
  - 修改：只取上述部件；焊接重复顶点；坐标换算和量化同右上肢一条，原点移到枕下肌群中心。
    生成脚本同上（`--atlas suboccipital`）。
  - 非来源内容：枕下神经、枕大神经是本项目按骨性标志补画的示意曲线，不来自 BodyParts3D；
    枕下三角边界、卡压点、起止点标记和转角扇形同为本项目添加。
  - 运动：点头、转头、头前伸、屈曲旋转是简化的主运动示意，未包含伴随运动；角度取自页面「证据」中列出的文献
    （出处汇总在 `docs/sources.md`）。
- **部分病例定位题**（`js/atlases/brachial/quiz.js` 的 `CASES`）
  改编自 [rjg/brachialplexus](https://github.com/rjg/brachialplexus) 的 `Brachial Plexus Data.txt`，MIT 许可证，© 2011 Ryan Golden，声明全文见 `js/atlases/brachial/LICENSE-cases.md`。
  改动：译为中文、改写题干，修正了原第 9 例（把屈肘无力归于后束），并补充了多例。

## 借鉴思路（未复制内容）

- [kai9987kai/Arm-Nerve-Simulation](https://github.com/kai9987kai/Arm-Nerve-Simulation)（Apache-2.0）：按症状/体征搜索、每条神经的查体与口诀卡片。
- prathusa/anatomy 的损伤判定规则（切断点只带走它实际携带的节段）与「由数据生成选择题」的做法（代码 MIT）。

## 第三方库

- [three.js](https://threejs.org/) r160（`vendor/three.module.min.js`、`vendor/OrbitControls.js`），MIT 许可证，见 `vendor/LICENSE-three.txt`。

## 免责声明

仅供解剖学习，不用于临床诊断。节段按常用教材取值，教材之间、个体之间常相差约一个节段；3D 解剖视图的神经走行来自 Z-Anatomy 图谱模型，其中臂丛的束段、腰骶丛内的连接等段落是按解剖关系补画的，并非扫描数据；骨骼、肌肉网格来自 BodyParts3D 的成年男性参考模型，个体之间会有差异。
