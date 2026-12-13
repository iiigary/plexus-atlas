# 文献来源台账

页面上每一条核对过的解剖、临床事实记在这里，改内容前先查，避免重复检索。流程见 `.claude/skills/clinical-fact-check/SKILL.md`。

格式：`结论（页面上的说法）｜出处｜所在文件｜核对日期`。出处写第一作者和年份，能找到的话附 PMID 或 DOI。

## 已记录

下面几条取自 `js/atlases/brachial/lesion-sites.js`（原 `js/data/lesion-sites.js`）的注释（2026-11-27 核对，acfd937），原注释只有作者和年份，下次用到时补全 PMID。

| 结论 | 出处 | 所在文件 |
| --- | --- | --- |
| 桡神经浅支从肱桡肌腱深面穿出，约在桡骨茎突近侧 8 cm | Ali 2014；Leroux 1998 | lesion-sites.js、lesions.js |
| 正中神经掌皮支起于腕横纹近侧约 5 cm（4.95 ± 0.88 cm） | Xu 2013 | lesion-sites.js、lesions.js |
| 尺神经掌皮支多起于腕横纹近侧约 10 cm（10.1 ± 1.5 cm），变异大 | Xu 2013 | lesion-sites.js、lesions.js |
| 尺神经手背支起于尺骨茎突近侧约 5–9 cm（均值 6.8 cm） | Uerpairojkit 2019 | lesion-sites.js、lesions.js |
| 肌皮神经主干在喙突下约 5.6 cm 穿入喙肱肌 | Flatow 1989 | lesion-sites.js |
| 肱二头肌支起于喙突下约 12 cm（119 mm），或喙突—外上髁连线的 37% | Yang 1995；Cambon-Binder 2015 | lesion-sites.js、lesions.js |

## 出处未留存

2026-11-27 的那次整体纠偏（edb9678）更正了约 40 行内容，但当时查到的文献没有写进仓库，会话记录也已不在。涉及的主题如下，下次改到这些内容时需要重新检索并补记：

- 冈上肌与肩外展起始、腋神经损伤的三角肌伸展滞后征、徽章区感觉的可靠性
- Pancoast 瘤与 Horner 征（交感干受侵）、上干损伤与 C5–C6 撕脱的鉴别
- 菱形肌、前锯肌受累与根性撕脱，节前损伤的确认依据
- 旋前圆肌综合征与祝福手、骨间前神经病的病因（髁上骨折、神经痛性肌萎缩）
- 肘管卡压时尺侧腕屈肌保留、冈盂切迹压迫、单纯下臂丛产伤的比例、Guyon 管分区
- 胸长神经 C7 支与中斜角肌的关系、桡神经与三角间隙

## 腰骶丛

2026-12-13 核对，随腰骶丛图谱首次加入。文件都在 `js/atlases/lumbosacral/` 下；节段只在 `model.js` 里定义一次。

### 根的组成、前后股

