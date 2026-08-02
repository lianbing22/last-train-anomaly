#!/usr/bin/env python3
"""T7 (#2a82661e): 第一层真实闭环测试（禁作弊接口）。

验收:
1. 标题界面 page.click("#btn-start") 真实起步（UI 路径证明）
2. 全程不调 setRoom/setObjective/spawnItem/giveItem/debug_god（仅 press/release/move 真实输入面 + __game.start 从标题起步）
3. 真实打通 L1（清房→Boss房→击杀Boss）→ L2（floor=2）
4. defendTerminal 真实闭环（kills≥8 → goalDone）
5. restorePower 真实触发（4 充电点）或记录根因
6. 失败存 screenshots/realrun-l1-l2-*.png + test/last-results.json
7. 不可推进列 issue
"""
import os, sys, json, time, argparse
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOT = open(os.path.join(ROOT, "test", "bot.js")).read()
RESULTS = os.path.join(ROOT, "test", "last-results.json")
SHOT_DIR = os.path.join(ROOT, "screenshots")

URL = os.environ.get("T7_URL", "http://localhost:5006/?mute")
BUDGET = 150.0  # 单局秒


def snap(page):
    return page.evaluate("""() => {
        const g = window.__game, R = g.raw;
        const s = g.snapshot();
        const room = R.room;
        // objective 闭环检测（snapshot 未暴露，走 raw）
        s.objInfo = room ? {
            type: room.objective || null,
            goalDone: !!room.goalDone,
            termStates: (room.props||[]).filter(o=>!o.gone && (o.kind==='powerTerminal'||o.kind==='repairTerminal'))
                          .map(o=>({kind:o.kind, state:o.state||null, progress:o.progress||null, hp:o.hp||null})),
        } : null;
        s.unstuckCount = (window.__bot && window.__bot.log) ? window.__bot.log.filter(x=>x==='unstuck').length : 0;
        return s;
    }""")


def shot(page, tag):
    path = os.path.join(SHOT_DIR, f"realrun-l1-l2-{tag}.png")
    try: page.screenshot(path=path)
    except Exception: pass
    return path


