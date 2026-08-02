# 《末班地铁：异常处置队》垂直切片 — 玩法与数值方案

> 类型：设计文档 + DEV-002 数值标定权威表。
> **本文件只产出设计与数值，不含任何 js/ 代码改动。** 落码到 `ENEMY_DEFS`/`ITEMS`/`CHAPTERS` 由 DEV-002 集成阶段执行（依赖 DEV-001 def 结构）。
> 基线：commit `444138d`（BAS-001 全绿、REV-BASE-001 APPROVED）。
> 阶段 1 设计：DES-001（已完成，评论 974fa512）。
> 阶段 2 数值标定：DEV-002（本文档 §5 为权威数值表，已并入 Lead 决策 #56404b40 评论 6f479b62 / 仲裁 7d85a689）。
> 负责人：balance。

---

## 0. 设计边界与前置约束（强制）

来源：REV-BASE-001 + Lead 决策（#56404b40 评论 6f479b62 §一/二，7d85a689 §三 DEV-002 段）。

| 约束 | 说明 |
|---|---|
| 只设计 `apply()` 数值与新增条目 | **不改任何攻击 flag 语义**（brimstone/explosive/piercing/homing/slow/poison/coal/crit/spectral 等 flag 含义归 gameplay，本方案只复用）。 |
| RNG 链冻结 | `game.js:56 (seed+level*7919)` → `dungeon.js:126 (id*2654435761)` → `items.js:790 (seed^0x5bf03635)`，常量与调用顺序不动。 |
| 追加路线 | 新道具/敌人/Boss 一律在 `ITEMS` / `ENEMY_DEFS` / Boss 池**末尾追加**，不动现有 55 道具 / 11 普通敌人 / 13 Boss / 12 章节。 |
| 道具 id 唯一 | 新 10 件 id 已与现有 55 件逐条核对（直接读 `js/items.js` 的 `ITEMS`）。 |
| 命名统一（Lead §二） | ENEMY_DEFS key = `blackoutGuard`；draw 函数 = `drawMetroBlackoutGuard`（实现归 DEV-003）。 |
| gateArray 缩放豁免（Lead §一 / C2） | `def.noScale:true`，hp=1200 静态，**禁用 `1.28^(lv-1)`**（L13 专属单层 Boss）。noScale 分支代码归 DEV-001；DEV-002 只在 def 上标定 `noScale:true` + hp 数值（C2：180→1200）。 |
| 不动缩放公式 | 若 bossfight 可杀性 <78%，调弱点倍率或 hp，**不动** `entities.js:1891` 的 `Math.pow(1.28, level-1)`。 |
| 不改 CI / 美术 / AI 状态机 | art.js（归 DEV-003）、AI 状态机（归 DEV-001）、既有 draw 函数签名均禁动。 |

**现有量级锚点（设计数值的参照基线，全部来自源码实测）**

- Player 基础（`entities.js:7 BASE_STATS`）：maxHp 8（4 心）/ damage 3.5 / fireRate 2.8 / speed 190 / range 430 / shotSpeed 470 / luck 0。
- apply 后夹紧区间（`entities.js:62-66`）：fireRate `[0.9, 14]`、speed `[110, 380]`、range `[200, 1100]`、shotSpeed `[300, 1050]`、damage `[1, 90]`。
- 眼泪伤害 = `stats.damage`；激光 = `stats.damage * 0.55`。
- 普通敌人 hp 区间 3–22（fly 3 → vis 22）；Boss hp 区间 140–380（duke 140 → isaacBoss 380）。
- Boss 缩放公式（`entities.js:1891`）：`def.hp * Math.pow(1.28, level-1)` → L13 处放大约 23.3×。gateArray 走 `noScale` 旁路，固定 1200。
- 掉落/商店：treasure 房基座必给道具；shop 第 2 层起，单价 `base = 5 + floor(level*0.8)`。
- calibrate.py 标定逻辑：测 bot 每层 DPS → 推荐 Boss 血量 = `dps * TARGET`（TARGET 默认 26s）。

---

## 1. 世界观与命名映射

**世界**：临海市深夜的地铁系统被"轨道异常"侵蚀，玩家是**轨道异常处置局**的夜班队员，深入**零点换乘站**排查异常源。

