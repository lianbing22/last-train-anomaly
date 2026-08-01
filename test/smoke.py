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
        r = bossfight.fight(page, 3001, 1, strong, boss="monstro")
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

        # --- objective 房 L1 restorePower 完整流程（powerTerminal 充能→完成→anomaly -10）---
        page.evaluate("() => window.__game.start(20260730)")
        page.wait_for_timeout(200)
        lal0 = page.evaluate("() => window.__game.getAnomalyLevel()")
        page.evaluate("() => window.__game.warpToObjective('restorePower')")
        page.wait_for_timeout(250)
        g0 = page.evaluate("() => window.__game.getGoalState()")
        page.evaluate("""() => {
            window.__game.clearEnemies();
            const t = window.__game.raw.room.props.find(o => o.kind === 'powerTerminal');
            if (t) window.__game.teleport(t.x, t.y);  // 站到终端充能范围
        }""")
        page.wait_for_timeout(5500)  # OBJECTIVE_DEFS.powerTerminal.required = 4s
        g1 = page.evaluate("() => window.__game.getGoalState()")
        lal1 = page.evaluate("() => window.__game.getAnomalyLevel()")
        expected_lal = max(0, lal0 - 10)
        check("objective restorePower 流程(progress→done, anomaly -10)",
              g0 and g0["progress"] < 1 and g1 and g1["goalDone"]
              and g1["progress"] >= 1 and lal1 == expected_lal,
              f"progress {g0['progress'] if g0 else '?'}→{g1['progress'] if g1 else '?'}  "
              f"LAL {lal0}->{lal1}(exp {expected_lal})")

        # --- objective 房 defendTerminal 修复规则（kills→done；不再进入即完成）---
        page.evaluate("() => window.__game.start(20260802)")
        page.wait_for_timeout(200)
        lal_a = page.evaluate("() => window.__game.getAnomalyLevel()")
        page.evaluate("() => window.__game.warpToObjective('defendTerminal')")
        page.wait_for_timeout(300)
        # 关键回归点：进入 defend 房间不能在第一帧完成（曾因 timeLimit=0 即 done）
        g0d = page.evaluate("() => window.__game.getGoalState()")
        init_ok = (g0d and g0d["kind"] == "repairTerminal"
                   and g0d["goalDone"] is False and g0d["state"] == "active"
                   and g0d["kills"] == 0 and g0d["required"] == 8
                   and g0d["hp"] == g0d["maxHp"] == 20)
        check("defendTerminal 进入未立即完成(kills=0/8, hp=20)",
              init_ok,
              f"goalDone={g0d['goalDone'] if g0d else '?'} kills={g0d['kills'] if g0d else '?'} "
              f"required={g0d['required'] if g0d else '?'} hp={g0d['hp'] if g0d else '?'}")
        # 杀 8 个攻击者 → 应 goalDone=true（_registerDefendKill 触发）
        ksnap = page.evaluate("""() => {
            const g = window.__game.raw;
            const term = g.room.props.find(o => o.kind === 'repairTerminal');
            if (!term) return { ok: false, reason: 'no-term' };
            for (let i = 0; i < 10; i++) {
                const e = g.spawnEnemy('fly', term.x + 40, term.y + 40);
                e.targetTerminal = term;
                g.killEnemy(e);
            }
            return { ok: true };
        }""")
        page.wait_for_timeout(200)
        g1d = page.evaluate("() => window.__game.getGoalState()")
        lal_b = page.evaluate("() => window.__game.getAnomalyLevel()")
        check("defendTerminal kill-based completion(8 kills→done)",
              ksnap and ksnap["ok"] and g1d and g1d["goalDone"] is True
              and g1d["kills"] == 8 and g1d["state"] == "done"
              and lal_b == max(0, lal_a - 14),
              f"goalDone={g1d['goalDone'] if g1d else '?'} kills={g1d['kills'] if g1d else '?'} "
              f"state={g1d['state'] if g1d else '?'} LAL {lal_a}->{lal_b}(exp {max(0, lal_a - 14)})")

        # --- 完整单局真实推进（bot 真实玩，无 god，验证游戏循环不卡、状态合法）---
        page.evaluate("() => window.__game.start(5555)")
        page.wait_for_timeout(200)
        page.evaluate("() => window.__bot.start(20)")
        page.wait_for_timeout(20000)
        page.evaluate("() => window.__bot.stop()")
        snap = page.evaluate("() => window.__game.snapshot()")
        check("完整单局真实推进(bot, 无 god, 无死锁)",
              snap["state"] in ("playing", "dead", "win") and snap["elapsed"] > 15,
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
