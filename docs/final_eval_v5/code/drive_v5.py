"""V5 orchestrator (sequential, one capture at a time, load gate before every heavy step, page/process timeout, retries, mask validation after every capture).
usage: drive_v5.py capture [--kinds protan,deutan --sevs 0.4,1.0 --scenes s01..s08] | score | tritan-capture | tritan-score
Logs: logs/status.log (one line / 15 min + events), logs/capture.jsonl (one record per capture attempt), logs/score_*.log."""
import sys, os, json, time, pathlib, subprocess, threading, argparse, urllib.request
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]; D5 = ROOT / "docs/final_eval_v5"; L = D5 / "logs"; PY = str(ROOT / ".venv/bin/python")
sys.path.insert(0, str(HERE)); import loadgate, valcap_v5 as vc
SCENES = [f"s{i:02d}" for i in range(1, 9)]; CAP_TIMEOUT = 1500; ATTEMPTS = 3
def say(msg):
    with open(L / "status.log", "a") as f: f.write(time.strftime("%H:%M:%S ") + msg + "\n")
def heartbeat(state, every=900):
    def run():
        while True:
            time.sleep(every); say(f"STATUS {state['what']} | done {state['done']}/{state['total']} | failed {len(state['failed'])} | load {os.getloadavg()[0]:.2f}")
    threading.Thread(target=run, daemon=True).start()
def gate_or_stop():
    ok, l = loadgate.wait(1.5, 600)
    if not ok:
        users = "\n".join(loadgate.cpu_users()); say(f"LOAD GATE FAILED (1-min load {l:.2f}); stopping. Top CPU users:\n{users}"); (L / "loadgate_fail.txt").write_text(users); sys.exit(3)
def up(url):
    try: urllib.request.urlopen(url, timeout=5); return True
    except Exception as e: return isinstance(e, urllib.error.HTTPError)
def cells(kinds, sevs, scenes):
    return [(s, k, float(v), var) for s in scenes for k in kinds for v in sevs for var in ("enhanced", "standard")]
def capture_one(scene, kind, sev, var, force=False):
    cmd = [PY, str(HERE / "capture_v5.py"), scene, kind, str(sev), var] + (["--force"] if force else []); t = time.time()
    try: r = subprocess.run(cmd, capture_output=True, text=True, timeout=CAP_TIMEOUT, cwd=ROOT); out = (r.stdout + r.stderr)[-600:]; ok = r.returncode == 0 and "ERR" not in r.stdout
    except subprocess.TimeoutExpired: out, ok = "TIMEOUT", False; subprocess.run(["pkill", "-f", f"capture_v5.py {scene} {kind}"])
    return ok, out.strip().replace("\n", " | "), time.time() - t
def do_capture(args):
    kinds, sevs = args.kinds.split(","), args.sevs.split(","); lst = cells(kinds, sevs, args.scenes.split(",")); state = dict(what="capture", done=0, total=len(lst), failed=[]); heartbeat(state)
    for scene, kind, sev, var in lst:
        if not (up("http://localhost:5173") and up("http://localhost:8000/")): say("SERVER DOWN (vite :5173 / profile_app :8000); stopping"); sys.exit(4)
        vf = vc.vfile(scene, kind, sev, var)
        if vf.exists() and json.load(open(vf))["passed"]: state["done"] += 1; continue
        good, why = False, ""
        for att in range(ATTEMPTS):
            gate_or_stop(); ok, out, dt = capture_one(scene, kind, sev, var, force=att > 0); reps = vc.validate_cell(scene, kind, sev, var) if ok else []
            valid = ok and all(r["pass"] for r in reps); why = out if not ok else "; ".join(sorted({x for r in reps for x in r.get("reasons", [])})) if not valid else ""
            rec = dict(scene=scene, kind=kind, sev=sev, variant=var, attempt=att, capture_ok=ok, valid=valid, why=why, secs=round(dt), utc=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()))
            with open(L / "capture.jsonl", "a") as f: f.write(json.dumps(rec) + "\n")
            say(f"{scene} {kind}{sev} {var} attempt {att} capture_ok={ok} valid={valid} {dt:.0f}s {why[:150]}")
            if valid: good = True; break
        state["done"] += 1
        if not good: state["failed"].append((scene, kind, sev, var, why)); say(f"FAILED (listed, scene incomplete): {scene} {kind}{sev} {var}: {why[:200]}")
    say(f"CAPTURE STAGE END failed={len(state['failed'])}: {state['failed']}"); (L / "capture_failed.json").write_text(json.dumps(state["failed"], indent=1))
def do_score(args):
    state = dict(what="score", done=0, total=len(args.scenes.split(",")), failed=[]); heartbeat(state)
    for scene in args.scenes.split(","):
        gate_or_stop(); cmd = [PY, str(HERE / "run_v5.py"), "--scenes", scene, "--kinds", args.kinds, "--sevs", args.sevs, "--tag", args.tag, "--workers", str(args.workers)]
        r = subprocess.run(cmd, capture_output=True, text=True, cwd=ROOT); (L / f"score_{args.tag}.log").open("a").write(f"== {scene}\n{r.stdout}\n{r.stderr[-1500:]}\n"); state["done"] += 1
        bad = [x for x in r.stdout.splitlines() if "GATE FAIL" in x]; say(f"scored {scene} rc={r.returncode} gate_fail={len(bad)}")
        if bad or r.returncode: state["failed"].append(scene)
    say(f"SCORE STAGE END not-scored/failed={state['failed']}")
if __name__ == "__main__":
    L.mkdir(parents=True, exist_ok=True); ap = argparse.ArgumentParser(); ap.add_argument("stage"); ap.add_argument("--kinds"); ap.add_argument("--sevs"); ap.add_argument("--scenes", default=",".join(SCENES)); ap.add_argument("--tag", default="conf5"); ap.add_argument("--workers", type=int, default=2); a = ap.parse_args()
    if a.stage.startswith("tritan"): a.kinds, a.sevs, a.tag = "tritan", "1.0", "tri5"
    a.kinds = a.kinds or "protan,deutan"; a.sevs = a.sevs or "0.4,1.0"
    (do_capture if a.stage.endswith("capture") else do_score)(a)
