import json, os, sys, collections
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
from report import idx, ptab, otab, f1, R
from lib import load
CP = "viewer/src/live/paletteCorrectorV2.ts"
def infer(r, p, other_scope):
    """inferred stopping constraint of an unresolved/cue pair (NOT a solver trace)"""
    st = load(r["name"]); rows = {frozenset((x["a"], x["b"])): x for x in st["pairs"]["rows"]}; row = rows[frozenset((p["a"], p["b"]))]
    why = []
    for i in (p["a"], p["b"]):
        o = r["objs"][i]; lab = st["labels"].get(i, {}); lamp = o["safety"]
        shift = o["dE_DA"]
        if o["lampish"] and not lamp: why.append(f"{i}: lamp but reads {o['cname']} (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked ({CP}:11,142); its limit is the shift cap/protection/cue rules")
        elif lamp: why.append(f"{i}: lamp, reads {o['cname']} => hue lock +-15 deg ({CP}:9,142,175-177; candidates {CP}:214-217); hue shift Oklab {o['hue_shift_ok']:.1f}")
        elif not o["changed"]:
            if other_scope and other_scope["objs"].get(i, {}).get("changed"): why.append(f"{i}: unchanged here but recoloured under the other scope => scope (tier hold)")
            else: why.append(f"{i}: unchanged (held, or no admissible colour; visible-set/scope cannot be separated from raw output)")
        else:
            cap = 30 if True else 20
            why.append(f"{i}: moved {shift:.1f} dE00 from original" + (" (near the shift cap 30 light/20 other, SHIFT_LIGHT/SHIFT_OTHER " + CP + ":8,134-136)" if shift >= 17 else "") + (" (sRGB channel at 0/255: gamut)" if any(c in (0, 255) for c in o["D"]) else ""))
    return "; ".join(why)
out = ["# Part 2: Road stand-in, deutan 0.70 (colour-science dE00). Scopes: `Top + medium` (prefs correct=medium) and `Whole scene` (correct=whole)",
       "Road surface itself is not read back (no road object in the rendered set); `veh2 / cw_s` (car body vs painted crosswalk on the road) stands in for car body vs road. Pedestrian: bystander4 is the red one (A=136,46,49); orange cylinder = cone_0; orange pedestrians ped1/ped3. Lamps: sig_E_red / sig_E_green / sig_E_amber (the only lamps in view). `not a key pair`: the solver builds pairs between colour clusters, skips pairs whose original dE00 < 10 or whose members are not adjacent on screen, keeps one representative member pair per cluster pair and at most 20 non-lamp key pairs (viewer/src/live/paletteCorrectorV2.ts:83-96,111), so a named object pair can be absent from the app's table even though its dE is low.", ""]
for mode in ("shipped", "measurement"):
    for scope in ("medium", "whole"):
        r = idx.get((mode, "road", "deutan", 0.7, scope))
        if not r: continue
        o = idx.get((mode, "road", "deutan", 0.7, "whole" if scope == "medium" else "medium"))
        out += [f"## MODE={mode} / scope={scope}: counts {r['counts']}; objects read {r['n_obj']}, recoloured {r['n_changed']}", ""] + ptab(r) + [""] + otab(r) + [""]
        out += ["### Unresolved / cue-assisted key pairs and inferred stopping constraint (inference from outputs + code; no solver trace available from the viewer)", "", "| pair | app outcome | target | dE B -> C (indep.) | inferred constraint (member by member) |", "|---|---|---|---|---|"]
        for p in r["approws"]:
            if p["app_outcome"] and (p["app_outcome"].startswith("cue") or p["app_outcome"].startswith("unresolved")):
                out.append(f"| {p['a']} / {p['b']} | {p['app_outcome']} | {p['target']} | {f1(p['dE_B'])} -> {f1(p['dE_C'])} | {infer(r, p, o)} |")
        out.append("")
open(H + "/PART2_road.md", "w").write("\n".join(out))
# Part 3
P3 = ["# Part 3: shipped vs measurement mode (same scene, observer, severity, scope; sim paused)", "Shipped = Realistic lighting ON + Original geometry OFF (defaults). Measurement = Realistic OFF + Original geometry ON.", ""]
keys = sorted({k[1:] for k in idx}, key=lambda k: (k[0], k[1], k[2], k[3]))
P3 += ["## Summary per case", "", "| scene | observer | scope | mode | objects read | recoloured | counts (clear/robust/unchecked/cue/unresolved) | lamp-pair outcome |", "|---|---|---|---|---|---|---|---|"]
flips = []
for k in keys:
    a, b = idx.get(("shipped",) + k), idx.get(("measurement",) + k)
    for m, r in (("shipped", a), ("measurement", b)):
        if not r: continue
        c = r["counts"] or {}
        lp = [p for p in r["approws"] if p["a"] in ("lamp_red", "lamp_green", "sig_E_red", "sig_E_green", "pedestrian_signal_1_lamp_red", "traffic_light_1_lamp_green") and p["b"] in ("lamp_red", "lamp_green", "sig_E_red", "sig_E_green", "pedestrian_signal_1_lamp_red", "traffic_light_1_lamp_green")]
        P3.append(f"| {k[0]} | {k[1]} {k[2]} | {k[3]} | {m} | {r['n_obj']} | {r['n_changed']} | {c.get('clear')}/{c.get('robust')}/{c.get('unchecked')}/{c.get('cue')}/{c.get('unresolved')} | {', '.join(str(p['app_outcome']) for p in lp) or 'n/a'} |")
    if a and b:
        ra = {frozenset((p["a"], p["b"])): p for p in a["approws"]}; rb = {frozenset((p["a"], p["b"])): p for p in b["approws"]}
        for q in ra.keys() & rb.keys():
            oa, ob = ra[q]["app_outcome"].split("/")[0], rb[q]["app_outcome"].split("/")[0]
            if oa != ob: flips.append((k, sorted(q), oa, ob, ra[q]["dE_B"], ra[q]["dE_C"], rb[q]["dE_B"], rb[q]["dE_C"]))
P3 += ["", "## Outcome flips (pairs present in both modes whose app outcome differs; sev>0)", "", "| case | pair | shipped | measurement | shipped dE B->C | measurement dE B->C |", "|---|---|---|---|---|---|"]
for k, q, oa, ob, b1, c1, b2, c2 in flips: P3.append(f"| {k[0]} {k[1]} {k[2]} {k[3]} | {q[0]} / {q[1]} | {oa} | {ob} | {b1:.1f}->{c1:.1f} | {b2:.1f}->{c2:.1f} |")
P3.append(f"\nTotal flips: {len(flips)}")
P3 += ["", "## Object colours in both modes (named objects; A/B/C/D sRGB)", ""]
for k in keys:
    if k[2] != "deutan" or k[3] not in (0.5, 0.7): continue
    a, b = idx.get(("shipped",) + k), idx.get(("measurement",) + k)
    if not (a and b): continue
    P3 += [f"### {k[0]} deutan {k[3]} scope {k[4]}", "", "| object | mode | A | B | C | D | D!=A |", "|---|---|---|---|---|---|---|"]
    for i in a["ids"]:
        for m, r in (("shipped", a), ("measurement", b)):
            o = r["objs"].get(i)
            P3.append(f"| {i} | {m} | " + (f"{o['A']} | {o['B']} | {o['C']} | {o['D']} | {o['changed']} |" if o else "not read back | | | | |"))
    P3.append("")
open(H + "/PART3_modes.md", "w").write("\n".join(P3))
print("flips", len(flips))
