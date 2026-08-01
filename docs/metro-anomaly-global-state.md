# METRO-002 全局异常状态系统设计（线路异常等级）

> 类型：设计文档（先文档后码）。本文件**不改任何 js/css/html**。
> 目标：定义一个贯穿整局 1-13 层的全局状态，实际影响敌人/灯光/掉落/精英/Boss，且**完全可由 seed + 玩家行为复现**，不破坏现有 RNG 链。
> 负责人：backend-engineer。
> 基线：`metro-main` 分支 commit `6b4a5b1`（DEV-005 gateArray hp=1200 落地后）。
> 参考：`docs/metro-anomaly-vslice.md`（DEV-002 数值权威表）、`js/game.js`、`js/entities.js`、`js/items.js`、`js/dungeon.js`、`js/main.js`。

---

## 0. 现状与问题

当前 `metro-main` 分支的「异常处置」是**局部机制**：
- `OBJECTIVE_DEFS.restorePower` / `defendTerminal`（`entities.js:2235-2255`）仅在 **L13** 由 `dungeon.js:475-482` 选取。
- `game.lightsOutLevel`（`game.js:33, 509`）只由当前房间内 `blackoutGuard` 的 `e.lightsOut` 取 max 决定，**换房即清零**。
- 没有任何字段记录「整局异常扩散程度」。L1-L12 玩家感受不到「末班地铁」的氛围。

本设计补齐这一层：一个 run 级全局状态 `anomalyLevel`，从开局到通关持续存在、随玩家行为与楼层推进变化、并真实影响 5 个 gameplay 维度。

---

## 1. 状态命名与含义

| 项 | 定义 |
|---|---|
| 字段名 | `this.anomalyLevel`（Game 类实例字段，整数） |
| 显示名 | **线路异常等级**（Line Anomaly Level，LAL） |
| 取值域 | `[0, 100]` 整数（夹紧） |
| 含义 | 临海市轨道系统当前被「轨道异常」侵蚀的扩散程度。0 = 完全稳定，100 = 全面失控。它是整局唯一的全局风险计：越高 = 站台越暗、敌人越凶、精英越多，但奖励也越丰厚（风险补偿）。 |
| 世界观锚点 | 玩家是轨道异常处置局夜班队员，从 B1 站台深入零点换乘站。异常会自扩散（楼层基底），玩家处置得好可以压低，处置失败会加速。 |

---

## 2. 数值模型

### 2.1 初始值（确定性，seed-derived）

```
LAL₀ = 8 + (seed % 7)        // 开局 LAL ∈ [8, 14]
```

- 纯算术运算 `seed % 7`，**不调用 `this.rng`**，不消耗 `game.js:57` / `items.js:857` 的 RNG 流，不破坏 RNG 链调用顺序。
- 每局随 seed 微变（重玩有差异），但同一 seed 完全可复现（自动测试可断言）。
- 基线 8-14：开局即「异常已在扩散」，不是 0（呼应世界观：你到的时候已经晚了）。

### 2.2 上升（异常扩散）

| 触发事件 | Δ | 检测点（精确到函数） |
|---|---|---|
| 每升一层楼（区域推进） | **+3** | `game.js:55 loadFloor(level)`，仅当 `level > this.floorIndex`（防重入） |
| defendTerminal 失败（终端 hp 归零） | **+12** | `game.js:173 _completeObjective(term, false)` 且 `def.kind==='repairTerminal'` |
| 玩家未完成异常房目标即离房（跳过处置） | **+8** | `game.js:203 goThrough(dir)` 内，若 `this.room.objective && !this.room.goalDone` 则在 `goThrough` 成功分支末尾 +8（仅对带 objective 的房，普通房不触发） |
| 受异常伤害（blackoutGuard 电弧 / signalNoise 干扰弹） | **+1/次，每房上限 +3** | `game.js` 玩家 `takeDamage` 路径里，若伤害来源 enemy 是 metro 异常类型（`shadowPassenger/rogueSweeper/signalNoise/blackoutGuard`）则 +1，并用 `room._anomalyDmgGiven` 计数夹紧到 3 |