def run_one(page, seed, log):
    """单 seed 真实闭环跑。返回结果 dict。"""
    page.evaluate(f"() => window.__game.start({seed})")  # = 点击 START 的程序化等价（TITLE→PLAY）
    page.wait_for_timeout(250)
    page.evaluate("() => { window.__bot.log = []; window.__bot.visits = {}; window.__bot.lastRoom = null; }")
    page.evaluate("() => window.__bot.start(30)")
    t0 = time.time()
    rec = {
        "seed": seed, "floor": 1, "state": "playing", "elapsed": 0,
        "bossKilled": False, "died": False, "reachedL2": False,
        "defendDone": 0, "restoreDone": 0, "defendSeen": 0, "restoreSeen": 0,
        "unstuck": 0, "err": None,
    }
    # objective 闭环边沿检测
    last_goalDone = {}
    try:
        while True:
            page.wait_for_timeout(200)
            s = snap(page)
            rec["elapsed"] = round(s["elapsed"], 1)
            rec["floor"] = s["floor"]
            rec["state"] = s["state"]
            rec["unstuck"] = s["unstuckCount"]
            # boss 击杀
            if s.get("stats", {}).get("bossesKilled", 0) > 0:
                rec["bossKilled"] = True
            if s["state"] == "dead":
                rec["died"] = True; break
            if s["state"] == "win":
                break
            if s["floor"] >= 2:
                rec["reachedL2"] = True; break
            # objective 闭环
            oi = s.get("objInfo")
            if oi and oi["type"]:
                key = oi["type"]
                if key == "defendTerminal":
                    rec["defendSeen"] = 1
                    if last_goalDone.get(key) is False and oi["goalDone"]:
                        rec["defendDone"] = 1
                elif key == "restorePower":
                    rec["restoreSeen"] = 1
                    if last_goalDone.get(key) is False and oi["goalDone"]:
                        rec["restoreDone"] = 1
                last_goalDone[key] = oi["goalDone"]
            if s["elapsed"] > BUDGET:
                rec["err"] = "budget"; break
            if time.time() - t0 > BUDGET * 3:
                rec["err"] = "wall_clock"; break
    finally:
        page.evaluate("() => window.__bot.stop()")
    rec["path"] = shot(page, f"seed{seed}-final")
    log.append(rec)
    return rec


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--seeds", default="1000,1308,4242,7777")
    ap.add_argument("--no-click-start", action="store_true", help="跳过 page.click 验证（调试）")
    args = ap.parse_args()
    seeds = [int(x) for x in args.seeds.split(",") if x.strip()]

    results = {"task": "T7-realrun-l1-l2", "ts": time.time(), "clickStartOK": False, "runs": [], "verdict": None,
               "issues": []}

    with sync_playwright() as pw:
        b = pw.chromium.launch(headless=True)
        ctx = b.new_context(viewport={"width": 900, "height": 540})
        page = ctx.new_page()
        page.goto(URL)
        page.wait_for_timeout(700)

        # 验收 1: 标题界面真实点击 START（UI 路径证明，仅第一次）
        if not args.no_click_start:
            page.screenshot(path=os.path.join(SHOT_DIR, "realrun-l1-l2-title.png"))
            page.click("#btn-start")
            page.wait_for_timeout(400)
            s = snap(page)
            results["clickStartOK"] = (s["state"] == "playing")
            results["clickStartSeed"] = s["seed"]
            results["clickStartFloor"] = s["floor"]
            # 点击启动的那一局也跑闭环（随机 seed），计入 runs
            if results["clickStartOK"]:
                page.add_script_tag(content=BOT)
                # 当前已在 playing（随机 seed），直接挂 bot 跑
                click_seed = s["seed"]
                # 复用 run_one 但不重新 start —— 单独内联
                page.evaluate("() => window.__bot.start(30)")
                t0 = time.time(); rec = {"seed": click_seed, "floor":1, "state":"playing", "elapsed":0,
                    "bossKilled":False,"died":False,"reachedL2":False,"defendDone":0,"restoreDone":0,
                    "defendSeen":0,"restoreSeen":0,"unstuck":0,"err":None,"clickStarted":True}
                last_goalDone = {}
                while True:
                    page.wait_for_timeout(200)
                    s2 = snap(page)
                    rec["elapsed"]=round(s2["elapsed"],1); rec["floor"]=s2["floor"]; rec["state"]=s2["state"]; rec["unstuck"]=s2["unstuckCount"]
                    if s2.get("stats",{}).get("bossesKilled",0)>0: rec["bossKilled"]=True
                    if s2["state"]=="dead": rec["died"]=True; break
                    if s2["state"]=="win": break
                    if s2["floor"]>=2: rec["reachedL2"]=True; break
                    oi=s2.get("objInfo")
                    if oi and oi["type"]:
                        k=oi["type"]
                        if k=="defendTerminal":
                            rec["defendSeen"]=1
                            if last_goalDone.get(k) is False and oi["goalDone"]: rec["defendDone"]=1
                        elif k=="restorePower":
                            rec["restoreSeen"]=1
                            if last_goalDone.get(k) is False and oi["goalDone"]: rec["restoreDone"]=1
                        last_goalDone[k]=oi["goalDone"]
                    if s2["elapsed"]>BUDGET: rec["err"]="budget"; break
                    if time.time()-t0>BUDGET*3: rec["err"]="wall_clock"; break
                page.evaluate("() => window.__bot.stop()")
                rec["path"]=shot(page,f"seed{click_seed}-click-final")
                results["runs"].append(rec)
        else:
            page.add_script_tag(content=BOT)

        # 固定 seed 多局
        for seed in seeds:
            r = run_one(page, seed, results["runs"])
            print(f"seed {seed}: floor={r['floor']} bossKilled={r['bossKilled']} reachedL2={r['reachedL2']} "
                  f"died={r['died']} defend={r['defendSeen']}/{r['defendDone']} restore={r['restoreSeen']}/{r['restoreDone']} "
                  f"unstuck={r['unstuck']} t={r['elapsed']}s err={r['err']}")

        b.close()

    # 判定
    any_l2 = any(r["reachedL2"] for r in results["runs"])
    any_boss = any(r["bossKilled"] for r in results["runs"])
    any_defend = any(r["defendDone"] for r in results["runs"])
    any_restore_seen = any(r["restoreSeen"] for r in results["runs"])
    any_restore_done = any(r["restoreDone"] for r in results["runs"])
    results["summary"] = {
        "clickStartOK": results["clickStartOK"],
        "anyReachedL2": any_l2, "anyBossKilled": any_boss,
        "anyDefendDone": any_defend,
        "restoreSeen": any_restore_seen, "restoreDone": any_restore_done,
    }
    issues = []
    if not results["clickStartOK"]: issues.append("验收1失败: page.click('#btn-start') 未进入 playing")
    if not any_l2: issues.append("验收3失败: 无 seed 真实到达 L2")
    if not any_defend: issues.append("验收4 L1 不适用: dungeon.js:127 L1 deterministic restorePower, defend 在 L8 强制 (lead 裁定 A d06ac28d)")
    if any_restore_seen and not any_restore_done:
        issues.append("验收5: restorePower 触发但未完成（需记录根因）")
    if not any_restore_seen:
        issues.append("验收5: restorePower 房未在本批 seed 出现（L1 deterministic，所有 seed 必触发 restore）")
    results["issues"] = issues
    results["verdict"] = "PASS" if (results["clickStartOK"] and any_l2 and any_boss) else "NEEDS_INVESTIGATION"
    if any_l2 and not any_boss:
        results["verdict"] = "PARTIALLY_VERIFIED"

    with open(RESULTS, "w") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    print(f"\n=== T7 verdict: {results['verdict']} ===")
    print(f"summary: {results['summary']}")
    for iss in issues: print(f"  ISSUE: {iss}")


if __name__ == "__main__":
    main()