| 结论 | 出处 | 所在文件 |
| --- | --- | --- |
| 腰丛由 L1–L4 前支在腰大肌内组成；L4 一部分与 L5 合成腰骶干，越过骶骨翼，在梨状肌前面与 S1–S3 汇合 | Muniz Neto 2018，PMID 29662907 | model.js、nodes.js、index.js |
| 髂腹下、髂腹股沟 L1（髂腹下可有 T12）；生殖股 L1–L2；股外侧皮 L2–L3；股神经、闭孔神经 L2–L4 | Rubin 2020，PMID 32954064（其表格与正文不一致）；Muniz Neto 2018；Jung 2023，PMID 37899521；Manolakos 2022 | model.js |
| 臀上 L4–S1，臀下 L5–S2，坐骨 L4–S3，股后皮 S1–S3（前后股都有），阴部 S2–S4 | Muniz Neto 2018；Jiamjunyasiri 2023，PMID 37017904；Kumar 2023，PMID 37782348 | model.js |
| 股神经、股外侧皮神经、臀上神经来自后股；闭孔神经来自前股；胫神经部分来自前股，腓总部分来自后股 | Ramanujam 2026，PMID 41827373；Muniz Neto 2018；Jung 2023 | nodes.js（连线着色） |
| 臀下神经的前后股归属没有查到一致说法，连线不着色 | 未查到 | nodes.js |
| 腘绳肌支在大转子上 5 cm 到下 10 cm 之间发出，没有一支在臀大肌下缘以下 | PMID 31588035 | model.js（m_hamstrings @2）、lesions.js |
| 坐骨神经多在腘窝上角分叉，约 15% 在梨状肌处已分开 | PMID 40301790；Kozioł 2024，PMID 38757498 | nodes.js、lesions.js |
| 闭孔神经约一半没有皮支（30 例中 57% 无皮支） | Bouaziz 2002，PMID 11812716 | lesions.js |
| 腓肠外侧皮神经在腓骨头以上发出，腓骨颈损伤可不累及小腿外侧上部 | Marciniak 2013（PM&R Clin N Am） | model.js（s_lat_calf）、lesions.js |
| 臀上神经支配阔筋膜张肌 | Grob 2015，PMID 26333738 | nodes.js、lesions.js、tools/build-limb-meshes.mjs |

### 肌肉节段与反射

各家节段常差一个，下表取多数一致的范围。来源：UW 肌肉图谱、Elsevier Anatomy Resources、Hashimoto 2024（PMID 37249375）、Bosnjak 1999（PMID 10563116）、Esene 2012（PMID 23087820）、Bateman 2025（PMID 38726566，表 1 按根列代表肌）。

| 结论 | 出处 | 所在文件 |
| --- | --- | --- |
| 腰大肌 L1–L3；髂肌、缝匠肌 L2–L3；股四头肌、内收肌群 L2–L4 | 同上 | model.js |
| 臀中肌组 L4–S1；臀大肌、腘绳肌、股二头肌短头 L5–S2 | 同上 | model.js |
| 胫骨前肌、胫骨后肌 L4–L5；拇长伸肌/趾长伸肌、腓骨长短肌 L5–S1；小腿三头肌 S1–S2 | 同上 | model.js |
| 趾长屈肌/拇长屈肌、足底内在肌 S2–S3（Elsevier 给 L5–S2，有分歧） | 同上 | model.js |
| 膝反射 L3–L4（L4 为主）；跟腱反射 S1（S1–S2）；内侧腘绳肌反射以 L5 为主 | Bateman 2025；Esene 2012 | lesions.js、clinical.js |
| 后外侧突出压迫下一个椎间孔穿出的根，极外侧突出压迫本节段穿出的根 | Abdelgawaad 2018，PMID 28882526 | lesions.js、nodes.js |
| 约 90%–95% 的腰椎间盘突出在 L4–L5、L5–S1 | Schirmer 2011，PMID 21476796（只读到摘要） | lesions.js |

### 皮节

| 结论 | 出处 | 所在文件 |
| --- | --- | --- |
| 采用常规皮节图：L4 内踝和拇趾内侧，L5 拇趾外侧和第 2–4 趾，S1 足底和足跟外侧，S2 大腿及小腿后面，S3 坐骨结节和臀沟；拇趾不归单一节段 | Rajendran 2025，PMID 40417203 | model.js、limb.js、index.js |
| 各家皮节图不一致，相邻节段重叠很多 | Lee 2008，PMID 18470936；Downs 2011，PMID 21628826（均未取得全文） | index.js |

### 走行与毗邻

