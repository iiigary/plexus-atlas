# 开发说明

工作规则见 [CLAUDE.md](../CLAUDE.md)。没有构建步骤，`js/` 下的 ES 模块由浏览器直接加载；`npm test` 校验模型、损伤推导、题库、页面登记，以及 README 的数字和文档里的路径。

## 页面类型

- **神经丛数据包**（`kind: 'pack'`）：`js/atlases/<id>/` 下的一份数据，共用 `index.html` 和引擎、视图。新的神经丛走这条路。
- **独立页面**（`kind: 'page'`）：有自己的 html、js、css、assets 目录，只共用页头、颜色变量和网格加载。目前只有枕下肌群。

全部页面登记在 `js/pages.js`。

## 代码结构

数据单向流动，改完 state 调 `updateUI()`，视图不直接改 state：

```
state.js（选了什么）→ context.js（该高亮什么）→ 各视图与检查器
```

| 位置 | 内容 |
| --- | --- |
| `js/engine.js` | 纤维路由引擎，纯逻辑，Node 里也能跑 |
| `js/atlases/<图谱>/` | 一个图谱的全部数据；节段只在 `model.js` 里定义 |
| `js/app.js` | 神经丛页入口，事件绑定与快捷键 |
| `js/suboccipital/` | 枕下肌群页，与神经丛引擎无关 |
| `tests/` | 数据检查（`npm test`）；`tests/ui/` 是在预览里跑的界面走查 |
| `tools/` | 网格生成、截图、U 盘打包 |

## 术语

- **zone**：肌肉、皮区或皮节（肢体图上的一块）。
- **level**：损伤预设里的部位，如桡神经的 `groove`。
- **plane**：数字化的平面，判断哪些分支在损伤点近端已分出；刻度写在各图谱 `model.js` 的 `ZONES` 上方。

## 重新生成网格

| 网格 | 命令 |
| --- | --- |
| 右上肢、右下肢、枕下肌群 | `npm run build:limb`、`build:lower-limb`、`build:suboccipital`（需把 BodyParts3D 解压到 `raw/`，部件清单在 `tools/build-limb-meshes.mjs`） |
| 臂丛、腰骶丛神经走行 | 需要 Blender 和 Z-Anatomy，见 [tools/zanatomy/README.md](../tools/zanatomy/README.md) |

枕下网格重新生成后，运行 `node tools/suboccipital-landmarks.mjs` 重量骨性标志，更新 `js/suboccipital/data.js` 里的坐标。
