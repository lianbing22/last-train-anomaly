#!/usr/bin/env python3
"""
Structural smoke test — 真实玩法驱动，禁止无敌模式作弊。

覆盖: 启动 / 章节结构 / 地牢生成 / 道具叠加 / 敌人真实存活运转 / Boss 生成运转
+ 代表性 Boss 真实 DPS 击杀 / objective 房流程 / 完整单局推进 / 死亡结算 DOM
/ Seed 复现深比 / 无 console 报错。

铁律: 不使用 god(true)/hurtEnemies 强制击杀证明可玩 —— Boss 击杀由 in-page bot
(window.__bot) 用真实 press/release/move 输入完成。失败时上传截图与结果证据。
"""
import os
import sys

from playwright.sync_api import sync_playwright

# 复用 bossfight.py 的真实战斗 fight() 与 loadout —— 同一输入面，不引入无敌。
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bossfight  # noqa: E402

URL = os.environ.get("TEST_URL", "http://localhost:5006/?mute")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOT = open(os.path.join(ROOT, "test", "bot.js")).read()

# Boss 真实击杀 budget 收紧到 25s（smoke 控时长；bossfight.py 本地跑用 70s）。
bossfight.GAME_BUDGET = 25.0

# 非玩家 boss 敌人（spawn-on-page 测试时排除，它们需独立 boss 房逻辑）
BOSSES = ['monstro', 'duke', 'larry', 'chub', 'gurdy', 'monstroII', 'mom',
          'scolex', 'momsHeart', 'hush', 'satan', 'isaacBoss', 'blueBaby', 'gateArray']

errors = []
results = []


