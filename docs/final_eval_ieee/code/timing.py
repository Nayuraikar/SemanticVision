"""Dedicated single-process timing of method calls on g28-g33, severity 1.0 (run on an otherwise idle machine; load recorded). 3 repeats, median. Output data/timing.csv, data/timing_env.json."""
import sys, json, time, platform, subprocess, pathlib, importlib, numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]; sys.path.insert(0, str(HERE))
import quick3_nanfix as Q
R33, cells, M, RE, B, b1, Obs, X = Q.R33, Q.cells, Q.M, Q.RE, Q.B, Q.b1, Q.Obs, Q.X
def med(fn, n=3):
    ts = []
    for _ in range(n): t = time.perf_counter(); fn(); ts.append(time.perf_counter() - t)
    return float(np.median(ts))
env = dict(platform=platform.platform(), machine=platform.machine(), python=sys.version.split()[0], load_before=subprocess.run(["uptime"], capture_output=True, text=True).stdout.strip(),
           cpu=subprocess.run(["sysctl", "-n", "machdep.cpu.brand_string"], capture_output=True, text=True).stdout.strip(), mem_bytes=subprocess.run(["sysctl", "-n", "hw.memsize"], capture_output=True, text=True).stdout.strip())
params = RE.load_best(); rows = []
for scene in ["g28", "g29", "g30", "g31", "g32", "g33"]:
    for kind in ("protan", "deutan", "tritan"):
        sev = 1.0; M1 = Obs("M1", kind, sev)
        for cam in sorted(c for c in cells.cams_of(scene) if c in cells.avail(scene, kind, sev, "enhanced") and c in cells.avail(scene, kind, sev, "standard")):
            E = cells.load(scene, kind, sev, "enhanced", cam); view = M.View(E); P = view.conf_pairs(RE.tri(kind, sev))[0]
            base = dict(scene=scene, kind=kind, cam=cam, n_vis=int(len(view.vis)), n_pairs=int(len(P)))
            if len(P) == 0: continue
            fn = {"B1": lambda: b1.run(view, M1, R33.PB1), "B6": lambda: importlib.import_module("methods.b6").run(view, M1, params["B6"]),
                  "KUHN08": lambda: B.kuhn08(view.medA, view.vis, kind, True), "MO10": lambda: B.mo10(view.A, kind, None, X.SEED, None), "DALT_ER": lambda: B.dalt_er(view.A, kind, sev)}
            for m, f in fn.items(): rows.append({**base, "method": m, "seconds": med(f)})
env["load_after"] = subprocess.run(["uptime"], capture_output=True, text=True).stdout.strip()
pd.DataFrame(rows).to_csv(HERE.parent / "data/timing.csv", index=False); json.dump(env, open(HERE.parent / "data/timing_env.json", "w"), indent=1); print(pd.DataFrame(rows).groupby("method").seconds.describe())