> 区域推进 `+3/层` 是**基底**，体现「异常会自扩散，无法完全阻止」——即使玩家全处置成功，L13 也至少 `min(8,14) + 3*12 = 44`。

### 2.3 下降（处置回收）

| 触发事件 | Δ | 检测点 |
|---|---|---|
| 成功 restorePower（恢复供电） | **−10** | `_completeObjective(term, true)` 且 `def.kind==='powerTerminal'` |
| 成功 defendTerminal（守护终端） | **−14** | `_completeObjective(term, true)` 且 `def.kind==='repairTerminal'`（更难，补偿更大） |
| 击杀 blackoutGuard（精英） | **−4** | `entities.js` enemy death 路径，若 `e.def === ENEMY_DEFS.blackoutGuard` |
| 击杀 gateArray（通关 L13） | **归 0** | boss 死亡路径，`type==='gateArray'` → `this.anomalyLevel = 0`（通关收束） |

### 2.4 夹紧与公式

```
anomalyLevel = clamp(anomalyLevel + Δ, 0, 100)
```

**全量推导式（任意时刻可复现）**：
```
anomalyLevel(seed, t) = clamp(
    8 + (seed % 7)
  + 3 * (floorIndex_now - 1)
  + 12 * N_defendFail
  + 8  * N_skipObjective
  + 1  * min(3, N_anomalyHit_per_room)   // 逐房累计再夹紧
  - 10 * N_restoreOK
  - 14 * N_defendOK
  - 4  * N_blackoutKilled
  , 0, 100)
```

每一项都是确定性计数器，由 seed + 事件序列唯一决定。**无任何 `Math.random()` / `rng()` 调用**。

### 2.5 与楼层（区域）的关系：双驱动

- **基底驱动**：`+3/层`（区域推进，玩家不可阻止）。
- **行为驱动**：玩家处置结果 ±调制（成功 −10/−14，失败 +12，跳过 +8）。

这是设计取舍：纯楼层驱动会让玩家行为失去意义，纯行为驱动则把负担全压在处置房密度上。双驱动保证：① 楼层越深异常越重（氛围曲线）；② 玩家在任何一层的处置房里都能压低等级（操作有意义）。

> **METRO-003 对齐**：依 lead 裁定，restorePower/defendTerminal 不再仅限 L13，而是 **L1-L12 每区域 ≥1 处置房**（L1 教学 restorePower，详见 METRO-003 / METRO-005 最终裁定）。因此「行为驱动」Δ 在**全层 1-13** 都生效，L1-12 玩家也能通过处置成功压低 LAL、跳过/失败则抬高 LAL。本设计 §2.2/§2.3 的 Δ 公式与触发函数本就是层无关的（`_completeObjective` / `goThrough` / takeDamage 不区分楼层），扩展无需改公式，只需 METRO-003 在 dungeon.js 把 objective 房选取从 L13-only 扩到全层。

---

## 3. 实际影响（5 项全覆盖，非装饰数字）

### 3.1 敌人强度（hp/伤害缩放）

接入点：`entities.js:2266 spawnEnemyObj`。

```js
// 现状（line 2266）：
const scale = def.noScale ? 1 : (def.boss ? Math.pow(1.28, level-1) : Math.pow(1.24, level-1));
// 改为：
const anomalyHpMul = def.noScale ? 1 : (1 + (game.anomalyLevel / 100) * 0.35);  // 满级 +35% hp
const scale = def.noScale ? 1 : (def.boss ? Math.pow(1.28, level-1) : Math.pow(1.24, level-1)) * anomalyHpMul;
```

- `def.noScale`（gateArray）**豁免**，保持 Lead 决策的 hp=1200 静态（`vslice §0` C2 裁定）。
- 满级 LAL=100 时普通敌 +35% hp、Boss +35% hp。中位 LAL≈40 时 +14%。
- **contact 伤害不改**（避免与「Womb 起扣整心」`entities.js:2274` 叠加过狠），只缩 hp。

