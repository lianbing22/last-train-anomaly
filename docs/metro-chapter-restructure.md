# METRO-003 章节重构方案 — 12 层以撒 → 4 个地铁区域

> 类型：**先文档后码的设计方案**。本文件不改任何 `js/` 代码。
> 落码拆分到后续任务（CHAPTERS/THEMES/ENEMY_POOLS 改写、genFloorPlan 目标房扩展、smoke 同步）。
> 基线分支：`metro-main`（commit `6b4a5b1`，DEV-005 gateArray hp=1200 已落地）。
> 依赖：METRO-001（vslice）/ METRO-002（全局异常等级，待定）/ DEV-001~005（已落地的地铁实体与目标房）。
> 负责人：frontend-engineer。

---

## 0. 目标与硬边界

**目标**：把当前 `CHAPTERS`（12 个原作章节 + 1 个 transferStation）重构为 **4 个有差异的地铁区域**，让"地铁"成为单局的主体骨架，而非附加在第 12 层之后的彩蛋层。

**硬边界**（来自任务卡 + vslice §0）：

| 边界 | 说明 |
|---|---|
| 只产出本文档 | 不改 `js/`、`test/`、`art/` 任何代码。 |
| Seed 可复现性 | RNG 调用链（`game.js:57 seed+level*7919` → `dungeon.js:128 id*2654435761`）不动；只改 `CHAPTERS`/`ENEMY_POOLS`/`THEMES` 的**内容**，不改 RNG 调用顺序。 |
| 底层 key 不变 | 原作敌人/Boss 的代码 key（`gaper`/`fly`/`monstro`...）保持不变，只改**显示 label/name**。这样 `ENEMY_DEFS`/`pickBoss`/`spawnEnemyObj` 全部零改动。 |
| 不破坏 smoke | 必须保持 `test/smoke.py` 全绿；本文 §8 逐条核对，明确指出 1 处需同步更新（仅字符串，非逻辑）。 |
| 不动缩放公式主干 | `entities.js:2266` 的 `Math.pow(1.28, level-1)` 保留；如需区域难度差异，通过章节级 base-hp 乘子或 `noScale` 旁路实现，不改指数。 |

---

## 1. 区域定义（4 区域 × 单局 10 层）

> 区域数选 4（任务允许 3–5）。理由：4 区域可在单局 10 层内给到清晰的"教学 → 推进 → 高压 → 终局"节奏，且每个区域 2–3 层正好对齐原作 12 层的缩放跨度（详见 §6.3）。

| # | 区域 key | theme key | 显示 label | 楼层 | Boss（代码 key 不变） | 视觉主题（参考 style-bible） |
|---|---|---|---|---|---|---|
| 1 | `platform` | `platform` | **站台层** | 2 层（L1–L2，含教学） | `gateArray`（复用，`noScale:true`，hp=1200 静态） | 潮湿混凝土 + 黄色警示条 + 冷白荧光灯；最克制，作为教学底色。 |
| 2 | `tunnel` | `tunnel` | **封锁隧道** | 3 层（L3–L5） | `monstro`/`duke`/`chub` 换皮为「区间清障机」系列 | 锈蚀金属壁 + 漏水痕迹 + 暗橙应急灯；压迫感来自狭窄与锈蚀。 |
| 3 | `equipment` | `equipment` | **信号设备区** | 3 层（L6–L8） | `gurdy`/`larry`/`monstroII` 换皮为「过载配电柜」系列 | 线缆盘绕 + 电弧蓝光 + 异常紫光泄漏；中段引入异常视觉。 |
| 4 | `control` | `control` | **控制中心 / 末班幽灵列车** | 2 层（L9–L10，终局） | L9：`momsHeart`/`scolex` 换皮为「主控终端」；L10 最终 Boss：`gateArray` 二阶段（或 `hush` 换皮为「末班列车长」） | 深紫异常辉光 + 闪烁警示红 + 列车阴影剪影；异常等级拉满。 |