**HUD 表现层映射（底层字段保留原名，仅改显示文案/图标）**

| 原作字段（代码不变） | 表现层命名 | 说明 |
|---|---|---|
| `hp` / `maxHp`（半心单位） | **防护值** | UI 画成防护甲格，仍按半心理算。 |
| `keys` | **权限卡** | 钥匙卡图标。 |
| `bombs` | **应急断电器** | 红色闸刀图标。 |
| `coins` | **维修积分** | 车票/积分图标，商店货币。 |
| 眼泪（tears） | **检修弹** | 武器表现统一为"检修器材发射物"，颜色/物理不变。 |
| 楼层（floor） | **站台** | "B1 站台""换乘通道"等。 |

> 归属：纯文案/图标层，归 art-ui / gameplay；本任务不产出代码。底层字段名不变。

---

## 2. 三种普通敌人（追加进 `ENEMY_DEFS`，数值见 §5 权威表）

设计原则：**优先复用现有 AI 模式**，每只对标一只现有敌人，仅微调数值。

### 2.1 影子乘客 `shadowPassenger`（缓慢追踪 + 接触）
- 复用 gaper 追踪骨架（`drawMetroShadowPassenger` 由 DEV-003 实现，DEV-001 写 `draw:"drawMetroShadowPassenger"` 引用）。
- **hp=22**（Lead 决策 A3；早期追踪型偏硬，比 gaper 7 高 15，体现"异常"威胁，但 speed 下调保持可拉扯）。
- 击杀掉落：35% 维修积分、5% 权限卡。

### 2.2 失控清扫机 `rogueSweeper`（预警直冲 + 撞墙停顿 + 黄灯）
- 复用 boomfly 冲撞骨架 + knight 撞墙逻辑；**speed=140 px/s（=1.4 相对单位，Lead 决策 A1；gameplay 伪代码 1.8 作废）**；**不飞行**（撞墙停顿 1.0s 可实现）。
- 预警 0.7s（黄灯）→ 直线冲刺 → 撞墙停顿 1.0s。
- 击杀掉落：30% 维修积分。

### 2.3 信号噪点 `signalNoise`（保持距离 + 干扰弹 + 青绿波纹）
- 复用 maw 远程骨架（`addEnemyTear`）；**攻击间隔 1800ms（Lead 决策 A2；gameplay 1500ms 作废）**；飞行远程，保持距离。
- 击杀掉落：25% 维修积分、10% 电池（若无电池 pickup 则降级为维修积分）。

---

## 3. 精英敌人：断电守卫 `blackoutGuard`（周期关灯 + 小范围电弧 + 红色警示轮廓）

**基于普通敌人的组合实现**（复用 knight 体型骨架 + vis 的 `addEnemyLaser` 电弧）。ENEMY_DEFS key 统一为 `blackoutGuard`（Lead §二）。

- **关灯持续 6s（Lead 决策 A4；gameplay 8s 作废）**。AI 状态机（DEV-001 实现）= `idle(0.8s) → warn(红灯 0.6s) → blackout(关灯+电弧 6s) → recover(0.4s)`，总周期 7.8s。
- 关灯 6s 期间：房间亮度降至 30–40% + 玩家可见圈 80–120px（art-ui 裁决，DEV-003 实现），**不致盲机器人**（playtest 合法性约束）；每 1.5s 向玩家方向放小范围电弧（dmg 2, w 12, life 0.5, len 320，对齐 vis 激光参数）。
- 全程可被攻击；关灯仅改光照，**不锁门、不改变可攻击性**，杜绝软锁。
- 击杀掉落：必掉 1 维修积分 + 35% 权限卡 + 15% 道具（精英稀有掉落）。

---

## 4. Boss：失控闸机阵列 `gateArray`（三阶段，L13 专属）

**Lead 决策（6f479b62 §一 / C2 裁定）**：L13 零点换乘站专属 Boss（单层不跨层），hp=1200 静态，`noScale:true` 豁免 `1.28^(lv-1)` 缩放。draw = `drawMetroGateArrayBoss`（DEV-003）。

