# 文献来源台账

页面上每一条核对过的解剖、临床事实记在这里，改内容前先查，避免重复检索。流程见 `.claude/skills/clinical-fact-check/SKILL.md`。

格式：`结论（页面上的说法）｜出处｜所在文件｜核对日期`。出处写第一作者和年份，能找到的话附 PMID 或 DOI。

## 已记录

下面几条取自 `js/atlases/brachial/lesion-sites.js`（原 `js/data/lesion-sites.js`）的注释（2026-11-27 核对），原注释只有作者和年份，下次用到时补全 PMID。

| 结论 | 出处 | 所在文件 |
| --- | --- | --- |
| 桡神经浅支从肱桡肌腱深面穿出，距桡骨茎突 8.45 ± 1.22 cm（16 例）/ 7.8 cm（10 例）；nodes.js 原写「腕上约 7 cm」，2026-12-19 统一为约 8 cm | Ali 2014，PMID 25983505；Leroux 1998，PMID 9846423 | lesion-sites.js、lesions.js、nodes.js、summary.js |
| 正中神经掌皮支起点：4.95 ± 0.88 cm（Xu 2013），其他研究均值 3.2–4.6 cm，最高可达 11 cm；关键数字写「约 3–5 cm，变异大」 | Xu 2013，PMID 23828713；Bezerra 1986，PMID 3099409；Cheung 2004，PMID 15077887；Naff 1993，PMID 8345258；Smith 2019，PMID 31660025 | lesion-sites.js、lesions.js、summary.js |
| 尺神经掌皮支多起于腕横纹近侧约 10 cm（10.1 ± 1.5 cm），变异大 | Xu 2013 | lesion-sites.js、lesions.js |
| 尺神经手背支起于尺骨茎突近侧：中位数 6.8 cm（44 例；原记「均值」有误）；其他研究均值 4.9、5.7、8.7 cm，单例 4–11 cm；「5–9 cm」是各研究均值的范围 | Uerpairojkit 2019，PMID 30518284；Jung 2016，PMID 27454505；Le Corroller 2013，PMID 23571696；Poublon 2016，PMID 26997325 | lesion-sites.js、lesions.js、summary.js |
| 肌皮神经入喙肱肌：喙突下 31–82 mm，均值 56 mm；29% 在 5 cm 以内 | Flatow 1989，PMID 2743658 | lesion-sites.js、summary.js |
| 肱二头肌支起于喙突下约 12 cm（119 mm，24 例），或喙突—外上髁连线的 37% | Yang 1995，PMID 7594300；Cambon-Binder 2015 | lesion-sites.js、lesions.js、summary.js |

### 2026-12-19 信息框结论核对（臂丛）

