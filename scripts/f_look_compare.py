"""Part 2 verify 2: corrector outputs original vs look (phase3/lkOrig.json vs lkLook.json). Honest per-run differences; nothing tuned."""
import json
D = "artifacts/final-validation/phase3/"
L = lambda t: {k: v for k, v in json.load(open(D + t + ".json")).items() if not k.startswith("_")}
A, B = L("lkOrig"), L("lkLook"); same = diff = 0; rows = []
for k in A:
    a, b = A[k], B.get(k)
    if "error" in a or not b or "error" in b: print("ERR", k); continue
    ra = {(r["a"], r["b"]): r["outcome"] for r in a["rows"]}; rb = {(r["a"], r["b"]): r["outcome"] for r in b["rows"]}
    both = set(ra) & set(rb); flips = sum(ra[p] != rb[p] for p in both)
    pa = {x["id"] for x in a["rendered"] if max(abs(u - w) for u, w in zip(x["before"], x["after"])) > 1e-3}; pb = {x["id"] for x in b["rendered"] if max(abs(u - w) for u, w in zip(x["before"], x["after"])) > 1e-3}
    ident = a["counts"] == b["counts"] and a["changed"] == b["changed"] and a["cues"] == b["cues"] and flips == 0 and len(ra) == len(rb)
    same += ident; diff += not ident
    rows.append((k, ident, a["counts"].get("unresolved"), b["counts"].get("unresolved"), a["changed"], b["changed"], a["cues"], b["cues"], len(ra), len(rb), flips, len(pa ^ pb)))
print("| run | identical | unresolved orig/look | changed objects orig/look | cues orig/look | pair rows orig/look | outcome flips (common pairs) | recoloured-object set differs |\n|---|---|---|---|---|---|---|---|")
for r in rows: print(f"| {r[0]} | {'yes' if r[1] else 'no'} | {r[2]} / {r[3]} | {r[4]} / {r[5]} | {r[6]} / {r[7]} | {r[8]} / {r[9]} | {r[10]} | {r[11]} |")
print(f"\nidentical (counts, changed, cues, every common pair outcome, same rows): {same}/{same + diff}")