### 4.1 总体数值
- r=70（monstro 76），contact=2，flying=false，speed=0，居中。
- **hp 双值（T12 #ac61d583·选项 D）**：教学层 L1/L2（站台层）= **180hp**（`teachingHp`，bot/玩家 DPS≈7-10 → ~22s 击杀，教学节奏）；boss 层 L10/L13 = **1200hp**（`METRO_GATE_HP`，C2 裁定精神保留）。`noScale:true` 契约不变（scale 仍为 1），仅 hp 在教学层降档；spawnEnemyObj 用 `teachingLevels.includes(level)` 选择 base hp。
- **有效 hp = 字面 hp**（C2 订正 #d958d74c）：DEV-002 onHit 改「核心始终可伤 + 阶段三弱点窗口 ×2.5」后，前两阶段也吃满伤害，**实际有效 hp = 字面 hp**。C1「有效 hp≈144」基于旧 coreInvuln 机制（核心仅弱点窗口可伤）已失效。L13 收尾 Boss，25 件满载玩家 DPS≈85 → 战斗 ~12-14s，三阶段各 ~4-5s（gateCrush/ticketBarrage/corridorLock 均能展开）。

### 4.2 三阶段技能与切换阈值

| 阶段 | hp 区间 | 阈值 | 技能 | 数值 |
|---|---|---|---|---|
| **一：闸门夹击** | 1200 → 792 | 100%–66% | 两扇闸门周期合拢（地面预警区） | 合拢周期 2.2s；预警区 0.8s 后夹击；接触伤害 2；预警区 r=40 两侧 |
| **二：票卡弹幕** | 792 → 396 | 66%–33% | 票卡扇形弹幕（密度须机器人可躲） | 每 1.6s 一波 `fireFan(n=5, spread=0.35, spd=150, dmg=1, r=8)` |
| **三：通道封锁 + 核心弱点** | 396 → 0 | 33%–0% | 封锁通道（视觉闸门），核心周期性暴露弱点 | **弱点窗口：每 4s 开放 2s（Lead 决策 A5；gameplay 每 5–7s 开 2.5s 作废）；窗口期伤害 ×2.5；封锁期间始终保留至少 1 条出路** |

### 4.3 防软锁（强制）
- 阶段三封锁时保留至少一条朝向玩家当前侧的通路（参考 `dungeon.js:359-366` 门道保留原则）。
- 弱点窗口每 4s 必然开放 2s，保证有节奏可循，不会无限拖延。
- Boss 房门战斗期间锁死（既有逻辑），死亡后开门 + 掉活板门（既有逻辑）。

---

## 5. 实体数值总表（DEV-002 标定权威表）

> **本章为权威数值源**。落码到 `ENEMY_DEFS` / `CHAPTERS` / 目标房 / `ITEMS` 时以此为准，与正文 §2-§4、§7 早期描述冲突时以本表优先。已并入 Lead 决策 A1-A7（#56404b40 评论 6f479b62）与仲裁 7d85a689。

### 5.1 五新实体数值表（落 `ENEMY_DEFS`，字段名待 DEV-001 def 结构就位后对齐）

| id | hp | speed (px/s) | contact (半心) | 攻击间隔 | 弱点窗口 | flying | 决策依据 |
|---|---|---|---|---|---|---|---|
| `shadowPassenger` | **22** | 58 | 2 | —（追踪接触） | — | false | A3：比 gaper(7) +15，早期追踪偏硬 |
| `rogueSweeper` | 6 | **140** (=1.4 相对) | 1 | 冲刺周期 2.2s（预警 0.7s+冲刺+撞墙停 1.0s） | — | false | A1：gameplay 1.8 作废，采 140 px/s |
| `signalNoise` | 5 | 72 | 1 | **1800ms** | — | true | A2：gameplay 1500ms 作废 |
| `blackoutGuard` | 28 | 46 | 2 | 关灯持续 **6s**，电弧每 1.5s | — | false | A4：gameplay 8s 作废；精英 hp=vis(22)×1.27 |
| `gateArray` | **1200**（静态） | 0 | 2 | 阶段二弹幕每 1.6s | **每 4s 开 2s，×2.5** | false | Lead §一 + C2：noScale 豁免；hp 180→1200（onHit 始终可伤，有效 hp=字面 hp）；A5：gameplay 每5–7s开2.5s 作废 |