**单局总楼层 = 2+3+3+2 = 10 层**（落在任务要求的 8–12 区间，且 ≥ smoke 的 `max_floor >= 10` 下限）。

**每区域楼层数与房间数关系**：
- 现有 `genFloorPlan(level, rng)`（`dungeon.js:39`）按 `level` 线性放大房间数：`target = clamp(4 + round(level*0.78) + rng.int(0,1), 5, 13)`。
- 区域重构**不改 `genFloorPlan`**，房间数仍随 `level` 增长 → L1 约 5 房、L10 约 12 房，自然形成"越深入房间越多"的曲线。
- 任务卡所说"总单局 8–12 房间"按"楼层"理解；实际每层 5–13 房间不变（smoke 断言 `5 <= rooms <= 13` 仍绿）。

---

## 2. 命名映射（底层 key 不变，只改显示层）

### 2.1 章节概念映射（原作 → 地铁空间）

| 原作章节 key（代码不变） | 原作概念 | 地铁化 label（显示层） | 所属区域 |
|---|---|---|---|
| `basement` / `cellar` | 地下室 / 地窖 | **站台层 B1 / B2** | 区域 1 `platform` |
| `caves` / `catacombs` / `depths` | 洞穴 / 墓穴 / 深处 | **封锁隧道 T1 / T2 / T3** | 区域 2 `tunnel` |
| `necropolis` / `womb` / `utero` | 亡灵城 / 子宫 / 异位子宫 | **设备区 E1 / E2 / E3** | 区域 3 `equipment` |
| `bluewomb` / `sheol` | ??? / 冥殿 | **控制中心 C1 / 主控室 C2** | 区域 4 `control` |
| `cathedral` / `chest` | 圣堂 / 宝箱厅 | **末班站台 / 幽灵列车** | 区域 4 终局（合并到 L10） |
| `transferStation`（现 L13） | 零点换乘站 | 拆并入 `platform` 区域，不再单独成层 | 区域 1 |

> 原 12+1=13 个 `CHAPTERS` 条目**压缩合并为 10 条**（见 §6.1）。`cathedral`+`chest` 合并为终局 1 层，`transferStation` 并入区域 1。

### 2.2 敌人显示名映射（代码 key 不变）

> **关键约束**：`ENEMY_DEFS` 的 key（`gaper`/`fly`/...）完全不动，`pickEnemyTypes`（`dungeon.js:324`）/ `spawnEnemyObj`（`entities.js:2257`）/ smoke 的 boss 过滤列表（`smoke.py:91`）全部零改动。只新增一张「key → 中性地铁名」显示覆盖表（归后续 art-ui / gameplay 任务）。

| 代码 key（不变） | 原作概念 | 地铁化显示名 | 设计意图 |
|---|---|---|---|
| `gaper` | 无面人 | **滞留乘客** | 追踪型基础怪，区域 1 主力。 |
| `fly` | 苍蝇 | **信号碎片** | 低 hp 蜂群，全区域通用。 |
| `pooter` | 飞行脓胞 | **故障摄像头** | 远程飞行，区域 2+。 |
| `horf` | 吐肉怪 | **闸门哨兵** | 固定点位射手，区域 1–2。 |
| `hopper` | 跳跳怪 | **弹跳废铁** | 不规则移动，区域 2–3。 |
| `clotty` | 血块 | **漏液变压箱** | 血液 → 漏液，区域 2–4。 |
| `boomfly` | 爆炸苍蝇 | **冲程电瓶车** | 冲撞爆炸，区域 3–4。 |
| `globin` | 软泥怪 | **渗液堆** | 倒地复活，区域 3–4。 |
| `maw` | 血口 | **广播残骸** | 远程激光 → 声波，区域 3–4。 |
| `knight` | 骑士 | **装甲保安** | 高护甲冲撞，区域 4。 |
| `vis` | 视觉怪 | **高压电弧眼** | 激光重型，限 1/房（既有逻辑），区域 4。 |
| `shadowPassenger`（地铁） | 影子乘客 | **影子乘客**（保留） | 已是地铁名，无需改。 |
| `rogueSweeper`（地铁） | 失控清扫机 | **失控清扫机**（保留） | 已是地铁名。 |
| `signalNoise`（地铁） | 信号噪点 | **信号噪点**（保留） | 已是地铁名。 |
| `blackoutGuard`（地铁精英） | 断电守卫 | **断电守卫**（保留） | 已是地铁名，限 1/房。 |

