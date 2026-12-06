"""Run the UNMODIFIED analysis_v32 / analysis_v33 on the RESCORED rows (EXPLORATORY-RESCORED, D27), all outputs under docs/final_eval_v4/data/rescored/. usage: an_rescored.py v32 [label=conf32] | v33"""
import sys, os, pathlib, runpy
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE)); import fliploader; fliploader.install()
V3 = HERE.parents[1] / "final_eval_v3"; sys.path.insert(0, str(V3 / "v3_2" / "code")); sys.path.insert(0, str(V3 / "code")); sys.path.insert(0, str(V3 / "v3_3" / "code"))
which = sys.argv[1]; RES = HERE.parent / "data" / "rescored"
import lib32
if which == "v32":
    root = RES / "v32root"; (root / "data").mkdir(parents=True, exist_ok=True)
    if not (root / "data" / "rows").exists(): os.symlink(RES / "v32" / "rows", root / "data" / "rows")
    lib32.D32 = root; label = sys.argv[2] if len(sys.argv) > 2 else "conf32"; sys.argv = ["analysis_v32.py", label, label]
    runpy.run_path(str(V3 / "v3_2" / "code" / "analysis_v32.py"), run_name="__main__")
else:
    import lib33
    root = RES / "v33root"; (root / "data").mkdir(parents=True, exist_ok=True)
    if not (root / "data" / "rows").exists(): os.symlink(RES / "v33" / "rows", root / "data" / "rows")
    lib33.D33 = root; os.environ["V33_OUT"] = str(RES / "v33_analysis"); sys.argv = ["analysis_v33.py", "conf33"]
    runpy.run_path(str(V3 / "v3_3" / "code" / "analysis_v33.py"), run_name="__main__")