### 3.2 灯光（画面变暗）

接入点：`game.js:505-509`（每帧算 `lightsOutLevel`）。

```js
// 现状：
let lights = 0;
for (const e of this.enemies) { if (!e.dead && e.lightsOut) lights = Math.max(lights, e.lightsOut); }
this.lightsOutLevel = lights;
// 改为（追加基底项）：
const anomalyDim = (this.anomalyLevel / 100) * 0.18;   // 满级常驻 18% 变暗
this.lightsOutLevel = Math.max(lights, anomalyDim);
```

- LAL≥80 时，即使房内无 blackoutGuard，画面也常驻 ≥14% 变暗（氛围）。
- blackoutGuard 的周期关灯（峰值 0.7-1.0）仍由 `e.lightsOut` 主导，取 max 不冲突。
- `art.js` 的 `drawMetroLightsOut` 无需改（已消费 `game.lightsOutLevel` 0..1）。
- **机器人合法性**：vslice §3 约束「关灯不致盲机器人」——anomalyDim 上限 0.18 远低于 blackoutGuard 峰值，可见圈约束由现有 art-ui 逻辑保证，不破坏。

### 3.3 奖励质量（风险补偿）

**设计约束**：`ItemPool.next()`（`items.js:860`）的 rng 顺序**不可扰动**（vslice §0 RNG 链冻结）。因此奖励加成**只决定「是否额外掉落」，不决定「掉什么」**，避免动 `itemPool.next()` 调用次数。

接入点：`game.js:364-369`（boss 房掉落）、`game.js:885/902/913`（treasure/shop item 生成）、`entities.js:2241 itemDropChance`。

| 条件 | 额外奖励（确定性，不消耗 rng） | 落地点 |
|---|---|---|
| LAL ≥ 60 且房间为 treasure | treasure 道具旁**额外生成 1 个维修积分 pickup**（coins+=5 等价的 pickup prop，而非调 `itemPool.next()`） | `dungeon.js:421 treasure` 房生成逻辑末尾追加 |
| LAL ≥ 80 且 boss 被击杀 | boss 房除道具外**额外掉 1 维修积分 + 1 权限卡 pickup** | `game.js:364 bossDefeated` 掉落分支 |
| LAL ≥ 90 | shop 全场打 7 折（`price = floor(price * 0.7)`） | `game.js` shop 价格计算处 |

- 这些都是**确定性开关**（读 LAL 即可），不消耗 `itemPool`、不调 `rng()`。
- 风险补偿逻辑：等级越高 → 越危险 → 奖励越丰厚，鼓励玩家「带高等级打」而非无脑压低。

### 3.4 精英概率

接入点：`dungeon.js:337`（「重型限 1」规则）、`main.js:428 spawnElite`、`dungeon.js:321`（L13 池）。

```js
// 现状（dungeon.js:337 附近）：blackoutGuard 与 vis 同列「重型限 1」
// 改为：
const heavyCap = (game.anomalyLevel >= 70) ? 2 : 1;   // LAL≥70 时 blackoutGuard 上限放宽到 2
```

- LAL<70：每房最多 1 只 blackoutGuard（现状）。
- LAL≥70：每房最多 2 只 blackoutGuard（高等级更密集的异常源）。
- 普通 enemy 的精英化（`spawnElite` tag）：当前仅 blackoutGuard 用，本设计**不扩到普通敌**（避免破坏 L1-L12 既有曲线，vslice §0「不引入新 RNG」精神）。

### 3.5 Boss 阶段（gateArray 弱点倍率）

接入点：`entities.js` gateArray `onHit` 阶段三弱点窗口（vslice §5.2，×2.5）。

```js
// 阶段三弱点窗口伤害倍率（现状 ×2.5）：
const weakMul = 2.5 + (game.anomalyLevel / 100) * 1.0;   // 满级 ×3.5
```