**命名无原作识别度自检**：上述 11 个原作怪的新名均无"以撒/亚伯拉罕/血/肉/圣经典故"残留，全部为地铁/工业语义。✅

### 2.3 Boss 显示名映射（代码 key 不变）

| 代码 key（不变） | 原作概念 | 地铁化显示名 | 归属区域 |
|---|---|---|---|
| `monstro` | 巨口 | **区间夯土机** | 区域 2 |
| `duke` | 苍蝇公爵 | **虫害集线器** | 区域 2 |
| `larry` | 拉里 Jr | **管路爬行体** | 区域 2/3 |
| `chub` | 胖虫 | **阻塞列车段** | 区域 2 |
| `gurdy` | 格迪 | **过载配电柜** | 区域 3 |
| `monstroII` | 巨口 II | **双头夯土机** | 区域 3 |
| `mom` | 妈妈 | **主控广播塔** | 区域 3（备选） |
| `scolex` | 骨蛆 | **断电起搏器** | 区域 4 L9 |
| `momsHeart` | 妈心 | **中央供电机** | 区域 4 L9 |
| `hush` | 嘘 | **末班列车长** | 区域 4 L10（最终 Boss 候选 A） |
| `satan` | 撒旦 | **深井主宰** | 备选终局 |
| `isaacBoss` | 以撒 | **指挥官投影** | 备选终局 |
| `blueBaby` | 蓝婴 | **蓝屏残影** | 备选终局 |
| `gateArray`（地铁） | 闸机阵列 | **失控闸机阵列** | 区域 1 L2 + 区域 4 L10（最终 Boss 候选 B） |

> 最终 Boss 二选一（见 §6.4 决策点）：A) `hush` 换皮"末班列车长"；B) `gateArray` 复用为终局。建议 B（复用已落地的三阶段状态机，零新代码）。

---

## 3. 房间目标分布（restorePower / defendTerminal）

**现状**：`genFloorPlan`（`dungeon.js:39`）只产出 `start/boss/treasure/shop/normal` 五种房间类型；`objective` 类型分支（`dungeon.js:481-497`）已写好但**生成器从不 emit**，目前仅靠 `warpToObjective()` debug hook（`main.js:374`）触发。vslice §7.4 把 restorePower/defendTerminal 限定在 L13。

**重构规则**：每个区域至少 1 个目标房，而非只放最后。

| 区域 | 楼层 | 目标房种类 | 触发方式建议 |
|---|---|---|---|
| 1 站台层 | L1（教学） | `restorePower`（恢复供电）必出 1 个，作为"操作终端"教学 | 教学区固定，不走概率。 |
| 1 站台层 | L2 | 25% `restorePower`（沿用 vslice §5.3） | 沿用既有概率。 |
| 2 隧道 | L3–L5 | 每层 15% `restorePower` + 5% `defendTerminal` | 中段引入守护目标。 |
| 3 设备区 | L6–L8 | 每层 20% `restorePower` + 10% `defendTerminal`（L8 必出 1 个 `defendTerminal`） | 异常等级上升，守护目标加密。 |
| 4 控制中心 | L9 | 15% `defendTerminal` | 终局前最后的目标房。 |
| 4 末班列车 | L10 | 无目标房（纯 Boss 战） | 终局专注 Boss。 |

