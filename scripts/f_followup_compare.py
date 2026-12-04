"""Followup 1: deterministic check. Compare phase3/{pOff,pOff2,pOn}.json run by run. Signature = counts + changed + per-pair (a,b,outcome,after)."""
import json, sys
D = "artifacts/final-validation/phase3/"
L = lambda t: {k: v for k, v in json.load(open(D + t + ".json")).items() if not k.startswith("_")}
A, B, C = L(sys.argv[1]), L(sys.argv[2]), L(sys.argv[3])
def sig(d, level):
    if "error" in d: return "ERR"
    s = (tuple(sorted((d["counts"] or {}).items())), d["changed"])
    if level == "full": s += (tuple(sorted((r["a"], r["b"], r["outcome"], tuple(round(x, 3) for x in (r["after"] if isinstance(r["after"], list) else [r["after"]]))) for r in d["rows"])),)
    return s
for level in ("counts", "full"):
    rep = sum(sig(A[k], level) == sig(B[k], level) for k in A); on = sum(sig(A[k], level) == sig(C[k], level) for k in A)
    print(f"[{level}] off vs off-repeat identical: {rep}/{len(A)}   off vs realistic-on identical: {on}/{len(A)}")
def delta(X, Y): 
    ks = list(X); return (sum(abs((X[k]["counts"] or {}).get("unresolved", 0) - (Y[k]["counts"] or {}).get("unresolved", 0)) for k in ks) / len(ks), sum(abs(X[k]["changed"] - Y[k]["changed"]) for k in ks) / len(ks))
print("mean |d unresolved|, |d changed|: off-vs-repeat %.2f %.2f ; off-vs-on %.2f %.2f" % (*delta(A, B), *delta(A, C)))
for k in A:
    if sig(A[k], "counts") != sig(B[k], "counts"): print("repeat differs", k, A[k]["counts"], A[k]["changed"], "|", B[k]["counts"], B[k]["changed"])
for k in A:
    if sig(A[k], "counts") != sig(C[k], "counts"): print("on differs   ", k, A[k]["counts"], A[k]["changed"], "|", C[k]["counts"], C[k]["changed"])
