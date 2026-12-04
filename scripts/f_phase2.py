"""Phase 2: typed values -> /profiles/manual -> top bar -> sim uniforms -> v2 corrector observer. Needs servers :8000 :5173.
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/f_phase2.py"""
import sys, json, time, itertools, hashlib
sys.path.insert(0, str(Path := __import__("pathlib").Path(__file__).resolve().parent))
import httpx, numpy as np, colour
from f_pw import *
from playwright.sync_api import sync_playwright
P2 = OUT / "phase2"; P2.mkdir(exist_ok=True)
TY = {"protan": "Protanomaly", "deutan": "Deuteranomaly", "tritan": "Tritanomaly"}
SEVS = [0, .25, .5, .75, 1.0]; KS = [0.5, 1.0, 3.0]
import math
CH = lambda sev: round(math.floor(sev * .5 / .05 + 1e-9) * .05, 2)   # other-channel intensity: half the severity, on the 0.05 grid
R = {"api": [], "bounds": [], "ui": [], "scene": [], "change": [], "shots": []}

def expect_M(kind, sev):
    return np.eye(3) if sev == 0 else colour.blindness.matrix_cvd_Machado2009(TY[kind], sev)

def api_part():
    c = httpx.Client(base_url=API, timeout=20)
    for kind, sev, k, ch in itertools.product(TY, SEVS, KS, (0, 1)):
        body = dict(kind=kind, severity=sev, k=k)
        if ch: body["channels"] = {o: CH(sev) for o in TY if o != kind}
        r = c.post("/profiles/manual", json=body); j = r.json()
        row = [x for x in c.get("/profiles").json() if x["id"] == j["id"]][0]
        ok = r.status_code == 201 and j["kind"] == kind and abs(j["severity"] - sev) < 1e-9 and row["kind"] == kind and abs(row["severity"] - sev) < 1e-9
        R["api"].append(dict(kind=kind, sev=sev, k=k, ch=ch, ok=ok, got=(j.get("kind"), j.get("severity")), listed=(row["kind"], row["severity"])))
    bad = [("severity -0.01", dict(kind="deutan", severity=-.01)), ("severity 1.01", dict(kind="deutan", severity=1.01)),
           ("severity 'abc'", dict(kind="deutan", severity="abc")), ("severity null", dict(kind="deutan", severity=None)),
           ("severity missing", dict(kind="deutan")), ("severity ''", dict(kind="deutan", severity="")),
           ("severity NaN-string", dict(kind="deutan", severity="nan")), ("kind ''", dict(kind="", severity=.5)),
           ("kind 'foo'", dict(kind="foo", severity=.5)), ("kind missing", dict(severity=.5)),
           ("k 0.4", dict(kind="deutan", severity=.5, k=.4)), ("k 3.1", dict(kind="deutan", severity=.5, k=3.1)),
           ("k 'x'", dict(kind="deutan", severity=.5, k="x")),
           ("channel == severity", dict(kind="deutan", severity=.5, channels={"protan": .5})),
           ("channel > severity", dict(kind="deutan", severity=.5, channels={"protan": .8})),
           ("channel own kind", dict(kind="deutan", severity=.5, channels={"deutan": .2})),
           ("channel 'x'", dict(kind="deutan", severity=.5, channels={"protan": "x"})),
           ("channel -0.1", dict(kind="deutan", severity=.5, channels={"protan": -.1})),
           ("channel unknown key", dict(kind="deutan", severity=.5, channels={"green": .1})),
           ("empty body", {})]
    for name, b in bad:
        r = c.post("/profiles/manual", json=b)
        d = r.json().get("detail") if r.headers.get("content-type", "").startswith("application/json") else r.text
        R["bounds"].append(dict(case=name, status=r.status_code, detail=d if isinstance(d, str) else [(".".join(map(str, x["loc"])), x["msg"]) for x in d]))
    r = c.post("/profiles/manual", content=b"not json", headers={"content-type": "application/json"})
    R["bounds"].append(dict(case="non-JSON body", status=r.status_code, detail=str(r.json())[:200]))
    for name, b in [("severity 0 ok", dict(kind="tritan", severity=0)), ("severity 1 ok", dict(kind="tritan", severity=1))]:
        R["bounds"].append(dict(case=name, status=c.post("/profiles/manual", json=b).status_code, detail="accepted"))

def label_ok(page, kind, sev):
    want = f"{kind} {sev:.2f}"
    try:
        page.wait_for_function("w => document.querySelector('[data-testid=active-observer]')?.innerText.includes(w)", arg=want, timeout=8000)
        return True, page.get_by_test_id("active-observer").inner_text()
    except Exception:
        return False, page.get_by_test_id("active-observer").inner_text()

def to_experience(page):
    while live(page)["step"] != "experience":
        before = live(page)["step"]
        page.get_by_test_id("next").click()
        page.wait_for_function("s => window.__live.step !== s", arg=before)

def settle(page, sev):
    if sev == 0: page.get_by_test_id("no-correction-chip").wait_for(timeout=60000)
    else: page.wait_for_function("() => window.__live.reply", timeout=240000, polling=500)
    page.wait_for_timeout(2500)

def sig(a): return hashlib.md5(np.asarray(a, np.uint8).tobytes()).hexdigest()[:8]