**落码接入点**（仅声明，不改码）：
- `genFloorPlan`（`dungeon.js:39`）需扩展：当楼层存在第 4 个 dead-end 时，按上表概率把一个 `normal` 房间升级为 `objective`，并在 `room.objectiveHint` 写入种类。
- `populateFloor` 的 `room.type === 'objective'` 分支（`dungeon.js:481`）已就绪，无需改。
- `OBJECTIVE_DEFS`（`entities.js:2234`）的阈值表（vslice §5.3）按区域难度微调充能时长/刷怪上限——属后续 balance 任务。

---

## 4. 单局流程

```
开始（标题页 → 教学）
   │
   ▼
区域 1：站台层（L1 教学 + L2，含 restorePower 教学）
   │  Boss: gateArray（L2 末，hp=1200 静态，noScale）
   ▼
区域 2：封锁隧道（L3–L5，每层概率目标房）
   │  Boss: 区间夯土机 / 虫害集线器 / 阻塞列车段（L5 末）
   ▼
区域 3：信号设备区（L6–L8，异常等级上升，L8 必出 defendTerminal）
   │  Boss: 过载配电柜 / 双头夯土机（L8 末）
   ▼
区域 4：控制中心 / 末班幽灵列车（L9 主控终端 → L10 最终 Boss）
   │  L9 Boss: 中央供电机 / 断电起搏器
   │  L10 最终 Boss: 失控闸机阵列（gateArray 二阶段）或 末班列车长（hush 换皮）
   ▼
结算（WIN 状态，沿用 game.js STATE.WIN）
```

**区域数量与单局时长关系**：
- 现有基线（vslice §4.1）：单层清图 + Boss 约 60–90s；12 层单局 ≈ 12–18 分钟。
- 重构后 10 层单局 ≈ 10–15 分钟。
- 每多 1 个区域（+2–3 层）约 +2–4 分钟；任务允许的 3–5 区域对应 8–20 分钟区间。
- **建议固定 4 区域 / 10 层**，单局 ~12 分钟，接近原作节奏。

---

## 5. 与全局异常等级（METRO-002）的配合

> METRO-002（全局异常等级）尚未交付设计文档；本节给出**耦合建议**供其采纳。

**核心规则**：异常等级（`game.lightsOutLevel`，`game.js:33`，0..1）随区域推进**自然上升**，不靠手动配置。

| 区域 | 楼层 | `lightsOutLevel` 建议值 | 视觉/玩法表现 |
|---|---|---|---|
| 1 站台层 | L1–L2 | 0.0（正常照明） | 纯教学，无异常。 |
| 2 隧道 | L3–L5 | 0.1 → 0.25（线性） | 偶发灯闪，无玩法惩罚。 |
| 3 设备区 | L6–L8 | 0.3 → 0.5 | 紫光泄漏开始影响可见度；`blackoutGuard` 关灯周期叠加全局昏暗。 |
| 4 控制中心 | L9–L10 | 0.6 → 0.8（终局） | 持续昏暗 + 警示红闪烁；最终 Boss 房 `lightsOutLevel` 暂时回降以突出 Boss 表现（可交由 gateArray 三阶段封锁接管光照）。 |

**耦合接入点**：
- `loadFloor(level)`（`game.js:55`）内，根据 `CHAPTERS[level-1]` 所属区域计算 `lightsOutLevel` 基线（仅改 `game.lightsOutLevel` 字段，不影响 `blackoutGuard` 自身的 6s 关灯技能）。
- 异常等级**只改光照视觉**，不锁门、不改可攻击性（沿用 vslice §3 防软锁原则）。

---

## 6. 代码接入点（精确到函数/数组名/行号）

> 本节为后续落码任务（METRO-004+）的施工蓝图。**本任务不执行任何改动。**

### 6.1 `CHAPTERS` 数组（`js/dungeon.js:21-36`）

**策略：替换条目**（非新增、非重构结构）。把现有 13 条改为 10 条，结构 `{ key, theme, label, bosses }` 不变。