| 结论 | 出处 | 所在文件 |
| --- | --- | --- |
| 髂腹下神经自腰大肌外侧缘穿出，斜越腰方肌前面，在髂嵴上方进入腹横肌（「经肾后方」未查到，已删） | 腹股沟区神经超声解剖，J Ultrason 2022，PMID 35449704；Jung 2023 | nodes.js |
| 髂腹股沟神经在髂腹下神经稍下方穿出，出口多为浅环，有变异（「穿腹内斜肌」未查到，已删） | PMID 35449704；Hernia 2019 meta 分析，PMID 30570686 | nodes.js |
| 生殖股神经在腰大肌前面下行，生殖支进腹股沟管、支配提睾肌，股支经腹股沟韧带深面（Muniz Neto 2018 的表写它无运动支，有分歧） | PMID 35449704；Jung 2023 | nodes.js |
| 股外侧皮神经斜越髂肌，在髂前上棘内侧经腹股沟韧带深面出骨盆，穿阔筋膜 | Kumar 2023 | nodes.js |
| 股神经在腰大肌与髂肌之间下行，紧贴股动静脉外侧经腹股沟韧带深面 | Muniz Neto 2018；Kumar 2023 | nodes.js |
| 闭孔神经沿腰大肌内侧缘下行到骨盆侧壁，多在闭孔管内分前后支；支配长收肌、短收肌、大收肌、股薄肌、闭孔外肌，耻骨肌有时 | Jung 2023；PMID 35449704；Kumar 2023 | nodes.js |
| 臀上神经经梨状肌上方出坐骨大孔，臀下神经经梨状肌下方出、进入臀大肌（「行于臀中、小肌之间」未查到，已删） | Muniz Neto 2018 | nodes.js、lesions.js |
| 坐骨神经在梨状肌下缘出坐骨大孔，在外旋肌群后方、腘绳肌总腱外侧下行（「大转子与坐骨结节之间」「大收肌后方」未查到，已删） | Kumar 2023；Muniz Neto 2018 | nodes.js |
| 股后皮神经经坐骨大切迹出骨盆，与坐骨神经平行、在其内侧，到臀大肌下缘 | 皮神经超声综述，J Clin Med 2018，PMID 30469370；PMID 37017904 | nodes.js |
| 阴部神经在梨状肌与尾骨肌之间出坐骨大孔，经坐骨小孔重新进入，走阴部管 | Jung 2023；PMID 35449704 | nodes.js |
| 隐神经在大腿近端发出，伴股动脉进收肌管，膝以下伴大隐静脉 | PMID 30469370；Clendenen 2013 | nodes.js |
| 胫神经经比目鱼肌腱弓深面；踝管由跟骨、距骨、内踝和屈肌支持带围成；分出跟内侧支和足底内、外侧神经 | Kumar 2023 | nodes.js、lesions.js |
| 腓总神经在股二头肌短头后内侧下行，绕腓骨颈，在腓骨长肌与腓骨之间分叉，位置表浅 | Kumar 2023；PMID 39735455；PMID 34330596 | nodes.js |
| 腓肠神经多由腓肠内侧皮神经与腓总神经交通支汇合，汇合方式变异很大，绕外踝后方 | Marcinkowska 2024，PMID 39458004 | nodes.js |
| 腓深神经在腓骨长肌与趾长伸肌深面，伴胫前动脉沿骨间膜下行，到第 1 趾蹼 | Kumar 2023 | nodes.js |
| 腓浅神经穿深筋膜的高度差异很大：外踝上 89.6 ± 30.8 mm（Lee 2025），17.1 cm（7–23.7 cm，Hohenberger 2025），页面写「外踝上方约 9–17 cm」 | Lee 2025，PMID 40251838；Hohenberger 2025，PMID 41320136；Fares 2017，PMID 29461191 | nodes.js |
| 骶神经经骶前孔穿出、L1 经 L1–L2 椎间孔穿出：只查到间接依据（Abdelgawaad 2018），骶神经一条已改写成不提骶前孔 | Abdelgawaad 2018 | nodes.js |

### 临床

