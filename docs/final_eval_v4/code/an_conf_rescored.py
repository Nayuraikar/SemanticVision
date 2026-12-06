"""Run the v3 analysis_conf.py (H1-H8) UNMODIFIED except the data root, on rescored rows (tag conf). Output under data/rescored/v3root. usage: an_conf_rescored.py"""
import sys, os, pathlib
HERE = pathlib.Path(__file__).resolve().parent; RES = HERE.parent / "data" / "rescored"; root = RES / "v3root"; (root / "data").mkdir(parents=True, exist_ok=True)
if not (root / "data" / "rows").exists(): os.symlink(RES / "v3" / "rows", root / "data" / "rows")
src = (HERE.parents[1] / "final_eval_v3" / "code" / "analysis_conf.py").read_text(); old = 'D = R / "docs" / "final_eval_v3";'
assert old in src; src = src.replace(old, f'D = pathlib.Path({str(root)!r});')
g = {"__file__": str(HERE.parents[1] / "final_eval_v3" / "code" / "analysis_conf.py"), "__name__": "__main__"}; sys.argv = ["analysis_conf.py", "conf"]
exec(compile(src, "analysis_conf_rescored", "exec"), g)