```js
// 落码示例（本任务不写入文件，仅示意）：
const CHAPTERS = [
  // 区域 1：站台层（L1–L2）
  { key: 'platform',  theme: 'platform',  label: '站台层 B1',       bosses: ['gateArray'] },         // L1 教学层 Boss 仍用 gateArray（noScale）
  { key: 'platform',  theme: 'platform',  label: '站台层 B2',       bosses: ['gateArray'] },         // L2
  // 区域 2：封锁隧道（L3–L5）
  { key: 'tunnel',    theme: 'tunnel',    label: '封锁隧道 T1',     bosses: ['monstro', 'duke'] },
  { key: 'tunnel',    theme: 'tunnel',    label: '封锁隧道 T2',     bosses: ['larry', 'monstro'] },
  { key: 'tunnel',    theme: 'tunnel',    label: '封锁隧道 T3',     bosses: ['chub', 'duke'] },
  // 区域 3：信号设备区（L6–L8）
  { key: 'equipment', theme: 'equipment', label: '设备区 E1',       bosses: ['gurdy', 'larry'] },
  { key: 'equipment', theme: 'equipment', label: '设备区 E2',       bosses: ['monstroII', 'chub'] },
  { key: 'equipment', theme: 'equipment', label: '设备区 E3',       bosses: ['mom', 'gurdy'] },
  // 区域 4：控制中心 / 末班列车（L9–L10）
  { key: 'control',   theme: 'control',   label: '控制中心 C1',     bosses: ['momsHeart', 'scolex'] },
  { key: 'control',   theme: 'control',   label: '末班幽灵列车',    bosses: ['gateArray'] },         // L10 最终 Boss（候选 B）
];
```

**关键点**：
- 同一区域的多个楼层共享 `key`/`theme`，仅 `label` 递增（B1/B2、T1/T2/T3...）。这允许 `THEMES` 每区域只配一套调色板。
- `bosses` 数组引用的全是**已存在**的代码 key（含 `gateArray`），`pickBoss`（`dungeon.js:347`）零改动。
- `gateArray` 出现在 L1/L2/L10 三层 —— `noScale:true` 保证它在任何 level 都 hp=1200 静态（`entities.js:2266` 旁路已就位）。
- `CHAPTERS.length` 由 13 变 10 → `MAX_FLOOR` 自动变 10（见 §6.2）。

### 6.2 `MAX_FLOOR` 常量（`js/game.js:7`）

```js
const MAX_FLOOR = CHAPTERS.length;   // 自动 = 10，无需手改
```

**自动适配的下游**：
- HUD 显示「LEVEL X / 10」（`game.js:68`、`main.js:167`）—— 文案自动正确。
- 最终层判定 `floorIndex >= MAX_FLOOR`（`game.js:373`、`game.js:378-379`、`main.js:351`）—— L10 自动判为最终层。
- **`game.js:7` 本身零改动**。

### 6.3 楼层缩放公式（`js/entities.js:2266`）

```js
const scale = def.noScale ? 1 : (def.boss ? Math.pow(1.28, level - 1) : Math.pow(1.24, level - 1));
```

**保留不动**。理由与影响：
- 指数公式是**逐层**乘子，对任意 `level` 都成立。区域数变化不影响公式正确性。
- 影响是「同 level 下 hp 不变，但最深层从 L13 降到 L10」→ 终局 Boss 缩放倍数从 `1.28^12≈23.3×` 降到 `1.28^9≈9.17×`。
- **gateArray 不受影响**（`noScale:true`，恒 1200）。
- 其他终局 Boss（如 L10 用 `hush` 换皮）：原 L9 hush hp×1.28^8≈7.2×，现 L10 hush hp×1.28^9≈9.2× —— 反而略升，仍是 smoke 12000 瞬发可杀（hp 380×9.2≈3500 ≪ 12000）。✅
- 若后续 balance 发现区域 3–4 难度不足，**优先调 boss def 的 base hp 或加章节级乘子**，不动指数（沿用 vslice §0 "不动缩放公式" 约束）。

