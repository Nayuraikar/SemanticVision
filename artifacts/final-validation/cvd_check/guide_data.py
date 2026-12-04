import json, os
H = os.path.dirname(os.path.abspath(__file__)); R = json.load(open(H + "/derived.json"))
idx = {(r["case"]["mode"], r["case"]["scene"], r["case"]["kind"], r["case"]["severity"]): r for r in R if r["case"]["scope"] == "whole"}
KP = {"test": [("lamp_red","lamp_green"),("sign_orange","lamp_green"),("sign_orange","lamp_red"),("car_blue","wall_grey"),("lamp_green","wall_grey")]}
L = ["# Compact per-type tables (scene `test`, scope Whole scene). Columns: dE A / B / C / D-pair; `outcome` = app outcome (cue = cue-assisted). Source: derived.json <- raw/*.json", ""]
for kind in ("deutan", "protan", "tritan"):
    L += [f"## {kind}", "", "| sev | mode | pair | dE A | dE B | dE C | outcome (app) | objects recoloured (D!=A) | max D-A dE00 | max hue shift Oklab |", "|---|---|---|---|---|---|---|---|---|---|"]
    for sev in (0.0, 0.3, 0.5, 0.7, 1.0):
        for mode in ("shipped", "measurement"):
            r = idx.get((mode, "test", kind, sev))
            if not r: continue
            ch = [i for i, o in r["objs"].items() if o["changed"]]; mx = max([o["dE_DA"] for o in r["objs"].values()] or [0]); hh = max([o["hue_shift_ok"] for o in r["objs"].values()] or [0])
            if sev == 0: L.append(f"| 0 | {mode} | all | - | - | - | none (No correction needed) | {len(ch)} | {mx:.2f} | {hh:.1f} |"); continue
            P = {frozenset((p["a"], p["b"])): p for p in r["allp"]}
            for a, b in KP["test"]:
                p = P[frozenset((a, b))]; L.append(f"| {sev} | {mode} | {a}/{b} | {p['dE_A']:.1f} | {p['dE_B']:.1f} | {p['dE_C']:.1f} | {p['app_outcome']} | {','.join(ch) or 'none'} | {mx:.1f} | {hh:.1f} |")
    L.append("")
open(H + "/GUIDE_DATA.md", "w").write("\n".join(L))
from lib import de, load, sim, objects
L = ["", "# How far B moves from A (dE00 of each object under the simulation), scene `test`", "", "| kind | sev | mode | lamp_red A->B | lamp_green A->B | sign_orange A->B | car_blue A->B |", "|---|---|---|---|---|---|---|"]
for kind in ("deutan", "protan", "tritan"):
    for sev in (0.0, 0.3, 0.5, 0.7, 1.0):
        for mode in ("shipped", "measurement"):
            st = load(f"{mode}_test_{kind}_{sev}_whole"); o = objects(st)
            L.append(f"| {kind} | {sev} | {mode} | " + " | ".join(f"{de(o[i]['A'], o[i]['B']):.1f}" if i in o else "n/a" for i in ("lamp_red", "lamp_green", "sign_orange", "car_blue")) + " |")
L += ["", "# city_street counts and recoloured objects (scope Whole scene); counts = clear/robust/unchecked/cue/unresolved", "", "| kind | sev | mode | counts | recoloured / objects read | lamp objects recoloured |", "|---|---|---|---|---|---|"]
for kind in ("deutan", "protan", "tritan"):
    for sev in (0.0, 0.3, 0.5, 0.7, 1.0):
        for mode in ("shipped", "measurement"):
            r = idx.get((mode, "city_street", kind, sev))
            if not r: continue
            c = r["counts"] or {}
            lamps = [i for i, o in r["objs"].items() if o["changed"] and o["safety"]]
            L.append(f"| {kind} | {sev} | {mode} | {c.get('clear')}/{c.get('robust')}/{c.get('unchecked')}/{c.get('cue')}/{c.get('unresolved')} | {r['n_changed']}/{r['n_obj']} | {','.join(lamps) or '-'} |")
open(H + "/GUIDE_DATA.md", "a").write("\n".join(L))
