"""Summarise phase3 JSON (3c checks, 3d monotonicity, 3e unresolved). Usage: f_phase3_report.py TAG"""
import json, sys
R = json.load(open(f"artifacts/final-validation/phase3/{sys.argv[1]}.json")); R.pop("_page_errors", None)
SC = ["road", "industrial", "railway", "hospital"]; K = ["protan", "deutan", "tritan"]; S = [0, .25, .5, .75, 1.0]
def g(sc, k, s): return R.get(f"{sc}|{k if s else K[0]}|{s}")
print("errors:", [k for k, v in R.items() if "error" in v])
print("\nscene kind sev | key rows(non-clear)  robust cue unres model-dep unchecked | changed objs(moved) cues | D-A  C-B  | s0: C-B D-A")
for sc in SC:
    for k in K:
        for s in S:
            if s == 0 and k != K[0]: continue
            d = g(sc, k, s)
            if not d or "error" in d: print(sc, k, s, "MISSING/ERR"); continue
            c = d["counts"] or {}; x = d.get("extra", {})
            print(f"{sc:10s}{k:7s}{s:5} | n_rows={d['n_rows']:3d} key={d['n_key']:3d}  {c.get('robust','-'):>3} {c.get('cue','-'):>3} {c.get('unresolved','-'):>3} {c.get('model-dependent','-'):>3} {c.get('unchecked','-'):>3} | {d['changed']} ({d['moved']}) {d['cues']} | {x.get('D_vs_A_mean_abs',0):.2f} {x.get('C_vs_B_mean_abs',0):.2f} | s0 C-B {x.get('strength0',{}).get('C_vs_B',-1):.2f} D-A {x.get('strength0',{}).get('D_vs_A',-1):.2f} | s100 D-A {x.get('strength100',{}).get('D_vs_A',-1):.2f}")
print("\n3d monotonicity of confusable (non-clear key) pairs before correction: rows with before<threshold (outcome != clear)")
for sc in SC:
    for k in K:
        seq = [(s, sum(1 for r in g(sc, k, s)["rows"] if r["outcome"] != "clear")) for s in S[1:] if g(sc, k, s) and "error" not in g(sc, k, s)]
        bad = [(a, b) for a, b in zip(seq, seq[1:]) if b[1] < a[1]]
        print(sc, k, [n for _, n in seq], "VIOLATION" if bad else "ok", bad)