### 6.4 `ENEMY_POOLS` 数组（`js/dungeon.js:308-322`）

**策略：替换条目**，把 13 条池改为 10 条，对齐 `CHAPTERS` 的 10 层。每条仍是「该层敌人池」。

```js
// 落码示意（本任务不写入）：
const ENEMY_POOLS = [
  /*  1 站台 B1（教学）*/ ['gaper', 'gaper', 'fly', 'shadowPassenger'],
  /*  2 站台 B2        */ ['gaper', 'fly', 'horf', 'shadowPassenger', 'signalNoise'],
  /*  3 隧道 T1        */ ['gaper', 'horf', 'clotty', 'rogueSweeper', 'shadowPassenger'],
  /*  4 隧道 T2        */ ['horf', 'clotty', 'hopper', 'rogueSweeper', 'signalNoise'],
  /*  5 隧道 T3        */ ['clotty', 'hopper', 'boomfly', 'rogueSweeper', 'blackoutGuard', 'gaper'],
  /*  6 设备 E1        */ ['clotty', 'globin', 'maw', 'signalNoise', 'blackoutGuard'],
  /*  7 设备 E2        */ ['globin', 'maw', 'knight', 'boomfly', 'signalNoise'],
  /*  8 设备 E3        */ ['maw', 'knight', 'vis', 'globin', 'blackoutGuard', 'boomfly'],
  /*  9 控制 C1        */ ['knight', 'vis', 'maw', 'boomfly', 'globin', 'blackoutGuard'],
  /* 10 末班列车       */ ['vis', 'knight', 'maw', 'boomfly', 'globin', 'blackoutGuard'],
];
```

**关键点**：
- 全部引用既有 15 个敌人 key（11 原作 + 3 地铁普通 + 1 精英），`pickEnemyTypes`（`dungeon.js:324`）零改动。
- `vis`/`blackoutGuard` 的「限 1/房」逻辑（`dungeon.js:331-342`）沿用，无需改。
- 池内容变化 → 同 seed 下具体敌人组合改变，但** RNG 调用顺序不变**（`rng.pick(pool)` 调用次数与索引一致）→ Seed 可复现性保留（见 §9）。

### 6.5 `THEMES` 调色板（`js/art.js:19-104`）

**策略：新增 4 套**（`platform`/`tunnel`/`equipment`/`control`），删除/废弃原 12 套（或保留备用）。

- 现 `THEMES` 无 `transferStation`，`generateFloor`（`dungeon.js:506`）已对缺失 theme 回落 `necropolis` —— 不会崩溃。
- 落码时需补齐 4 套调色板（每套含 `floorA/floorB/grout/wallFace/wallTop/wallDark/grime/accent/fog/stain` 等字段，参考 `art.js:20-103`）。
- 视觉差异锚点（参考 style-bible 语义）：
  - `platform`：冷白荧光 + 潮湿混凝土（floorA 偏灰白 `#8a8a86`，accent 警示黄 `#e8c33a`）。
  - `tunnel`：锈蚀橙棕（floorA `#6e4a32`，accent 应急橙 `#c46a2a`，cobweb:true）。
  - `equipment`：电弧蓝 + 异常紫（floorA `#3a4458`，accent 电弧青 `#5ac8d8`，新增 `anomalyPurple:'#7a3a8a'` 字段）。
  - `control`：深紫 + 警示红（floorA `#2a1a3a`，accent 异常紫 `#9a4ac8`，glow 警示红 `#d92c2c`）。

### 6.6 目标房生成扩展（`js/dungeon.js:39` `genFloorPlan`）

