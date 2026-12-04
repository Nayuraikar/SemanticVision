import json, re
d = json.load(open("runtime.json")); out = {}
for sc in ["road","industrial","railway","supermarket"]:
    r = d[sc]; runs = r["runs"]; names = r["activities"]
    print("==", sc, names, "standIn", r.get("standIn"), "hidden", r.get("hidden"), r.get("load_error"))
    maxerr = 0; floorbad = 0; shown_bad = 0; n = 0
    for a, s in runs.items():
        for p in s["ranked"]:
            calc = min(1, max(0, max(p["f"], p["a"]*(0.5+0.5*p["t"])*(0.75+0.25*p["s"])*(0.75+0.25*p["v"]))))
            maxerr = max(maxerr, abs(calc-p["P"])); n += 1
            if p["P"] < p["f"]-1e-9: floorbad += 1
        for row in s["ui"]["rows"]:
            e = next((p for p in s["ranked"] if p["id"] == row["id"]), None)
            if e is None or row["shown"] != f'{e["P"]:.3f}': shown_bad += 1
            # tooltip A/F
    print(f" objects x acts {n}; max |P - formula(A,T,S,V,F)| {maxerr:.2e}; P<F: {floorbad}; UI rows != engine P: {shown_bad}")
    # A per object across acts
    sets = [{p["id"] for p in runs[a]["ranked"]} for a in names]; ids = sorted(set.intersection(*sets)); print(" ranked-set sizes", [len(x) for x in sets], "common", len(ids))
    aDiff = 0; pDiff = 0; floorMasked = 0
    for i in ids:
        row = {a: next(p for p in runs[a]["ranked"] if p["id"] == i) for a in names}
        if len({round(x["a"],3) for x in row.values()}) > 1: aDiff += 1
        if len({round(x["P"],2) for x in row.values()}) > 1: pDiff += 1
        elif len({round(x["a"],3) for x in row.values()}) > 1 and any(x["f"] >= x["product"] for x in row.values()): floorMasked += 1
    print(f" objects {len(ids)}: A differs across activities {aDiff}; P differs (>0.005) {pDiff}; A differs but P same due to floor {floorMasked}")
    print(" A values set:", {a: sorted({round(p['a'],2) for p in s['ranked']}) for a, s in runs.items()})
    print(" floors:", {a: sorted({(round(p['f'],2), p['why']) for p in s['ranked'] if p['f']>0}) for a, s in runs.items()})
    tops = {a: [p["id"] for p in s["ranked"][:12]] for a, s in runs.items()}
    for x in names:
        print("  top12 overlap", x, {y: len(set(tops[x]) & set(tops[y])) for y in names if y != x})
    print(" heading:", {a: s["ui"]["heading"] for a, s in runs.items()})
    print(" ranked count", {a: len(s["ranked"]) for a, s in runs.items()}, "roles", sorted({p['role'] for p in runs[names[0]]['ranked']}))
print(d["_switch"]); print("console", d["_console"][:8]); print("net", d["_net"][:8])
print("tooltip", d["road"].get("tooltip"))