def check(name, ok, detail=""):
    results.append((name, bool(ok), detail))
    print(f"  [{'PASS' if ok else 'FAIL'}] {name}" + (f"  -- {detail}" if detail else ""))
    return ok


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        page = browser.new_context(viewport={"width": 1000, "height": 640}).new_page()
        page.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        page.goto(URL)
        page.wait_for_timeout(800)
        page.add_script_tag(content=BOT)  # 注入真实玩法 bot，供 Boss 击杀 / 单局断言复用

        chapters = page.evaluate("() => window.__game.chapters")
        max_floor = page.evaluate("() => window.__game.maxFloor")
        item_ids = page.evaluate("() => window.__game.itemIds")
        enemy_types = page.evaluate("() => window.__game.enemyTypes_all")

        check("章节数 >= 10", max_floor >= 10, f"{max_floor} 层")
        check("章节表与 MAX_FLOOR 一致", len(chapters) == max_floor, str(len(chapters)))
        check("道具数量 >= 40", len(item_ids) >= 40, f"{len(item_ids)} 件")
        check("道具 id 无重复", len(set(item_ids)) == len(item_ids))
        boss_types = sorted({b for c in chapters for b in c["bosses"]})
        check("Boss 种类 >= 10", len(boss_types) >= 10, ", ".join(boss_types))
        check("敌人类型 >= 15", len(enemy_types) >= 15, f"{len(enemy_types)} 种")

        # --- 全楼层生成合法 ---
        page.evaluate("() => window.__game.start(20260730)")
        page.wait_for_timeout(300)
        bad_floors = []
        for lvl in range(1, max_floor + 1):
            page.evaluate(f"() => {{ window.__game.raw.bossesSeen = []; window.__game.raw.loadFloor({lvl}); }}")
            page.wait_for_timeout(120)
            snap = page.evaluate("() => window.__game.snapshot()")
            types = snap["floorPlan"]["types"]
            rooms = snap["floorPlan"]["rooms"]
            ok = (types.get("boss") == 1 and types.get("treasure") == 1
                  and 5 <= rooms <= 13 and types.get("shop", 0) <= 1)
            if not ok:
                bad_floors.append((lvl, rooms, types))
        check("全部楼层平面合法", not bad_floors, str(bad_floors[:3]))

        # --- 每个 Boss 生成/运转（无 god，仅验证 state machine 起得来）---
        broken = []
        for boss in boss_types:
            page.evaluate("() => window.__game.start(4242)")
            page.wait_for_timeout(120)
            page.evaluate(f"() => window.__game.warpToBoss('{boss}')")
            page.wait_for_timeout(1500)  # 让 AI 状态机自然循环，不开无敌
            snap = page.evaluate("() => window.__game.snapshot()")
            if not snap["boss"] or snap["boss"]["type"] != boss:
                broken.append((boss, "未生成/未运转"))
        check("每个 Boss 生成/运转(无 god)", not broken, str(broken))

        # --- 代表性 Boss 真实 DPS 击杀（in-page bot 真实输入，无 god/hurtEnemies）---
        # monstro 是最简 Boss，强 loadout + 25s budget 验证真实战斗可杀。
        kill_fail = []
        strong = ["sadOnion", "cricket", "maxHead", "steven", "innerEye",
                  "theBelt", "breakfast", "brotherBobby"]
        r = bossfight.fight(page, 3001, 1, strong, boss_type="monstro")
        if not r["killed"]:
            kill_fail.append(("monstro", r["bossHpLeft"], int(r["dpsFrac"] * 100)))
        check("代表性 Boss 真实 DPS 击杀(bot, 无 god)",
              not kill_fail, str(kill_fail))

        # --- 普通敌人真实存活运转（无 god；玩家移到角落避免干扰，敌人自然 tick）---
        page.evaluate("() => window.__game.start(777)")
        page.wait_for_timeout(150)
        page.evaluate("""() => {
            window.__game.clearEnemies();
            const t = window.__game.enemyTypes_all.filter(
                k => !['monstro','duke','larry','chub','gurdy','monstroII','mom',
                       'scolex','momsHeart','hush','satan','isaacBoss','blueBaby','gateArray'].includes(k));
            t.forEach((k, i) => window.__game.spawn(k, 150 + (i % 5) * 130, 150 + Math.floor(i / 5) * 120));
            window.__game.teleport(60, 60);  // 角落，远离敌人聚集点
        }""")
        page.wait_for_timeout(2500)
        alive = page.evaluate("() => window.__game.enemyCount")
        check("普通敌人真实存活运转(无 god)", alive >= 6, f"{alive} 个在场")

        # --- 道具全部叠加生效 ---
        page.evaluate("() => window.__game.start(999)")
        page.wait_for_timeout(150)
        for iid in item_ids:
            page.evaluate(f"() => window.__game.giveItem('{iid}')")
        page.wait_for_timeout(600)
        stats = page.evaluate("() => window.__game.stats")
        check(f"{len(item_ids)} 件道具可全部叠加生效",
              stats is not None and stats["damage"] > 0,
              f"damage={stats['damage']:.1f} fireRate={stats['fireRate']:.2f}")
        page.screenshot(path=os.path.join(ROOT, "screenshots", "smoke-allitems.png"))

        # === restorePower 全路径验证（T13-impl #d2a773f6，4 项）===
        # 调试接口仅用于"放置到目标房"（warpToObjective 调真实 enterRoom + _setupObjective）；
        # 充能/spawn/接触倒退全部走真实游戏代码路径（spawnEnemy → _updateObjective）。
        # 新机制：充能期间刷 shadowPassenger 干扰者（≤maxGuardians=3），玩家在终端
        # 范围内 progress 持续增长；干扰者接触终端让 progress 倒退 5%（无主动 fail）。

        # [1] 初始态：进入 restorePower 房不会首帧完成
        page.evaluate("() => window.__game.start(20260730)")
        page.wait_for_timeout(200)
        lal0 = page.evaluate("() => window.__game.getAnomalyLevel()")
        page.evaluate("() => window.__game.warpToObjective('restorePower')")
        page.wait_for_timeout(300)
        g0 = page.evaluate("() => window.__game.getGoalState()")
        init_ok = (g0 and g0["kind"] == "powerTerminal"
                   and g0["goalDone"] is False and g0["state"] == "active"
                   and g0["progress"] < 1)
        check("restore[1] 初始态: 进入不首帧完成(progress=0, state=active)",
              init_ok,
              f"progress={g0['progress'] if g0 else '?'}")

        # [2] 充能期间有干扰者压力但 progress 推进（战斗张力核心）
        page.evaluate("""() => {
            const t = window.__game.raw.room.props.find(o => o.kind === 'powerTerminal');
            if (t) window.__game.teleport(t.x, t.y);
        }""")
        page.wait_for_timeout(800)  # spawnCd=0.4 后首个干扰者刷出 + 充能 ~0.4s
        mid = page.evaluate("""() => {
            const g = window.__game.raw;
            const t = g.room.props.find(o => o.kind === 'powerTerminal');
            return { enemies: g.enemies.length, progress: t ? t.progress : -1 };
        }""")
        check("restore[2] 充能期间有干扰者压力(enemies>0)但 progress 推进",
              mid["enemies"] > 0 and mid["progress"] > 0.01,
              f"enemies={mid['enemies']} progress={mid['progress']:.3f}")

        # [3] 干扰者接触终端时 progress 倒退（无 fail — room 仍可推进到 done）
        # 玩家离开终端充能范围（near=false → progress 不再增长），干扰者贴终端
        # 至少触发一次 5% 倒退；这样净 progress 下降，证明接触惩罚生效。
        before = mid["progress"]
        page.evaluate("""() => {
            const g = window.__game.raw;
            const t = g.room.props.find(o => o.kind === 'powerTerminal');
            if (t) {
                // 玩家远离终端（>term.r+60=84 充能阈值），停止充能
                g.player.x = t.x - 220; g.player.y = t.y;
                g.player.vx = 0; g.player.vy = 0;
                // 干扰者贴到终端 + atkCd=0 立即触发倒退
                for (const e of g.enemies) { e.x = t.x; e.y = t.y; e.atkCd = 0; }
            }
        }""")
        page.wait_for_timeout(900)  # >1 个 METRO_TERM_ATK_CD(0.7)，至少一次倒退
        after = page.evaluate("""() => {
            const t = window.__game.raw.room.props.find(o => o.kind === 'powerTerminal');
            return t ? t.progress : -1;
        }""")
        check("restore[3] 干扰者接触终端时 progress 倒退(无 fail)",
              after < before and after >= 0,
              f"progress {before:.3f}->{after:.3f}")

        # [4] 清掉干扰者后, 4s 充满 progress=1, goalDone, anomaly -10
        # 玩家回到终端充能范围 + 反复 clearEnemies（防新刷干扰者打断），progress 累计到 1
        page.evaluate("""() => {
            const t = window.__game.raw.room.props.find(o => o.kind === 'powerTerminal');
            if (t) window.__game.teleport(t.x, t.y);
        }""")
        page.evaluate("() => window.__game.clearEnemies()")
        for _ in range(8):
            page.evaluate("() => window.__game.clearEnemies()")
            page.wait_for_timeout(600)
        g1 = page.evaluate("() => window.__game.getGoalState()")
        lal1 = page.evaluate("() => window.__game.getAnomalyLevel()")
        expected_lal = max(0, lal0 - 10)
        check("restore[4] 4s 充满 progress=1, goalDone, anomaly -10",
              g1 and g1["goalDone"] and g1["state"] == "done"
              and g1["progress"] >= 1 and lal1 == expected_lal,
              f"progress→{g1['progress'] if g1 else '?'} LAL {lal0}->{lal1}(exp {expected_lal})")


        # === defendTerminal 全路径验证（T6 #f5a24748，11 项 user 复核）===
        # 调试接口仅用于"放置到目标房"（warpToObjective 调真实 enterRoom + _setupObjective）；
        # 击杀/hp 削减/失败触发全部走真实游戏代码路径（spawnEnemy → killEnemy / _updateObjective）。

        # [1] 初始态：进入 defendTerminal 房间不会首帧完成
        page.evaluate("() => window.__game.start(20260802)")
        page.wait_for_timeout(200)
        lal_a = page.evaluate("() => window.__game.getAnomalyLevel()")
        page.evaluate("() => window.__game.warpToObjective('defendTerminal')")
        page.wait_for_timeout(300)
        g0d = page.evaluate("() => window.__game.getGoalState()")
        init_ok = (g0d and g0d["kind"] == "repairTerminal"
                   and g0d["goalDone"] is False and g0d["state"] == "active"
                   and g0d["kills"] == 0 and g0d["required"] == 8
                   and g0d["hp"] == g0d["maxHp"] == 20)
        check("defend[1] 初始态: 进入不首帧完成(kills=0/8, hp=20)",
              init_ok,
              f"goalDone={g0d['goalDone'] if g0d else '?'} kills={g0d['kills'] if g0d else '?'} "
              f"required={g0d['required'] if g0d else '?'} hp={g0d['hp'] if g0d else '?'}")

        # [2] 真实输入触达：page.keyboard 移动 (KeyD) + 射击 (ArrowUp) 改变游戏状态
        #     不依赖 spawnEnemy/killEnemy 调试接口，证明键盘 → 输入栈 → 玩家位移/tears 生成链路有效
        pos0 = page.evaluate("() => ({ x: window.__game.raw.player.x, y: window.__game.raw.player.y })")
        page.keyboard.down("KeyD")
        page.wait_for_timeout(250)
        page.keyboard.up("KeyD")
        page.keyboard.down("ArrowUp")
        page.wait_for_timeout(350)
        page.keyboard.up("ArrowUp")
        page.wait_for_timeout(150)
        pos1 = page.evaluate("() => ({ x: window.__game.raw.player.x, y: window.__game.raw.player.y })")
        tears_n = page.evaluate("() => window.__game.raw.tears.length")
        check("defend[2] 真实输入触达: KeyD 移动 + ArrowUp 射击生效",
              pos1["x"] > pos0["x"] and tears_n > 0,
              f"px {pos0['x']:.0f}->{pos1['x']:.0f} tears={tears_n}")

        # [3] 击杀选择性：普通 fly（无 targetTerminal）不计入 kills；带 target 的计入
        #     核实 _registerDefendKill 触发条件：e.targetTerminal 且 term.state==='active'
        sel = page.evaluate("""() => {
            const g = window.__game.raw;
            const term = g.room.props.find(o => o.kind === 'repairTerminal');
            if (!term) return { ok: false, reason: 'no-term' };
            // 普通 fly 不挂 targetTerminal —— killEnemy 不应触发 _registerDefendKill
            const civil = g.spawnEnemy('fly', term.x + 40, term.y + 40);
            g.killEnemy(civil);
            const killsAfterCivil = term.kills;
            // 挂 targetTerminal 的 attacker —— 应 +1
            const guard = g.spawnEnemy('fly', term.x + 40, term.y + 40);
            guard.targetTerminal = term;
            g.killEnemy(guard);
            return { ok: true, killsAfterCivil, killsAfterGuard: term.kills };
        }""")
        check("defend[3] 击杀选择性: 无 target 不计入, 带 target 计入",
              sel and sel["ok"] and sel["killsAfterCivil"] == 0 and sel["killsAfterGuard"] == 1,
              f"afterCivil={sel['killsAfterCivil'] if sel else '?'} "
              f"afterGuard={sel['killsAfterGuard'] if sel else '?'}")

        # [4] 跨房 kill 不串：切到 restorePower 房 spawn+killEnemy，回 defend 房 kills 仍是 1
        #     _registerDefendKill 检查 this.room.objective === defendTerminal；普通房不触发
        page.evaluate("() => window.__game.warpToObjective('restorePower')")
        page.wait_for_timeout(250)
        cross = page.evaluate("""() => {
            const g = window.__game.raw;
            for (let i = 0; i < 3; i++) {
                const e = g.spawnEnemy('fly', g.player.x + 30, g.player.y + 30);
                g.killEnemy(e);  // 普通 restorePower 房内击杀
            }
            return { ok: true, obj: g.room.objective };
        }""")
        page.evaluate("() => window.__game.warpToObjective('defendTerminal')")
        page.wait_for_timeout(300)
        g_back = page.evaluate("() => window.__game.getGoalState()")
        # warpToObjective 重置 room.goalDone=false + 新 term(kills=0)；重点核实跨房 kill 没把
        # 旧计数"串"进来——新 term.kills 应从 0 起算（无残留）。
        check("defend[4] 跨房 kill 不串: 重进 defend 房 kills 从 0 起算无残留",
              cross and cross["ok"] and cross["obj"] == "restorePower"
              and g_back and g_back["kills"] == 0 and g_back["required"] == 8,
              f"crossObj={cross['obj'] if cross else '?'} kills={g_back['kills'] if g_back else '?'}")

        # [10] 攻击者削终端 hp：spawn attacker 站在终端上，等 >METRO_TERM_ATK_CD(0.7s)，hp 减少
        atk = page.evaluate("""() => {
            const g = window.__game.raw;
            const term = g.room.props.find(o => o.kind === 'repairTerminal');
            if (!term) return { ok: false };
            // attacker 紧贴终端，挂 targetTerminal 走真实 AI + contact-damage tick
            const e = g.spawnEnemy('fly', term.x + term.r + 4, term.y);
            e.targetTerminal = term;
            return { ok: true, hp0: term.hp, maxHp: term.maxHp };
        }""")
        page.wait_for_timeout(1100)  # >1 个 METRO_TERM_ATK_CD 周期，contact 削至少 1 hp
        hp_after_tick = page.evaluate("() => { const t = window.__game.raw.room.props.find(o => o.kind === 'repairTerminal'); return t ? t.hp : -1; }")
        check("defend[10] 攻击者削终端 hp (METRO_TERM_ATK_CD=0.7 接触削血)",
              atk and atk["ok"] and hp_after_tick < atk["hp0"],
              f"hp {atk['hp0'] if atk else '?'}->{hp_after_tick} (maxHp={atk['maxHp'] if atk else '?'})")

        # [5] 成功路径：补足 kills 到 8 → goalDone=true (state=done) + LAL -14 + 房间解锁
        #     当前 hp 已被削，但只要 term.state 仍 active 就继续计 kills
        win_snap = page.evaluate("""() => {
            const g = window.__game.raw;
            const term = g.room.props.find(o => o.kind === 'repairTerminal');
            if (!term || term.state !== 'active') return { ok: false, reason: term ? term.state : 'no-term' };
            const need = (term.required || 8) - (term.kills || 0);
            for (let i = 0; i < need + 2; i++) {  // 多杀几只覆盖 hp 已削情况
                const e = g.spawnEnemy('fly', term.x + 40, term.y + 40);
                e.targetTerminal = term;
                g.killEnemy(e);
            }
            return { ok: true, kills: term.kills, state: term.state, cleared: g.room.cleared };
        }""")
        page.wait_for_timeout(200)
        g_win = page.evaluate("() => window.__game.getGoalState()")
        lal_win = page.evaluate("() => window.__game.getAnomalyLevel()")
        check("defend[5] 成功路径: 8 kills → done + LAL -14 + 房间解锁",
              win_snap and win_snap["ok"] and win_snap["kills"] == 8
              and g_win and g_win["goalDone"] is True and g_win["state"] == "done"
              and lal_win == max(0, lal_a - 14) and win_snap["cleared"] is True,
              f"kills={win_snap['kills'] if win_snap else '?'} state={g_win['state'] if g_win else '?'} "
              f"cleared={win_snap['cleared'] if win_snap else '?'} LAL {lal_a}->{lal_win}(exp {max(0, lal_a - 14)})")

        # [6][8] 失败路径：新 warp，term.hp 归零 → goalDone=true(state=failed) + LAL +12
        #        + 玩家 -1 心 + 房间仍解锁（不软锁，门能打开 = room.cleared=true）
        page.evaluate("() => window.__game.start(20260803)")
        page.wait_for_timeout(200)
        lal_b = page.evaluate("() => window.__game.getAnomalyLevel()")
        page.evaluate("() => window.__game.warpToObjective('defendTerminal')")
        page.wait_for_timeout(300)
        hp_before_fail = page.evaluate("() => window.__game.raw.player.hp")
        # 将玩家移到终端位置：takeDamage 击退向量 = norm(player-term) = (0,0) → vx=vy=0
        # 防止失败副作用把玩家推进下门道触发 TRANSITION（本断言只验失败逻辑，不验位移）
        page.evaluate("""() => {
            const g = window.__game.raw;
            const term = g.room.props.find(o => o.kind === 'repairTerminal');
            if (term) window.__game.teleport(term.x, term.y);  // 清速度 + 与终端重合 → 击退为零
        }""")
        fail_snap = page.evaluate("""() => {
            const g = window.__game.raw;
            const term = g.room.props.find(o => o.kind === 'repairTerminal');
            if (!term) return { ok: false };
            term.hp = 0;  // 直接归零，下一帧 _updateObjective 检测 hp<=0 → _completeObjective(false)
            return { ok: true };
        }""")
        page.wait_for_timeout(350)  # 等 update tick 走完失败副作用
        g_fail = page.evaluate("() => window.__game.getGoalState()")
        lal_fail = page.evaluate("() => window.__game.getAnomalyLevel()")
        hp_after_fail = page.evaluate("() => window.__game.raw.player.hp")
        room_cleared = page.evaluate("() => !!window.__game.raw.room.cleared")
        check("defend[6][8] 失败路径: hp 归零 → failed + LAL +12 + -1 心 + 房间解锁",
              fail_snap and fail_snap["ok"]
              and g_fail and g_fail["goalDone"] is True and g_fail["state"] == "failed"
              and lal_fail == min(100, lal_b + 12)
              and hp_after_fail == hp_before_fail - 1
              and room_cleared is True,
              f"state={g_fail['state'] if g_fail else '?'} LAL {lal_b}->{lal_fail}(exp {min(100, lal_b + 12)}) "
              f"hp {hp_before_fail}->{hp_after_fail} cleared={room_cleared}")

        # [9] 防软锁: failHeartCost 跳过已死玩家（player.dead=true 时不再 takeDamage）
        page.evaluate("() => window.__game.start(20260804)")
        page.wait_for_timeout(200)
        page.evaluate("() => window.__game.warpToObjective('defendTerminal')")
        page.wait_for_timeout(300)
        # 同 [6][8]：把玩家移到终端位置避免击退推门（已死本就不吃 takeDamage，但保险）
        page.evaluate("""() => {
            const g = window.__game.raw;
            const term = g.room.props.find(o => o.kind === 'repairTerminal');
            if (term) window.__game.teleport(term.x, term.y);
        }""")
        dead_snap = page.evaluate("""() => {
            const g = window.__game.raw;
            const term = g.room.props.find(o => o.kind === 'repairTerminal');
            if (!term) return { ok: false };
            g.player.hp = 1;
            g.player.dead = true;  // 已死，failHeartCost 应跳过 takeDamage
            term.hp = 0;
            return { ok: true, hp: g.player.hp };
        }""")
        page.wait_for_timeout(350)
        dead_after = page.evaluate("() => ({ hp: window.__game.raw.player.hp, dead: window.__game.raw.player.dead })")
        check("defend[9] 防软锁: 已死玩家 failHeartCost 跳过 takeDamage",
              dead_snap and dead_snap["ok"] and dead_after["hp"] == 1 and dead_after["dead"] is True,
              f"hp pre={dead_snap['hp'] if dead_snap else '?'} post={dead_after['hp']} dead={dead_after['dead']}")

        # [7] 重进/状态保护: _setupObjective 已有 terminal 时不再 push（active 状态不被重置）
        #     模拟"同房间再次 enterRoom"：直接二次调 _setupObjective(currentRoom)
        reprot = page.evaluate("""() => {
            const g = window.__game.raw;
            const room = g.room;
            const before = room.props.filter(o => o.kind === 'repairTerminal').length;
            const termBefore = room.props.find(o => o.kind === 'repairTerminal');
            g._setupObjective(room);  // 二次调用，has=true 应跳过 push
            const after = room.props.filter(o => o.kind === 'repairTerminal').length;
            const termAfter = room.props.find(o => o.kind === 'repairTerminal');
            return { before, after, sameRef: termBefore === termAfter, state: termAfter ? termAfter.state : null };
        }""")
        check("defend[7] 重进保护: _setupObjective 二次调用不重置已有 terminal",
              reprot and reprot["before"] == 1 and reprot["after"] == 1
              and reprot["sameRef"] is True,
              f"term count {reprot['before'] if reprot else '?'}->{reprot['after'] if reprot else '?'} "
              f"sameRef={reprot['sameRef'] if reprot else '?'}")

        # [11] UI 渲染: _renderDefendHud 是 Game 方法，active 房调用不抛错；goalDone 后跳过
        ui = page.evaluate("""() => {
            const g = window.__game.raw;
            const isFn = typeof g._renderDefendHud === 'function';
            // 当前 room 是上一步失败后的 defendTerminal（goalDone=true），应 return 早退
            let noThrowOnDone = true;
            try { g._renderDefendHud(g.ctx); } catch (e) { noThrowOnDone = false; }
            return { isFn, noThrowOnDone };
        }""")
        # 再 warp 一个 active 房，确认 active 时调用也不抛错
        page.evaluate("() => window.__game.warpToObjective('defendTerminal')")
        page.wait_for_timeout(300)
        ui_active = page.evaluate("""() => {
            const g = window.__game.raw;
            let ok = true;
            try { g._renderDefendHud(g.ctx); } catch (e) { ok = false; }
            return { ok, obj: g.room.objective, goalDone: g.room.goalDone };
        }""")
        page.screenshot(path=os.path.join(ROOT, "screenshots", "smoke-defendTerminal-hud.png"))
        check("defend[11] UI 渲染: _renderDefendHud 存在且 active/done 两态都不抛错",
              ui and ui["isFn"] and ui["noThrowOnDone"] and ui_active["ok"]
              and ui_active["obj"] == "defendTerminal",
              f"isFn={ui['isFn'] if ui else '?'} activeCall={ui_active['ok'] if ui_active else '?'}")

        # --- 完整单局真实推进（bot 真实玩，无 god，验证游戏循环不卡、状态合法）---
        # T16 (#933f4c8a): transition 是房间切换中的合法中间态，原断言把它误判为死锁。
        page.evaluate("() => window.__game.start(5555)")
        page.wait_for_timeout(200)
        page.evaluate("() => window.__bot.start(20)")
        page.wait_for_timeout(20000)
        page.evaluate("() => window.__bot.stop()")
        snap = page.evaluate("() => window.__game.snapshot()")
        check("完整单局真实推进(bot, 无 god, 无死锁)",
              snap["state"] in ("playing", "transition", "dead", "win") and snap["elapsed"] > 15,
              f"state={snap['state']} elapsed={snap['elapsed']} floor={snap['floor']}")

        # --- 死亡结算 DOM + 重开（触发真实 update DEAD 路径，非 god）---
        page.evaluate("() => window.__game.start(3333)")
        page.wait_for_timeout(250)
        page.evaluate("""() => {
            window.__game.raw.player.hp = 0;
            window.__game.raw.player.dead = true;  // 触发 game.update DEAD 分支
        }""")
        page.wait_for_timeout(900)  # 等 update tick → state DEAD → syncScreens show('dead')
        dead_vis = page.evaluate("""() =>
            !document.getElementById('screen-dead').classList.contains('hidden')""")
        stats_cells = page.evaluate("""() =>
            document.getElementById('dead-stats').children.length""")
        retry_exists = page.evaluate("""() =>
            !!document.getElementById('btn-retry')""")
        # 点 btn-retry 重开（main.js:204 click → startRun）
        page.evaluate("() => document.getElementById('btn-retry').click()")
        page.wait_for_timeout(500)
        state_after = page.evaluate("() => window.__game.snapshot()['state']")
        check("死亡结算 DOM + 重开",
              dead_vis and stats_cells > 0 and retry_exists and state_after == "playing",
              f"dead_screen={dead_vis} stats_cells={stats_cells} "
              f"retry={retry_exists} state_after={state_after}")

        # --- Seed 复现深比（同 seed 两次，地牢布局深相等）---
        def layout_json(seed):
            page.evaluate(f"() => window.__game.start({seed})")
            page.wait_for_timeout(200)
            return page.evaluate("() => JSON.stringify(window.__game.snapshot().floorPlan.layout)")
        a = layout_json(8888)
        b = layout_json(8888)
        check("Seed 复现深比(同 seed 地牢布局一致)", a == b, f"len={len(a)}")

        # --- 全程无 console 报错 ---
        check("无 console 报错", not errors, "; ".join(errors[:3]))
        browser.close()

    failed = [r for r in results if not r[1]]
    print(f"\n{len(results) - len(failed)}/{len(results)} passed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