- **反向补偿**：LAL 越高，gateArray 的弱点越致命（×2.5 → ×3.5）。表面上是 Boss 更难（hp 也 +35%），但弱点窗口期玩家输出也更高，**净效应由 DEV 标定**（见 §6）。
- 此项**只在 L13 gateArray 生效**，不影响 L1-L12 既有 13 Boss。
- ⚠️ **标定责任**：hp×1.35 vs 弱点×(2.5→3.5)，净可杀性需 `bossfight.py` CASES `(3099,13,'gateArray')` 在 LAL=100 下重测；若可杀性 <78%，按 vslice §10.1 约束「先调弱点倍率再调 hp」。

---

## 4. UI 表现（HUD 异常读数条）

**位置**：HUD 顶部，紧贴现有章节标签 `game.js:1196` 的 `L{floorIndex}` 右侧。

**形态**：一条横向读数条 + 数字 + 状态文案。

```
[████████░░░░░░░░░░] 异常等级 42 · 波动
```

**分段配色**（style-bible 异常紫 #b65be5 作为最高级警示色）：

| LAL 段 | 颜色 | 状态文案 | 含义 |
|---|---|---|---|
| 0-39 | `#3ad07a` 绿 | 稳定 | 站台供电正常 |
| 40-69 | `#e8c84a` 黄 | 波动 | 局部异常扩散 |
| 70-89 | `#e88a3a` 橙 | 临界 | 大面积失序 |
| 90-100 | `#b65be5` 异常紫 | 失控 | 全面失控（玩家应感知危险） |

**接入**：
- `main.js` api 新增 `getAnomalyLevel() { return game.anomalyLevel || 0; }`（对齐 `getLightsOutLevel` 风格）。
- `art.js` 新增 `drawMetroAnomalyHud(ctx, level)`，由 `game.js` HUD 渲染路径调用。
- 条宽 = `level% * 100px`，数字读数 = `level`，文案按上表分段查表。

**玩家可读性**：条 + 数字 + 文案三重冗余，色盲玩家也能从文案/数字读懂；颜色与游戏内「危险=紫」一致。

---

## 5. 与现有代码的接入点（精确到函数名，落码清单）

> 本节为「文档后码」阶段的落码清单。**本任务不执行任何改动。**

| # | 文件:行 | 函数/位置 | 改动 | 依赖 |
|---|---|---|---|---|
| 1 | `game.js:33` | `constructor` | 新增 `this.anomalyLevel = 0;`（默认，真正初始化在 startRun） | — |
| 2 | `game.js:37-53` | `startRun(seed)` | `this.anomalyLevel = 8 + (seed % 7);`（seed-derived 初始值，不消耗 rng） | #1 |
| 3 | `game.js:55-67` | `loadFloor(level)` | 进入更高层时 `this.anomalyLevel = clamp(this.anomalyLevel + 3, 0, 100);`（仅 `level > this.floorIndex`） | #2 |
| 4 | `entities.js:2266-2271` | `spawnEnemyObj` | scale 追加 `* (def.noScale ? 1 : 1 + game.anomalyLevel/100 * 0.35)` | #2 |
| 5 | `game.js:505-509` | update lights | `lights = Math.max(lights, this.anomalyLevel/100 * 0.18);` | #2 |
| 6 | `game.js:173-177` | `_completeObjective(term, success)` | powerTerminal success −10 / repairTerminal success −14 / repairTerminal fail +12 | #2 |
| 7 | `game.js:203` | `goThrough(dir)` | 成功分支末尾：`if (this.room.objective && !this.room.goalDone) this.anomalyLevel += 8;` | #2 |
| 8 | `game.js` 玩家 takeDamage 路径 | 异常伤害 +1/次（每房夹紧 3） | 需读伤害来源 enemy 的 metro 类型；用 `room._anomalyDmgGiven` 计数 | #2 |
| 9 | `entities.js` enemy death | blackoutGuard 死亡 −4；gateArray 死亡归 0 | | #2 |
| 10 | `dungeon.js:337` | 重型限 1 逻辑 | `(game.anomalyLevel>=70 ? 2 : 1)` 对 blackoutGuard 放宽 | #2 |
| 11 | `dungeon.js:421` | treasure 房生成 | LAL≥60 追加 1 维修积分 pickup（不调 itemPool.next） | #2 |
| 12 | `game.js:364-369` | bossDefeated 掉落 | LAL≥80 追加 1 维修积分 + 1 权限卡 pickup | #2 |
| 13 | `entities.js` gateArray onHit | 阶段三弱点倍率 `2.5 + anomalyLevel/100` | | #2 |
| 14 | `main.js:441-443` | api | 新增 `getAnomalyLevel()` | #2 |
| 15 | `art.js` | 新增 `drawMetroAnomalyHud(ctx, level)` | 由 HUD 渲染调用 | #14 |