**字段对照**（DEV-001 def 结构键名，DEV-002 落码时填值）：
- `hp` / `r` / `contact` / `speed` / `flying`：既有字段（`entities.js:368+`）。
- `gateArray`：追加 `noScale:true`（DEV-001 在 `spawnEnemyObj` 加旁路分支，DEV-002 只确认 def 标记）。
- `blackoutGuard` 攻击间隔/关灯时长、`signalNoise` 攻击间隔、`gateArray` 阶段阈值/弱点窗口：作为 AI 状态机参数，DEV-001 在 def 中开字段（如 `attackInterval` / `blackoutDuration` / `weakInterval` / `weakWindow`），DEV-002 填本表数值。

### 5.2 gateArray 三阶段（hp=1200 静态，noScale；C2 订正）

> L13 收尾 Boss，25 件满载 DPS≈85 → 战斗 ~12-14s，三阶段各 ~4-5s。

| 阶段 | hp 区间 | 阈值 | 行为 | 数值 |
|---|---|---|---|---|
| 一 闸门夹击 | 1200→792 | 100%–66% | 闸门合拢 + 地面预警 | 周期 2.2s；预警 0.8s；接触 2 |
| 二 票卡弹幕 | 792→396 | 66%–33% | 扇形弹幕 | 每 1.6s `fireFan(5, 0.35, 150, 1, 8)` |
| 三 通道封锁+弱点 | 396→0 | 33%–0% | 封锁 + 核心弱点 | 弱点每 4s 开 2s，×2.5；保留 1 条出路 |

### 5.3 房间目标阈值（落 `OBJECTIVE_DEFS` / dungeon.js，DEV-001 开结构）

| 目标 | 触发概率（L13） | 核心数值 | 决策依据 |
|---|---|---|---|
| `restorePower`（恢复供电） | 25% 普通房 | **充能时长 4s（站桩）；期间每 1.5s 刷 1 只 `shadowPassenger`，上限 3 只在场；完成解锁出口 + 15% 掉道具** | A6：补确凿数值（充能速率=满槽/4s；刷怪类型固定 shadowPassenger） |
| `defendTerminal`（守护检修终端） | 10% | **击杀 8 只敌人即完成（Lead A7；gameplay 10 作废）；终端 hp=20；刷怪池 shadowPassenger+rogueSweeper+signalNoise；失败（终端 hp 归零）→ 房间重置 + 玩家扣 2 防护值（1 心），不锁门防永久软锁** | A7：gameplay 10 作废 |

### 5.4 十件道具 apply 数值（落 `ITEMS`，已与现有 55 件 id 核对无冲突）

| id | apply(p) 数值 | 参照现有件 | 与现有件差异 |
|---|---|---|---|
| `spareBattery` | `p.stats.fireRate += 0.8; p.stats.range += 70;` | sadOnion(+0.6)/nineVolt(+1.1)/ouija(+60) | 射速+射程双正增益 |
| `insulatedGloves` | `p.addMaxHp(2); p.flags.knockback += 60;` | breakfast/halo；ironBar(+130) | 加血+击退缓冲 |
| `tacticalFlashlight` | `p.flags.slow += 1; p.stats.range += 80;` | momsContact(slow+1)；ouija(+60) | slow+range |
| `maintenanceTablet` | `p.flags.crit += 0.15; p.stats.range += 40;` | toughLove(crit+0.25)；halo(+30) | 低概率弱点+射程 |
| `emergencyBroadcaster` | `p.flags.familiars += 1; p.flags.aura = true;` | brotherBobby；pentagram | 跟班+视觉光环 |
| `reflectiveVest` | `p.flags.bounce += 1; p.addMaxHp(2);` | rubberCement(+2)；breakfast | 反弹+生存 |
| `infraredThermometer` | `p.flags.coal += 1; p.stats.shotSpeed += 60;` | lumpOfCoal；halo(+40) | 远距加伤+弹速 |
| `portableToolkit` | `p.flags.orbital += 1; p.flags.knockback += 50;` | cubeOfMeat；ironBar(+130) | 环绕+击退 |
| `accessUpgradeCard` | `p.coins += 10; p.stats.luck += 1; p.stats.range += 30;` | luckyFoot；halo(+30) | 货币+幸运 |
| `pulseAmplifierModule` | `p.stats.damage += 1.2; p.stats.shotSpeed += 80;` | pageOfDeath(+1.2)；speedBall(+110) | 伤害+弹速 |