| 结论 | 出处 | 所在文件 |
| --- | --- | --- |
| 股外侧皮神经病（感觉异常性股痛）：卡压 40%、围手术期牵拉 35%（n = 159） | Santilli 2024，PMID 37941415；Kumar 2023 | lesions.js、clinical.js |
| 感觉异常性股痛发病率约 32/10 万·年 | Scholz 2023，PMID 37534445 | clinical.js |
| 坐骨神经损伤以腓总部分为主：39.4% 腓侧为主、5.5% 胫侧为主 | Cherian 2019，PMID 30414322；Yuen 1994 | lesions.js |
| 腓骨颈处腓总神经病：内翻（胫骨后肌）、髋外展（臀中肌）、跖屈、屈趾正常；短头肌电图可鉴别更近端的损伤 | Marciniak 2013；Katirji 1988、1994 | lesions.js、quiz.js |
| 股神经病：伸膝无力、膝反射减弱或消失、髋内收正常（可与 L3/L4 根性损伤鉴别） | PMID 26256661；PMID 32231823；AAPM&R KnowledgeNow | lesions.js、quiz.js |
| 臀上神经损伤：Trendelenburg 征；肌注可损伤 | PMID 39626199；PMID 33363778 | lesions.js、clinical.js |
| 踝管：多在踝管内分叉（Havel 1988 为 93%）；跟内侧支可在踝管近端发出（Dellon 1984 为 8/20） | Havel 1988；Dellon & Mackinnon 1984；Dellon 2002 | model.js（s_calcaneal @4.8）、lesions.js |
| 直腿抬高试验敏感度 0.92、特异度 0.28；交叉直腿抬高特异度 0.90 | van der Windt 2010（Cochrane） | clinical.js |
| 删去（查不到出处）：臀下神经「起立困难、很少单独受损」、跨阈步态、长期卧床作病因、L2「单独受损时屈髋内收无力较明显」 | — | — |

### 3D 损伤标记位置

`lesion-sites.js` 的高度取 Z-Anatomy 骨骼上的标志点，经与走行相同的配准换算，并与 BodyParts3D 骨骼网格端点对照；各条的依据写在该文件注释里。

| 结论 | 出处 | 所在文件 |
| --- | --- | --- |
| 坐骨神经在梨状肌下缘出坐骨大孔：「臀部」标记取坐骨棘高度 | 同「走行与毗邻」：Kumar 2023；Muniz Neto 2018 | lesion-sites.js |
| 股神经经腹股沟韧带深面：标记取韧带（髂前上棘—耻骨结节连线）在股神经处以下 1 cm；股外侧皮神经取它穿过该连线处 | 同「走行与毗邻」：Kumar 2023 | lesion-sites.js |
| 收肌管远段的顶（股收肌板）起于髂前上棘下方约 28 cm，长约 7.6 cm，下缘在收肌结节上方约 10 cm；隐神经标记取其中点 | Tubbs 2007，PMID 17618402；收肌管起点距髂前上棘约 28 cm 亦见 Gupta 2026，PMID 41813066 | lesion-sites.js |
| 闭孔神经多在闭孔管内分前后支：Z-Anatomy 在闭孔沟上方约 1.3 cm 就分了，标记只能放在分叉处 | 同「走行与毗邻」：Jung 2023 | lesion-sites.js |
| 腓总神经绕腓骨颈：标记取腓骨颈高度（Z-Anatomy 在此分叉，放在走行末端） | 同「走行与毗邻」：Kumar 2023 | lesion-sites.js |
| 踝管在内踝后下方：标记取内踝尖以下 0.5 cm | 同「走行与毗邻」：Kumar 2023 | lesion-sites.js |
| 腘窝处胫神经损伤累及小腿三头肌（模型 plane 3）：标记放在股骨髁以上（收肌结节高度），在腓肠肌支近端 | 未单独查分支起点高度：Z-Anatomy 没有腓肠肌支，只按「腘窝内」放置 | lesion-sites.js |