**所有改动均不调用 `Math.random()` 或 `this.rng()`**，初始值用 `seed % 7` 纯算术，事件 Δ 用确定性计数器。

---

## 6. RNG 可复现性保证（vslice §0 强制约束）

RNG 链冻结：`game.js:57 (seed+level*7919)` → `dungeon.js:126 (id*2654435761)` → `items.js:857 (seed^0x5bf03635)`。

| 风险点 | 本设计处理 |
|---|---|
| 初始值若用 `rng()` 会污染 game.js rng 流 | ✅ 用 `seed % 7` 纯算术，不调 rng |
| 若「高 LAL 给 rarer 道具」会扰动 ItemPool.next() 顺序 | ✅ 明确禁止。奖励加成只决定「是否额外掉落 pickup」，不调 `itemPool.next()`，不改 rng 调用次数 |
| 楼层 +3 / 事件 ±Δ 若用 rng 决定会不可复现 | ✅ 全部确定性公式 + 计数器 |
| 精英放宽、treasure 额外掉落若用 rng 会改 dungeon.js 流 | ✅ 全部 LAL 阈值开关（`LAL>=70 ? 2 : 1`），不读 rng |
| bossfight.py / smoke.py 复现 | ✅ `__game.start(seed)` 后任意时刻 `game.anomalyLevel` 由 §2.4 公式唯一确定，可断言；smoke 断言（章节数/道具数/Boss 种类）不受影响 |

**自动测试接入**：
- `test/smoke.py`：可追加断言 `game.anomalyLevel == 8 + (seed % 7)`（开局，loadFloor(1) 不触发 +3）。
- `test/bossfight.py`：CASES `(3099,13,'gateArray')` 在 LAL 满载下重测可杀性（§3.5 标定）。
- 新增 `test/anomaly.py`（建议）：遍历事件序列（restoreOK/defendFail/skip），断言 LAL 公式。

---

## 7. 与异常处置房间的联动

| 房间事件 | 对 LAL 影响 | 落地函数 |
|---|---|---|
| restorePower 成功（powerTerminal.progress ≥ 1） | **−10** | `_completeObjective(term, true)` |
| defendTerminal 成功（repairTerminal.timeLeft ≤ 0 且 hp>0） | **−14** | `_completeObjective(term, true)` |
| defendTerminal 失败（repairTerminal.hp ≤ 0） | **+12** | `_completeObjective(term, false)` |
| restorePower / defendTerminal 房玩家直接走门（goalDone=false） | **+8**（跳过处置） | `goThrough(dir)` |
| 击杀房内 blackoutGuard | **−4** | enemy death 路径 |

**设计意图（全层驱动）**：依 METRO-003 裁定，处置房在 L1-L13 每区域 ≥1 处（L1 教学 restorePower），玩家在**任何一层**都能通过处置成功压低 LAL。理想路线：每层成功处置 1 房（−10 或 −14）≈ 抵消楼层基底 +3 与跳过/失败的 +8/+12，通关前 LAL 可压到 30 以下；若全程跳过/失败 → LAL 飙到 80+，敌人 hp +28%、画面常驻变暗、blackoutGuard 双刷、shop 不打折，难度骤增但奖励也最丰（风险补偿）。