| 结论 | 出处 | 所在文件 |
| --- | --- | --- |
| 上干 C5–C6、中干 C7、下干 C8–T1；三束按与腋动脉第 2 段的位置命名 | Gray 1918（20 版，IX.6b）；Leinberry 2004，PMID 15005376 | model.js、nodes.js、summary.js |
| 下干在第 1 肋上或其外侧汇成（25 例中 66%），C8、T1 在第 1 肋后缘处受压 | Tiongco 2023，PMID 37042225 | nodes.js、summary.js |
| 眼交感节前纤维起于 C8–T2，T1 发白交通支；Horner 征加手痛提示下位根撕脱（93.7%），所以写「常伴」；成人 Horner 征通常视为 C8–T1 撕脱的标志，产伤中可来自 C7 撕脱 | Bertelli 2006，PMID 17405253；Huang 2008，PMID 18236458；Carsote 2023，PMID 36675400 | nodes.js、lesions.js、summary.js |
| 下干丛病也可伴 Horner 征，Pancoast 瘤可因 T1 或颈交感节受累出现 Horner 征；原文「单纯下干损伤不出现」改为「通常不出现」 | Rubin 2020，PMID 32954064 | lesions.js、nodes.js、summary.js |
| 单纯下臂丛产伤约 0.6%（235 例） | al-Qattan 1995，PMID 7759926 | lesions.js |
| 菱形肌、前锯肌瘫痪提示根性撕脱；节前损伤：麻木区感觉神经动作电位保留、颈椎旁肌失神经 | Sakellariou 2014，PMID 24967130；Rubin 2020 | lesions.js、summary.js |
| 肩胛背神经 85.2% 发自 C5（可有 C4），多在椎间孔内发出；胸长神经典型起自 C5–C7 根（78.1%），C7 支可缺；肩胛上神经发自上干（89.8%）；锁骨下肌神经发自上干（98.3%） | Benes 2021，PMID 34186202；Jack 2020，PMID 32858224；Arad 2014，PMID 24374684 | nodes.js、lesions.js、summary.js |
| 胸外侧神经 88% 在外侧束形成前从上（中）干前股发出，单纯起自外侧束约 11%；通路图仍按教材画在外侧束上，文字写明 | Arad 2014；Loukas 2006，PMID 16583423 | nodes.js、summary.js |
| 胸内侧神经发自内侧束（75% 发自下干前股），穿胸小肌到胸大肌 | Loukas 2006；Gray 1918 | summary.js |
| 下肩胛下神经、胸背神经、臂内侧皮神经等锁骨下分支按教材起源的比例 76%–91%；肌皮、桡、尺、正中、腋神经分别为 98.8%、99.0%、97.7%、89.7%、79.8% | Benes 2022，PMID 35787441 | summary.js |
| 大圆肌 86.6% 由下肩胛下神经支配，13.3% 由胸背神经 | Dancker 2015，PMID 25240812 | summary.js |
| 骨间后、骨间前神经无皮支，但都发出腕关节的关节支；所以结论写「无皮支」不写「纯运动」 | Hohenberger 2017，PMID 27852665；Rodner 2013，PMID 23637145 | summary.js |
| 骨间前神经综合征：拇长屈肌、示中指指深屈肌、旋前方肌，OK 征异常；旋前圆肌综合征运动体征轻微 | Rodner 2013；Löppönen 2022，PMID 35887752 | lesions.js、clinical.js、summary.js |
| 高位正中神经麻痹不一定呈「祝福手」（4 例均无），示指不能屈，中指多仍能屈 | Duraku 2022，PMID 36320624 | lesions.js、clinical.js、summary.js |
| 骨间后神经麻痹：垂指、伸腕偏桡侧、无皮肤感觉障碍；桡神经沟受压伸肘保留，沟以上受压累及肱三头肌 | Węgiel 2023，PMID 36781706；Ball 1989，PMID 2923544 | lesions.js、summary.js |
| 腋神经麻痹 14/14 例仍能外展过水平；伸展滞后征检出 10/14，内旋位外展试验 14/14；原文「伸展滞后征更可靠」和「徽章区感觉正常不能排除」删去 | Bertelli 2011，PMID 22051233；Hertel 1998，PMID 9593085 | lesions.js、clinical.js、summary.js |
| 肘部尺神经病尺侧腕屈肌保留与神经束排列和受压程度有关 | Campbell 1989，PMID 2622470 | lesions.js、summary.js |
| 胸长神经麻痹致内侧翼状肩胛；推墙试验敏感但不特异（50 例） | Lohre 2022，PMID 36081701 | lesions.js、summary.js |
| 胸长神经穿中斜角肌只是变异（64 例中 6 例），多在其深面汇合 | Bertelli 2005，PMID 15866961；Emamhadi 2016，PMID 27517072 | lesions.js |
| 肌皮—正中神经交通支约五分之一（19.8%，106 例；其他研究 13.6%）；原文「约三分之一」更正 | Ballesteros 2015，PMID 26535190 | lesions.js |
| 删去（查不到出处）：尺神经「常另有 C7 纤维经外侧束交通支加入」 | — | nodes.js |
| 保留但只有教材出处：尺神经悖论（近端损伤时环、小指指深屈肌也瘫，爪形较轻），由指深屈肌的尺神经支配推出 | Gray 1918 | lesions.js、clinical.js、nodes.js |

## 出处未留存