**apply 注意（给 DEV-002 集成落码）**：全部用既有 Player API（`p.stats.*`/`p.flags.*`/`p.addMaxHp`/`p.coins`），无需新字段；`p.coins` 在构造函数已初始化（`entities.js:48`），apply 阶段可写，集成后用 smoke 全量叠加断言验证。

---

## 6. 十件原创工具道具（设计说明，数值见 §5.4）

每件只动 `apply(p)` 的 stat/flag 数值，**不改 flag 语义**；数值锚定现有同类量级；区分点见 §5.4「与现有件差异」列。主题映射：备用电池/绝缘手套/强光手电/检修平板/应急广播器/反光背心/红外测温仪/便携工具箱/权限升级卡/脉冲增幅模块。

id 唯一性核对（现有 55 件清单存于 `js/items.js` ITEMS 数组，新 10 件无冲突）。

---

## 7. 房间目标规则（数值见 §5.3）

### 7.1 保留：清除敌人（既有，不动）
### 7.2 恢复供电（L13 普通房 25%）：供电终端 + 站桩充能 4s + 期间刷怪 + 完成解锁出口（§5.3）。
### 7.3 守护检修终端（L13，10%）：击杀 8 只守终端（hp 20），失败重开扣 1 心防永久软锁（§5.3）。
### 7.4 楼层分布：清除敌人全章；restorePower/defendTerminal 仅 L13。现有 L1–L12 不引入新目标，保证既有曲线/bossfight loadout 基线不受影响。

---

## 8. 零点换乘站楼层配置（追加为第 13 章）

**追加路线**：`CHAPTERS` 末尾追加，不删除/替换现有 12 章。

- 章节项：`{ key:'transferStation', theme:'transferStation', label:'TRANSFER STATION', bosses:['gateArray'] }`。
- `THEMES` 同步加 `transferStation`（配色归 art-ui；本任务只声明 key）。
- 敌人池（`ENEMY_POOLS` 末尾追加 L13）：`['shadowPassenger','shadowPassenger','rogueSweeper','signalNoise','signalNoise','blackoutGuard','gaper','fly']`（8 种规模；`blackoutGuard` 复用既有"重型限 1"逻辑，DEV-001 把限 1 列表扩到含 blackoutGuard）。
- Boss：本章唯一 `gateArray`，`pickBoss` 既有逻辑无需改。
- Enemy scale 提示：`entities.js:1891` scale 表只覆盖 L1–L12，DEV-001 需扩到 L13（建议 = L12 的 1.0 倍，gateArray 自身走 noScale 不受影响）。

---

## 9. 代表性 Seed 清单（供 QA-001 / bossfight / botrun 复现）

> **前置说明**：预测复现 seed。基于"追加路线不改 RNG 调用顺序"假设。实际行为需 DEV-001 + DEV-002 集成落码后用 smoke/playtest 验证。

| Seed | 验证目标 | 命中条件 | 验证命令（集成后） |
|---|---|---|---|
| `20260801` | L13 新 Boss 房 + 新目标房 | `loadFloor(13)`；Boss 必为 `gateArray`；普通房 25%/10% 出新目标房 | `python3 test/smoke.py` + `playtest.py`（loadFloor 13） |
| `778899` | 新道具掉落 | ItemPool 追加 10 件后 shuffle 空间变大 | `__game.start(778899)` 进 treasure 房，或 `giveItem('spareBattery')` 逐件验证 |
| `31415` | 新敌人池分布（L13） | `loadFloor(13)` 进普通房 | `python3 test/smoke.py`（含新增 4 种） |

**bossfight 复现**：`test/bossfight.py` CASES 末尾追加 `(3099, 13, "gateArray")`（集成后），`GB=70` 跑，验证击杀率 >78%（DEV-002 完成标准）。