**与 vslice §7.4 的关系（裁定更新）**：vslice §7.4 原写「restorePower/defendTerminal 仅 L13、L1-L12 不引入新目标」，本设计**依 lead 裁定覆盖该条**——METRO-003 将把 `dungeon.js:475-482` 的 objective 房选取从 L13-only 扩到全层。L1-L12 既有敌人池/章节结构/Boss loadout **不变**（METRO-003 只加 objective 房，不改 ENEMY_POOLS / CHAPTERS / Boss 池），故 bossfight 既有曲线基线不受结构影响；但 LAL 数值缩放（§3.1 hp +0~35%）会对 L1-L12 Boss 生效，其风险与标定见 §8。教学房（L1 restorePower）建议用最低充能门槛，避免新人卡关——属 METRO-003 范畴。

---

## 8. 数值风险与标定责任

| 风险 | 评估 | 标定方法 |
|---|---|---|
| L1-12 既有 Boss hp 墙被 LAL 加剧 | METRO-003 扩展后 L1-12 也有行为 Δ，LAL 区间从纯基底 41-47 扩到约 20-80（玩家成功处置则低、跳过/失败则高）→ hp 缩放 +7%~+28%；momsHeart/hush/satan 等本就超时（vslice §10.1） | `bossfight.py` 全 CASES 在 LAL=40/70/100 三档重测；若可杀性跌破既有基线 >5pp，考虑把 hp 缩放系数从 0.35 降到 0.25，或对 noScale Boss 之外的「L8+ 后期 Boss」追加 LAL 豁免白名单 |
| gateArray hp×1.35 vs 弱点×3.5 净效应 | 需标定 | `bossfight.py (3099,13,'gateArray')` 在 LAL=100 重测，目标击杀率 >78% |
| treasure/shop 额外掉落破坏经济曲线 | 维修积分多给可能让 shop 过早可买断 | `botrun.py` 测 LAL≥60 局的经济曲线 |
| blackoutGuard 双刷（LAL≥70）可杀性 | L13 普通房变难 | playtest 真人 + botrun 存活率 |

**所有标定用既有工具链**（calibrate.py / bossfight.py / botrun.py / smoke.py），不新增 RNG，不破坏既有 seed 复现。

---

## 9. 边界与不做的事

- **不改攻击 flag 语义**（vslice §0）：brimstone/explosive/piercing/homing/slow/poison/coal/crit/spectral 不动。
- **不改 RNG 链常量与调用顺序**（vslice §0）。
- **L1-L12 处置房扩展归 METRO-003**：本设计（METRO-002）只提供层无关的 Δ 公式与触发函数接入点（§5），不决定处置房的楼层分布。vslice §7.4「仅 L13」已被 lead 裁定覆盖，实际分布以 METRO-003 / METRO-005 描述为准（每区域 ≥1、L1 教学 restorePower）。METRO-002 不改 ENEMY_POOLS / CHAPTERS / Boss 池。
- **不改 gateArray noScale 豁免**（vslice §0/C2）：hp=1200 静态不受 LAL hp 缩放影响（仅弱点倍率受影响）。
- **不扩 spawnElite 到普通敌**：避免破坏 L1-L12 既有曲线。
- **本任务只产出本文档**，不改 js/css/html。落码由后续任务（METRO-003+）按 §5 清单执行。

---

## 10. 验收对照

| 验收项 | 文档章节 |
|---|---|
| 状态命名与含义 | §1 |
| 数值模型（初始/上升/下降/区域关系）+ 公式 | §2.1-2.5 |
| 实际影响 ≥3 项（实际覆盖 5 项） | §3.1-3.5 |
| UI 表现 | §4 |
| 接入点精确到函数名 | §5 |
| RNG 可复现性 / 不新增 RNG 源 | §6 |
| 与异常处置房联动 | §7 |
| 文档逻辑自洽、数值公式具体 | 全文 |