2026-11-27 的那次整体纠偏更正了约 40 行内容，但当时查到的文献没有写进仓库，会话记录也已不在。涉及的主题如下，下次改到这些内容时需要重新检索并补记：

2026-12-19 已补记（见上表）：伸展滞后征、徽章区、Pancoast 瘤与 Horner 征、菱形肌和前锯肌与根性撕脱、旋前圆肌综合征与祝福手、尺侧腕屈肌保留、单纯下臂丛产伤比例、胸长神经与中斜角肌。仍未补记：

- 冈上肌与肩外展起始
- 骨间前神经病的病因（髁上骨折、神经痛性肌萎缩；IJspeert 2021，PMID 34054111 可用）
- 冈盂切迹压迫、Guyon 管分区（Saran 2025，PMID 40075839 可用）
- 桡神经与三角间隙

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
| 闭孔神经：30 例闭孔神经阻滞中 57% 无皮肤感觉缺失（阻滞研究，不是解剖；2026-12-19 更正标签）；超声解剖综述称过半数没有皮支 | Bouaziz 2002，PMID 11812716；Drakonaki 2022，PMID 35449704 | lesions.js、summary.js |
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
| 单纯股神经病 159 例：压迫 40%、围手术期牵拉 35%（2026-12-19 更正：原行误记为股外侧皮神经病） | Santilli 2024，PMID 37941415 | lesions.js（femoral.pelvis） |
| 感觉异常性股痛年发病率 32.6/10 万人·年（美国 Olmsted 县 1990–1999）；Scholz 2023 为转引 | Parisi 2011，PMID 21975198；Scholz 2023，PMID 37534445 | lesions.js、summary.js |
| 坐骨神经病以腓总部受累更重：39.4%（n = 109）、64%（n = 100）；胫侧为主 5.5%、8%（2026-12-19 更正：原文「39%–51%」的 51% 查不到出处） | Cherian 2019，PMID 30414322；Yuen 1995，PMID 7715627 | lesions.js、summary.js |
| 腓骨颈处腓总神经病：内翻（胫骨后肌）、髋外展（臀中肌）、跖屈、屈趾正常；短头肌电图可鉴别更近端的损伤 | Marciniak 2013；Katirji 1988、1994 | lesions.js、quiz.js |
| 股神经病：伸膝无力、膝反射减弱或消失、髋内收正常（可与 L3/L4 根性损伤鉴别） | PMID 26256661；PMID 32231823；AAPM&R KnowledgeNow | lesions.js、quiz.js |
| 臀上神经损伤：Trendelenburg 征；肌注可损伤 | PMID 39626199；PMID 33363778 | lesions.js、clinical.js |
| 踝管：多在踝管内分叉（Havel 1988 为 93%）；跟内侧支可在踝管近端发出（Dellon 1984 为 8/20） | Havel 1988；Dellon & Mackinnon 1984；Dellon 2002 | model.js（s_calcaneal @4.8）、lesions.js |
| 直腿抬高试验敏感度 0.92、特异度 0.28；交叉直腿抬高特异度 0.90；均为椎间盘突出手术人群的合并值 | van der Windt 2010（Cochrane），PMID 20166095 | clinical.js、summary.js |
| 腰大肌肌支直接发自腰丛前支，不经股神经；24 侧解剖见 L1–L4 均可发出，L2、L3 恒定，L1 最不恒定（model.js 仍按教材写 L1–L3） | Mahan 2017，PMID 28321940 | nodes.js、summary.js |
| 髂腹下神经主要来自 L1（62.5%–96.5%），可有 T12 参与，变异大（2026-12-19：原文「T12 常有」改为「可有」） | Manolakos 2022，PMID 35698694；Klaassen 2011，PMID 21509811 | nodes.js、summary.js |
| 髂腹股沟神经多经腹股沟管，与精索或子宫圆韧带伴行（78.7% 在精索前方，关系变异大，0%–35% 缺如） | Manolakos 2024，PMID 39108371 | summary.js |
| 产时腰骶干受压：7 例产程停滞的产妇（6 例身材矮小）出现足下垂，为胎头在骨盆入口压迫腰骶干 | Katirji 2002，PMID 12210362 | nodes.js、clinical.js、summary.js |
| 体重下降后腓总神经麻痹：30 例，腓骨头处传导阻滞 | Cruz-Martinez 2000，PMID 10905469 | lesions.js、clinical.js |
| 腓总神经病是下肢最常见的单神经病，多在腓骨颈受压；胫神经支配小腿后群和大部分足内在肌；隐神经、腓肠神经为纯感觉 | Kumar 2023，PMID 37782348 | nodes.js、lesions.js、summary.js |
| Baker 囊肿（破裂）可压迫胫神经，少见 | Dash 1998，PMID 9572709；Moon 2013，PMID 24020041 | lesions.js |
| 髋关节置换 55 例肌电图：超过 77% 有亚临床臀神经损伤，后入路和外侧入路都有（2026-12-19：删去「尤其是直接外侧入路」） | Abitbol 1990，PMID 2290087 | lesions.js、summary.js |
| 臀下神经在距大转子约 5 cm 处进入臀大肌深面，后入路劈开臀大肌时易伤及 | Ling 2006，PMID 17159167；Apaydin 2009，PMID 19190851 | lesions.js、nodes.js、summary.js |
| 删去（2026-12-19，查不到出处）：腰骶干「骶骨骨折可伤及」；坐骨神经腓总部「在坐骨切迹和腓骨颈相对固定、束间结缔组织少」；隐神经「股神经最长的皮支」 | — | lesions.js、nodes.js、clinical.js |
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