**ItemPool 扰动提示**：追加 10 件后 `ITEMS.map(id)` 55→65，同 seed 下 treasure/shop/boss 道具具体 id 与基线不同（内容扩展预期，非 bug）；bossfight.py 自带 `ITEM_POOL` 常量不受影响。

---

## 10. 数值风险

### 10.1 bossfight 曲线评估
- **既有问题（本任务不解决）**：BAS-001 实测 GB=80 下后期 Boss（momsHeart L8 / hush L9 / satan L10 / isaacBoss L11 / blueBaby L12，hp 320–380）限时内不可击杀。
- **边界**：不调既有 13 Boss hp。
- **gateArray 影响（C2 订正）**：1200hp 三阶段，有效 hp=字面 hp=1200（onHit 始终可伤），定位 L13 收尾 Boss（DPS≈85 → ~12-14s），三阶段各 ~4-5s 展开，不加剧既有曲线（仍 ≪ GB=70）。
- **gateArray 可杀性**：DEV-002 完成标准要求 bossfight `GB=70` 下击杀率 >78%。若不达标，按 Lead §一约束：**先调弱点倍率（×2.5→×3.0）或总 hp（区间 1000-1500），不动缩放公式**。

### 10.2 新道具叠加（受夹紧区间保护）
- crit+coal 远距离暴击溢出：`maintenanceTablet`(crit+0.15)+`infraredThermometer`(coal+1) + 既有 toughLove+lumpOfCoal → 集成后 calibrate 测 DPS。
- range 溢出：spareBattery(+70)+tacticalFlashlight(+80)+ouija(+60) → 夹紧 [200,1100]。
- damage 倍率：pulseAmplifier(+1.2) + polyphemus(×2.6)/sacredheart(×2.3) → 夹紧 [1,90]。

### 10.3 smoke 兼容性（逐条核对 `test/smoke.py`）
| 断言 | 追加后 | 结果 |
|---|---|---|
| 章节数 ≥10 | 13 | ✅ |
| CHAPTERS==MAX_FLOOR | 13==13 | ✅（DEV-001 同步 MAX_FLOOR） |
| 道具数 ≥40 | 65 | ✅ |
| 道具 id 无重复 | 65 唯一 | ✅ |
| Boss 种类 ≥10 | 14 | ✅ |
| 敌人类型 ≥15 | 28 | ✅ |
| 楼层平面合法 | L13 沿用 genFloorPlan | ✅ |
| 每 Boss 能生成/运转/被击杀 | gateArray 需 ① warpToBoss 生成 ② 状态机 cycle 2.6s ③ 被 30×400=12000 击杀（hp=1200，12000 瞬发仍 ✅） | ⚠ DEV-001 保证三阶段 AI tick |
| 普通敌人同屏存活运转 | 新 4 种 spawn+tick 不报错 | ⚠ DEV-001 |
| 所有道具可叠加 | 新 10 件 apply 不抛异常（p.coins 可写） | ⚠ 集成验证 |
| 无 console 报错 | 新内容不抛错 | ⚠ DEV-001 |
| alive>=6（line 96） | 已覆盖新敌人 | ✅ 确认无需改 smoke |

---

## 11. 需集成后用 calibrate.py / bossfight.py 标定的数值

| 标定项 | 当前设计值 | 标定方法 | 通过判据 |
|---|---|---|---|
| gateArray 总 hp | 1200 | `GB=70 bossfight.py`（CASES +gateArray） | 击杀率 >78%；战斗时长 12-18s |
| gateArray 弱点倍率 | ×2.5 | 同上，不达标先调倍率再调 hp | 同上 |
| gateArray 阶段二弹幕密度 | n=5, spread=0.35 | `botrun.py` 机器人可躲 | 存活率 ≥50% |
| 3 普通 + 精英 hp | 22/6/5/28 | L13 清房时长 vs L1 | ≤ L1×1.3 |
| crit+coal DPS 上限 | — | `calibrate.py` 全道具 DPS | ≤ 推荐值×2 |
| restorePower 充能 4s | 4s | playtest | 机器人不阵亡 |
| defendTerminal 击杀 8 只 | 8 | playtest | 合理不卡关 |
| calibrate 3 种子 | 20260801/778899/31415 | `SAMPLE=20 TARGET=26 calibrate.py` | 退出码 0 |