**现状**：生成器只产 `start/boss/treasure/shop/normal`。**需扩展**（后续任务）：
- 在 dead-end 分配阶段（`dungeon.js:104-114`），当 `deadEnds.length >= 4` 且 `level` 命中 §3 概率时，把第 4 个 dead-end 标为 `type:'objective'`，并写 `room.objectiveHint`。
- 教学层 L1 强制 1 个 `restorePower` 目标房（不走概率）。
- `populateFloor` 的 `objective` 分支（`dungeon.js:481`）已就绪，无需改。

---

## 7. 测试断言影响分析（`test/smoke.py`，逐条核对）

> 基线：vslice §10.3 已确认当前 13 层 smoke 11/11 绿。本重构改为 10 层后的影响：

| smoke 断言（行号） | 重构后 | 结论 |
|---|---|---|
| `章节数 >= 10`（line 41） | `MAX_FLOOR = 10` | ✅ 10 ≥ 10，刚好满足，**不可再降至 9**。 |
| `章节表与 MAX_FLOOR 一致`（line 42） | `len(CHAPTERS)==10==MAX_FLOOR` | ✅ 自动一致（都派生自 `CHAPTERS.length`）。 |
| `道具数量 >= 40`（line 43） | 不动道具，65 件 | ✅ |
| `道具 id 无重复`（line 44） | 不动 | ✅ |
| `Boss 种类 >= 10`（line 46） | `CHAPTERS` 引用的 boss key 集合 = `{gateArray, monstro, duke, larry, chub, gurdy, monstroII, mom, momsHeart, scolex}` = **10 种** | ✅ 刚好 10 ≥ 10。**落码时必须保证 `bosses` 数组至少引用 10 个不同 key**；若精简到 <10 会触发此断言。 |
| `敌人类型 >= 15`（line 47） | `ENEMY_DEFS` 不动，仍 15 种（11+3+1） | ✅ 15 ≥ 15，刚好满足。 |
| `12 层楼层平面全部合法`（line 64，循环 `1..max_floor`） | 循环变 `1..10`，每层仍满足 `boss==1 & treasure==1 & 5<=rooms<=13 & shop<=1` | ✅ 逻辑绿。**但 check 名字符串「12 层」需同步改为「10 层」或「全部楼层」**（仅 `check()` 第 1 参数文案，非判定逻辑）—— **这是唯一需同步更新的断言**。 |
| 每 Boss 能生成/运转/被击杀（line 67–83） | boss_types 集合 10 种，全部已在 `ENEMY_DEFS` 中 | ✅（沿用 vslice §10.3 已验证的 gateArray + 既有 13 boss 子集） |
| 普通敌人同屏存活（line 86–96） | 普通敌人 key 不变 | ✅ |
| 所有道具可叠加（line 99–106） | 不动道具 | ✅ |
| `无 console 报错`（line 109） | 新 THEME 缺失会回落 necropolis（`dungeon.js:506`），不报错 | ✅（但建议落码时补齐 4 套 THEME 以去回落警告） |

**⚠ 同时建议（非阻塞）**：`smoke.py:91` 的 boss 过滤硬编码列表当前不含 `'gateArray'`。本重构 L1/L2/L10 三层 Boss 都是 `gateArray`，建议把 `'gateArray'` 加入该过滤列表，避免在「普通敌人同屏存活」测试里把 `gateArray` 当普通怪 spawn（虽然其 `boss:true` def 不会让测试崩溃，但语义不洁）。**非阻塞**，因当前 smoke 已绿。

**结论**：smoke 逻辑全绿；唯一需同步更新的是 `smoke.py:64` 的 check 名字符串（`12 层` → `10 层`/`全部楼层`），属文案订正。

---

## 8. Seed 可复现性

**保留**。重构对 RNG 链零影响：

1. `startRun(seed)`（`game.js:37`）→ `loadFloor(level)` 用 `(seed + level*7919)`（`game.js:57`）—— 不变。
2. `generateFloor`（`dungeon.js:502`）→ `makeRng(seed)` → `genFloorPlan` → `populateFloor`，RNG 调用顺序不变。
3. `pickEnemyTypes(level, rng, count)`（`dungeon.js:324`）按 `level-1` 索引 `ENEMY_POOLS` —— 索引规则不变，**池内容变了 → 同 seed 选出的敌人种类变，但选择过程仍确定**。
4. `pickBoss(chapter, rng, usedBosses)`（`dungeon.js:347`）—— 同理，boss 池变了 → 同 seed 选出的 Boss 变，仍确定。