## 枕下肌群（2026-12-18 核对）

文字都在 `js/suboccipital/data.js`。教材类断言用 Gray's Anatomy 42 版（Standring 2020，848–849 页）与 Last's Anatomy 12 版（430 页）：经维基百科各肌肉条目的逐句引注核对，未直接翻阅原书；Kenhub 作第二来源。NCBI 的 StatPearls 页面被人机验证挡住，没有读到。

| 结论 | 出处 | 所在文件 |
| --- | --- | --- |
| 头后小直肌：起于寰椎后弓后结节，止于下项线内侧部及其与枕骨大孔之间；伸头 | Gray's 42 版；Last's 12 版。Kenhub 写作「下项线外侧部」，与两本教材不符，未采用；BodyParts3D 网格上小直肌止点（x ≈ 1.4 cm）也在大直肌（x ≈ 3.1 cm）内侧 | data.js MUSCLES |
| 头后大直肌：起于枢椎棘突，止于下项线外侧部及其下方骨面；伸头、使头转向同侧 | Gray's 42 版；Last's 12 版；Kenhub | data.js |
| 头上斜肌：起于寰椎横突，止于上、下项线之间外侧部，在头半棘肌止点外侧、与大直肌止点重叠；伸头、同侧侧屈 | Gray's 42 版；Last's 12 版；Kenhub | data.js |
| 头下斜肌：起于枢椎棘突及椎弓板，止于寰椎横突；使寰椎连同头转向同侧；四条中唯一不附着于颅骨 | Gray's 42 版；Last's 12 版；Kenhub（唯一不附着颅骨）。Kenhub 写起点为「枢椎后弓后结节」，未采用 | data.js |
| 四条肌均由枕下神经（C1 后支）支配 | Kenhub；Gray's 41 版（维基百科「Suboccipital nerve」） | data.js |
| 枕下神经走在椎动脉与寰椎后弓之间 | Kenhub | data.js NERVES、TOPICS |
| 枕下三角：内上头后大直肌、外上头上斜肌、外下头下斜肌；底为寰枕后膜与寰椎后弓；表面为头半棘肌；内有椎动脉 V3 段与枕下神经 | Kenhub；维基百科「Suboccipital triangle」（1918 年 Gray's） | data.js TOPICS |
| 枕下肌群位于斜方肌、头夹肌、头半棘肌深面 | Kenhub | data.js TOPICS |
| 寰椎没有椎体；寰椎连同头绕枢椎齿突转动 | 维基百科「Atlas (anatomy)」（引 Moulton 2009、Radiopaedia） | data.js TOPICS |
| 枕大神经为 C2 后支内侧支，在头下斜肌下方穿出、绕过该肌上行，穿头半棘肌（4/4）及斜方肌（75%）或其腱膜（25%） | Lainé 2022，doi:10.1007/s00276-022-02906-x（4 具标本）；维基百科「Greater occipital nerve」 | data.js NERVES、TOPICS |
| 枕大神经沿途 6 个卡压点，最深为头下斜肌与头半棘肌之间，其次为穿入头半棘肌处 | Janis 2010，doi:10.1097/PRS.0b013e3181ef7f0c（25 例） | data.js TOPICS |
| 枕寰屈伸全程 17.9 ± 6.9°；转轴在枕髁上方 7–18 mm | Como 2024，doi:10.1016/j.jbiomech.2024.112236 | data.js RANGE、JOINTS |
| 寰枢每侧轴向旋转 36.2 ± 4.5°，枕寰 1.7 ± 1.5° | Ishii 2004，doi:10.1097/01.brs.0000116998.55056.3c | data.js RANGE、TOPICS |
| 头前伸：下颈段屈曲、C0–C2 过伸以保持视线水平；枕下肌缩短最多（体外模型） | Patwardhan 2018，doi:10.1007/s00586-017-5367-1 | data.js TOPICS |
| 头前伸时头后小直肌肌电 11% → 35% MVIC，大直肌 14% → 39%（20 名无症状者，肌内细丝电极） | Hallgren 2017，doi:10.7556/jaoa.2017.004 | data.js TOPICS |
| 慢性紧张型头痛患者头前伸更明显，枕下肌活动性触发点更多（各 20 人，相关研究） | Fernández-de-las-Peñas 2006，doi:10.1111/j.1526-4610.2006.00288.x | data.js TOPICS |
| 屈颈后 C1–C2 旋转减少 16.3%，C2–C3 68.1%、C3–C4 61.4%、C4 以下 76.9% | Takasaki 2011，doi:10.1016/j.math.2010.10.002 | data.js TOPICS |
| 屈曲旋转试验：受限侧颈源性头痛组 25°、偏头痛组 42°；界值 30°，正确率 85%（60 人） | Hall 2010，doi:10.1007/s10194-010-0222-3 | data.js TOPICS |
| 参照标准不完善，诊断准确性可能被高估 | Paquin 2022，doi:10.1186/s40945-022-00153-2 | data.js TOPICS |
| 屈曲旋转试验幅度随年龄下降 | Schäfer 2020，doi:10.1177/1759720X20964139 | data.js TOPICS |
| C1–C2 自我 SNAG 后屈曲旋转幅度即时增加约 15°（随机对照） | Hall 2007，doi:10.2519/jospt.2007.2379 | data.js TOPICS |
| 头下斜肌干针后 C1–C2 旋转较假针多约 4.5°，维持 1 周 | Chys 2025，doi:10.3390/jcm14186619 | data.js TOPICS |
| 胎儿枕下肌肌梭密度：头下斜肌 242、头上斜肌 190、头后直肌 98 个/克；颈部肌本体感觉参与头眼协调和姿势控制 | Kulkarni 2001，PMID 11799407 | data.js TOPICS |
| 枕下肌结构或功能改变、异常头部姿势与颈源性头晕有关（综述推论） | Sung 2022，doi:10.3390/medicina58121791 | data.js TOPICS |
| 删去（查不到出处或只有单一二手来源）：寰枢旋转「占颈椎总旋转的一半左右」；枕下神经「也支配头半棘肌」「以运动纤维为主」（仅 Kenhub）；枕大神经「越过枕下三角浅面」；屈曲旋转试验「被检者仰卧」 | — | — |
| 补画神经的位置：按网格上的骨性标志与上面的走行描述放置，坐标与依据写在 NERVES 注释里，位置为示意 | Lainé 2022；Kenhub | data.js NERVES |
| 第二版：枕大神经改为贴头下斜肌下缘绕行、贴头后大直肌后面上行、在约 C1 高度穿入头半棘肌、出肌后贴颅骨外 0.3–0.4 cm 上行（各点按网格量取，见 NERVES 注释）；两个卡压点标记放在走行上对应的点：1 在头下斜肌后面与头半棘肌之间，2 在穿入头半棘肌处 | Janis 2010；Lainé 2022；tools 网格量取 | data.js NERVES、COMPRESSION |
| 头前伸演示里的铅垂线过中立位两侧枕髁中点，只作对照参考，不代表临床测量方法 | — | scene.js |
| 第三版：卡片改为「结论 + 关键数字 → 要点 → 证据」三层，文字只重组上面已核对的事实，没有新增断言；文献移到各卡片的「证据」里 | — | data.js TOPICS |
| 第三版：枕大神经主干在出头半棘肌、贴颅骨上行约 1 cm 处截止（原先继续上行的两点会把三角视角拉出画面），走行依据不变 | Lainé 2022 | data.js NERVES |
| 本体感觉卡片按肌梭密度给肌肉着色、标数；文献把头后大、小直肌合在一起测，两条用同一个数，只标一次 | Kulkarni 2001 | data.js SPINDLE |
| 屈曲旋转试验的转角扇形和「左转 / 右转 X°」是本页模型里寰椎相对枢椎的转角，不是患者数据 | Ishii 2004 | scene.js |
| 第四版：屈颈后寰枢每侧按少约 16% 计算，约 30°（36° × 0.837） | Takasaki 2011 | data.js RANGE、kinematics.js rotDeg |
| 第四版：屈曲旋转试验「阳性示例」受限侧停在约 25°，取颈源性头痛组受限侧均值。该数值是整个头颈的转角，模型扇形是寰枢转角，两者不能直接对照，证据里写明只作示意 | Hall 2010 | data.js RANGE、TOPICS |
| 第四版措辞：本体感觉结论改为「三种枕下肌里，头下斜肌的肌梭最密」（原文只有三个密度数字，不再概括为「密集」）；屈曲旋转试验「约 85% 判断正确」第四版曾提到要点，第五版按作者决定放回证据层；寰椎、枢椎拆成两条，要点只重组上面已核对的事实 | Kulkarni 2001；Hall 2010 | data.js TOPICS |
| 第四版：模型上的编号热点放在已量取的骨性标志、附着区中点或补画走行点上（见 data.js 各条目的 hot），只作定位，不代表新的解剖断言 | — | data.js TOPICS |
| 第五版：屈曲旋转试验扇形上的 30° 虚线取自 Hall 2010 的阳性界值，只作参照。该界值量的是整个头颈的转角，扇形是寰枢转角，两者不能直接对照（信息框证据里已写明）；「受限侧在右」是示例设定，字幕注明「示例」 | Hall 2010 | data.js RANGE.frtCutoff、scene.js |
| 2026-12-19 肌肉条目补要点：头后小直肌、头上斜肌只跨寰枕关节，仰头缩短、低头拉长，转头时长度几乎不变；头后大直肌、头下斜肌跨寰枢关节，向同侧转头缩短、对侧拉长；头下斜肌不跨寰枕关节，点头时长度不变。由起止点（上面各行）和关节活动度推出，本页模型的长度面板与之一致 | Ishii 2004（枕寰 1.7°、寰枢 36.2°）；Gray's 42 版、Last's 12 版（起止点） | data.js MUSCLES |
| 头后小直肌在头后大直肌内侧（部分在其深面），不参与围成枕下三角；三角三条边为头后大直肌、头上斜肌、头下斜肌 | Kenhub「Suboccipital triangle」；Loyola Lumen 解剖实习指导；Radiopaedia「Suboccipital muscle group」（另一篇 Radiopaedia 词条把小直肌列为边界，与多数来源及其自身不符，未采用） | data.js MUSCLES |
| 头下斜肌构成枕下三角外下边，枕大神经在它下方穿出、绕过上行 | 同上面「枕下三角」「枕大神经」两行（Lainé 2022） | data.js MUSCLES |
