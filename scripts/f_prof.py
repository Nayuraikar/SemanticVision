"""Followup 1/4: where does per-frame CPU go in a scene (sim.step vs engine.frame vs render). Needs servers."""
import sys, json, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from f_pw import *
from f_phase2 import to_experience, settle
from playwright.sync_api import sync_playwright
sc = sys.argv[1] if len(sys.argv) > 1 else "hospital"
JS = """async () => { const sim = window.__sim, eng = window.__engine, T = {}; 
  const wrap = (o, n, tag) => { const f = o[n].bind(o); o[n] = (...a) => { const t = performance.now(); const r = f(...a); T[tag] = (T[tag]||0) + performance.now() - t; T[tag+'_n'] = (T[tag+'_n']||0)+1; return r; }; };
  wrap(sim, 'step', 'sim.step'); wrap(eng, 'frame', 'engine.frame'); wrap(window.__panels, 'render', 'panels.render');
  for (const k of ['draw','renderFrame','drawPanes']) if (typeof window.__panels[k] === 'function') wrap(window.__panels, k, 'panels.'+k);
  const f0 = window.__live.frames; await new Promise(r => setTimeout(r, 6000)); const n = window.__live.frames - f0; const o = { frames: n };
  for (const k in T) if (!k.endsWith('_n')) o[k + ' ms/frame'] = +(T[k] / n).toFixed(2); return o; }"""
with sync_playwright() as pw:
    ctx, page = launch(pw, "prof"); ctx.add_init_script("localStorage.setItem('sv.dev','1')"); page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
    set_observer_ui(page, "deutan", 0.7); page.evaluate("() => localStorage.setItem('sv.prefs', JSON.stringify({ realistic: false }))")
    open_scene(page, sc); to_experience(page); settle(page, .7)
    print(sc, page.evaluate(JS))
    cdp = ctx.new_cdp_session(page); cdp.send("Profiler.enable"); cdp.send("Profiler.start"); page.wait_for_timeout(6000)
    prof = cdp.send("Profiler.stop")["profile"]; nodes = {n["id"]: n for n in prof["nodes"]}; self_t = {}
    dts = prof["timeDeltas"]
    for sid, dt in zip(prof["samples"], dts): self_t[sid] = self_t.get(sid, 0) + dt
    agg = {}
    for i, t in self_t.items():
        cf = nodes[i]["callFrame"]; k = f'{cf["functionName"] or "(anon)"} {cf["url"].split("/")[-1].split("?")[0]}:{cf["lineNumber"]}'; agg[k] = agg.get(k, 0) + t
    par = {c: n["id"] for n in prof["nodes"] for c in n.get("children", [])}
    incl = {}
    for i, t in self_t.items():
        seen = set(); j = i
        while j is not None:
            cf = nodes[j]["callFrame"]; u = cf["url"].split("/")[-1].split("?")[0]
            if u.endswith((".ts", ".tsx")):
                k = f'{cf["functionName"] or "(anon)"} {u}:{cf["lineNumber"]}'
                if k not in seen: seen.add(k); incl[k] = incl.get(k, 0) + t
            j = par.get(j)
    print("INCLUSIVE (app code)")
    for k, v in sorted(incl.items(), key=lambda x: -x[1])[:16]: print(f"{v/1000:8.0f} ms  {k}")
    tot = sum(agg.values()); print("total ms", tot / 1000)
    for k, v in sorted(agg.items(), key=lambda x: -x[1])[:14]: print(f"{v/1000:8.0f} ms  {k}")
    ctx.close()