**定义澄清**：「Seed 可复现」= 同一 seed + 同一代码版本 → 同一局。内容变了，旧 seed 的录像/快照**不**跨版本复现（预期行为，非 bug）。新版本内 seed 复现性 100% 保留。vslice §9 的代表性 seed（20260801/778899/31415）需在本重构落码后**重新标注基线 commit**。

---

## 9. 风险与决策点

| 风险 / 决策 | 说明 | 建议 |
|---|---|---|
| **D1 最终 Boss 选 hush 换皮 vs gateArray 复用** | hush 换皮需新 draw；gateArray 复用零新代码但 L1/L2/L10 三次出场可能审美重复。 | 建议 gateArray 复用（L1/L2 作教学小 Boss，L10 作最终 Boss 二阶段，换 `control` 主题调色板区分）。 |
| **D2 CHAPTERS 压缩到 10 是否过短** | 原 12 层单局 ~15 分钟 → 10 层 ~12 分钟。 | 可接受；若想延长，区域 2/3 各 +1 层 → 12 层（仍 ≥10，smoke 绿）。 |
| **R1 THEME 缺失回落** | 落码未补齐 4 套 THEME 前，`dungeon.js:506` 回落 necropolis，视觉错位但不崩。 | 落码任务必须同步补齐 4 套调色板。 |
| **R2 目标房生成器扩展** | §6.6 需改 `genFloorPlan`，触及核心生成算法。 | 单独拆任务（METRO-004），先用 `warpToObjective` debug hook 覆盖 QA，再正式接入生成器。 |
| **R3 异常等级耦合** | METRO-002 未交付，§5 耦合建议待其确认。 | 等 METRO-002 设计文档，本方案预留 `lightsOutLevel` 接口。 |
| **R4 bossfight.py CASES** | `test/bossfight.py` 的 CASES 含 `(3099, 13, 'gateArray')`，L13 不复存在。 | 落码时改为 `(3099, 10, 'gateArray')`（最终层 L10）。属同步更新，非本任务。 |

---

## 10. 后续落码任务拆分建议

| 任务 | 范围 | 依赖 |
|---|---|---|
| METRO-004a | 改写 `CHAPTERS`（10 条）+ `ENEMY_POOLS`（10 条）+ 同步 `smoke.py:64` 文案 | 本文档 |
| METRO-004b | 新增 4 套 `THEMES` 调色板（`art.js`） | METRO-004a |
| METRO-004c | 扩展 `genFloorPlan` 产出 `objective` 房间（§6.6） | METRO-004a |
| METRO-004d | 敌人/Boss 显示名覆盖表（key→中性地铁名） | METRO-004a，归 art-ui |
| METRO-005 | 与 METRO-002 异常等级耦合（§5） | METRO-002 交付 |

---

## 11. 验收自检

| 验收项（任务卡） | 自检 |
|---|---|
| 方案完整（6 设计要求全覆盖） | §1–§5 全覆盖 ✅ |
| 区域有明确差异 | 4 区域视觉/敌人/Boss/目标房分布差异明确（§1 表）✅ |
| 命名无原作识别度 | §2.2/§2.3 全部地铁化，无圣经典故残留 ✅ |
| 接入点精确到函数/数组名 | §6 全部标注 `文件:行号` + 函数名/数组名 ✅ |
| Seed 可复现 | §8 论证 RNG 链零影响 ✅ |
| 不破坏 smoke（或指明需更新项） | §7 逐条核对，仅 `smoke.py:64` 文案需更新 ✅ |
| 只产出本文档，不改代码 | 已遵守 ✅ |