def ui_part(page):
    for kind, sev, k, ch in itertools.product(TY, SEVS, KS, (0, 1)):
        oid = set_observer_ui(page, kind, sev, k, {o: CH(sev) for o in TY if o != kind} if ch else None)
        ok, text = label_ok(page, kind, sev)
        pid = oid.split(":")[1]; s = httpx.get(f"{API}/profiles/{pid}").json()["summary"]
        stored = s["dominant"] == kind and abs(s["params"]["k"]["mean"] - k) < 1e-9 and abs(s["effective_severity"][list(TY).index(kind)] - sev) < 1e-9
        R["ui"].append(dict(kind=kind, sev=sev, k=k, ch=ch, label=text, label_ok=ok, stored_ok=stored))

def scene_part(page):
    for kind, sev in itertools.product(TY, SEVS):
        if sev == 0 and kind != "protan": kinds_skip = False
        set_observer_ui(page, kind, sev, 1.0, {o: CH(sev) for o in TY if o != kind})
        open_scene(page, "road"); st = live(page)
        M = np.array(st["cvd"]["M"]).reshape(3, 3); err = float(np.abs(M - expect_M(kind, sev)).max())
        to_experience(page); settle(page, sev); st = live(page)
        R["scene"].append(dict(kind=kind, sev=sev, observer=st["observer"], cvd_kind=st["cvd"]["kind"], cvd_sev=st["cvd"]["severity"], M_err=err,
                               path=st["path"], solved=bool(st["reply"]) or sev == 0, panes=len(st["panes"]),
                               observer_ok=st["observer"] == {"kind": kind, "severity": sev} and st["cvd"]["kind"] == list(TY).index(kind)))
        print("scene", kind, sev, R["scene"][-1]["observer_ok"], err, flush=True)

def change_part(page):
    def snap():
        A, B, C, D = pane_crops(page)          # one screenshot: all four panels show the same frame, so B-A and C-A cancel the scene motion
        return dict(B=(B - A).mean((0, 1)), C=(C - A).mean((0, 1)))
    dist = lambda x, y: float(np.abs(x - y).max())
    cases = [("control: same observer reopened", ("deutan", .7, 1.0, 0), ("deutan", .7, 1.0, 0)), ("severity .7->.4", ("deutan", .7, 1.0, 0), ("deutan", .4, 1.0, 0)), ("type deutan->protan", ("deutan", .7, 1.0, 0), ("protan", .7, 1.0, 0)),
             ("type deutan->tritan", ("deutan", .7, 1.0, 0), ("tritan", .7, 1.0, 0)),
             ("sensitivity 1->3", ("deutan", .7, 1.0, 0), ("deutan", .7, 3.0, 0)), ("channel off->on", ("deutan", .7, 1.0, 0), ("deutan", .7, 1.0, 1)),
             ("severity .7->0", ("deutan", .7, 1.0, 0), ("deutan", 0, 1.0, 0))]
    for name, a, b in cases:
        def apply(v): return set_observer_ui(page, v[0], v[1], v[2], {o: CH(v[1]) for o in TY if o != v[0]} if v[3] else None)
        apply(a); open_scene(page, "road"); to_experience(page); settle(page, a[1]); base = snap(); page.wait_for_timeout(1200); base2 = snap()
        floor = max(dist(base["B"], base2["B"]), dist(base["C"], base2["C"]))   # drift of the animated scene itself, 0-255 units
        thr = max(3 * floor, 0.75)
        t0 = time.time(); apply(b); open_scene(page, "road"); to_experience(page)
        got = None; bs = cs = 0.0
        while time.time() - t0 < (45 if not name.startswith(("sens", "chan")) else 14):
            cur = snap(); bs, cs = dist(cur["B"], base["B"]), dist(cur["C"], base["C"])
            if bs > thr and cs > thr: got = time.time() - t0; break
            page.wait_for_timeout(400)
        R["change"].append(dict(case=name, B_shift=round(bs, 2), C_shift=round(cs, 2), threshold=round(thr, 2), drift_floor=round(floor, 2), B_and_C_changed=got is not None, seconds_to_BC_change=got))
        print("change", R["change"][-1], flush=True)

def shots_part(page):
    for kind, sev in [("protan", .7), ("deutan", .7), ("tritan", .7), ("protan", 0)]:
        set_observer_ui(page, kind, sev, 1.0)
        for scene in SCENES:
            open_scene(page, scene); to_experience(page); settle(page, sev)
            f = P2 / f"{scene}_{kind}_{sev}.png"; page.screenshot(path=str(f)); st = live(page)
            R["shots"].append(dict(scene=scene, kind=kind, sev=sev, file=f.name, panes=len(st["panes"]), noCorr=sev == 0,
                                   B_neq_A=bool(np.abs(pane_crops(page)[0] - pane_crops(page)[1]).mean() > .5) if len(st["panes"]) == 4 else None))
            print("shot", f.name, len(st["panes"]), flush=True)

if __name__ == "__main__":
    which = sys.argv[1:] or ["api", "ui", "scene", "change", "shots"]
    if "api" in which: api_part(); print("api done", flush=True)
    with sync_playwright() as pw:
        ctx, page = launch(pw, "p2"); errs = []; page.on("pageerror", lambda e: errs.append(str(e)))
        page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
        for w, f in [("ui", ui_part), ("scene", scene_part), ("change", change_part), ("shots", shots_part)]:
            if w in which:
                try: f(page)
                except Exception as e: R.setdefault("errors", []).append(f"{w}: {str(e)[:400]}"); page.screenshot(path=str(P2 / f"error_{w}.png")); print("ERR", w, str(e)[:300])
        R["page_errors"] = errs[:10]; ctx.close()
    old = json.load(open(P2 / "results.json")) if (P2 / "results.json").exists() else {}
    for k, v in R.items():
        if v or k not in old: old[k] = v
    json.dump(old, open(P2 / "results.json", "w"), indent=1)