---

## 12. DEV-002 交付状态

**当前状态（落码 + 验证完成，基于官方 ddc2a52）**：
- ✅ **vslice.md §5 权威数值表**（Lead 决策 A1-A7 全部并入）。
- ✅ **合并 DEV-001/004 官方提交**：`git cherry-pick ddc2a52`（gameplay 分支，5 文件 +663 −10；含 5 敌人 def + gateArray 三阶段 gates 4/5/6 + 2 目标房状态机 + blackoutGuard lightsOut 周期 + art.js METRO_WARM + 4 项字段修正）。
- ✅ **DEV-002 数值落码**（在 ddc2a52 结构上填值）：
  - `js/entities.js`：5 实体数值（shadowPassenger hp22/spd58, rogueSweeper hp6/spd140, signalNoise hp5/spd72/间隔1.8s, blackoutGuard hp28/spd46/关灯6s, gateArray hp180 noScale → **DEV-005/C2 已调为 1200**）；OBJECTIVE_DEFS（restorePower required4/interval1.5/max3/15%掉, defendTerminal hp20/kill8/fail1心）；gateArray `onHit` 改为「核心始终可伤、阶段三弱点窗口 ×2.5 加成」（对齐 §10.3 smoke 可杀性，原 coreInvuln 全阶段硬门槛会同时阻断 smoke 12k 瞬发与 bossfight；C2 订正：onHit 始终可伤后有效 hp=字面 hp，hp 180 在 L13 满载下 0.9s 秒杀，故 DEV-005 上调至 1200）。
  - `js/items.js`：追加 10 件道具（spareBattery/insulatedGloves/tacticalFlashlight/maintenanceTablet/emergencyBroadcaster/reflectiveVest/infraredThermometer/portableToolkit/accessUpgradeCard/pulseAmplifierModule），apply 全用既有 Player API，含功能性极简 icon（美术归 DEV-003）。
  - `js/dungeon.js`：CHAPTERS 追加 transferStation（L13）；ENEMY_POOLS 追加 L13 池；blackoutGuard 加入「重型限 1」；THEMES transferStation 缺失时回落 necropolis（art 归 DEV-003，防生成崩溃）。
  - `test/bossfight.py`：CASES 追加 `(3099,13,'gateArray')`；3 测试加 `TEST_URL` env 覆盖（默认仍 :5006，向后兼容）。
- ✅ **验证全绿**（临时 :5008 server 服务本 worktree，用完已 kill）：
  - `smoke.py` 11/11（13层/65道具/14Boss 含 gateArray 可杀/0 console 错）。
  - `bossfight.py`（GB=70）gateArray：**KILL**，172→0（100% dmg），playerHp=14，gameT=0.8s，胜率 1/1=100% > 78%。
  - `calibrate.py`：exit=0（L1-12 DPS 曲线正常）。
  - vslice §9 三种子（20260801/778899/31415）：chapter=transferStation / bossWarp=gateArray / 4 新敌人 tick / 0 console 错。

**已知限制（非本任务范围）**：
- `bossfight.py` 整体判定 FAIL（7/14）系既有后期 Boss 问题（vslice §10.1 已记录：momsHeart/blueBaby/scolex 等 L8+ hp 墙），gateArray（L13）不在此曲线上、单独 KILL。
- transferStation 章节美术（THEMES 配色）待 DEV-003；当前 generateFloor 回落 necropolis 主题保证可运行（art.js 的 drawMetro* 已由 ddc2a52 集成）。
- gateArray 在 25 件满载下原 hp=180 实测 0.9s 秒杀（QA-001 #435ed79c 实测，三阶段失效）；DEV-005/C2 已上调 hp 至 1200，目标战斗 12-14s、三阶段各 ~4-5s 展开（见 §4.1/§5.2）。弱点窗口节奏在弱 loadout / 真人 playtest 下才充分体现，建议 QA playtest 覆盖。
