import json, os, collections, sys
sys.path.insert(0, os.path.dirname(__file__))
H = os.path.dirname(__file__); R = json.load(open(H + "/derived.json"))
idx = {(r["case"]["mode"], r["case"]["scene"], r["case"]["kind"], r["case"]["severity"], r["case"]["scope"]): r for r in R}
f1 = lambda x: "-" if x is None else f"{x:.1f}"
def hs(r, i): o = r["objs"].get(i); return "-" if not o else f"{o['hue_shift_ok']:.0f}/{o['hue_shift_lch']:.0f}"
def ptab(r):
    L = ["| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |", "|---|---|---|---|---|---|---|---|---|---|---|"]
    for p in r["named"]:
        L.append(f"| {p['a']} / {p['b']} | {f1(p['dE_A'])} | {f1(p['dE_B'])} | {f1(p['dE_C'])} | {f1(p['dE_D'])} | {p['target'] or '12*'} | {p['app_outcome'] or 'not a key pair'} ({f1(p['app_before'])}->{f1(p['app_after'])}; palette {p['pal']}) | {p['indep']} | {hs(r, p['a'])} | {hs(r, p['b'])} |")
    return L
def otab(r, ids=None):
    L = ["| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |", "|---|---|---|---|---|---|---|"]
    for i in (ids or r["ids"]):
        o = r["objs"].get(i)
        if o: L.append(f"| {i} | {o['A']} | {o['B']} | {o['C']} | {o['D']} | {o['dE_DA']:.1f} | {o['hue_shift_ok']:.0f}/{o['hue_shift_lch']:.0f} |")
        else: L.append(f"| {i} | not read back (off-screen / <MIN_PIXELS) | | | | | |")
    return L
out = ["# Part 1: controlled scenes (colour-science CIEDE2000 on rendered linear colours; A=Original, B=simulated, D=corrected no sim, C=corrected simulated)",
       "Source of every number: raw/<mode>_<scene>_<kind>_<sev>_<scope>.json (derived.json via analyze.py/lib.py). `12*` = default target (TARGET_MIN) used where the app did not list the pair. Scope: Whole scene. Outcome thresholds: target = clamp(typical,12,25) (viewer/src/live/paletteCorrectorV2.ts:7,14); classes per docs/CORRECTION_V2.md section I (robust needs severity 1.0 cross-check; below 1.0 the app says `unchecked` = colour, not cross-checked).",
       "Independent class: clear if dE_B>=target; separated if dE_C>=target; else cue-assisted/unresolved (cue/unresolved taken from the app row).", ""]
for scene in ("test", "city_street"):
    for kind in ("deutan", "protan", "tritan"):
        for mode in ("shipped", "measurement"):
            sevs = sorted({k[3] for k in idx if k[:3] == (mode, scene, kind) and k[4] == "whole"})
            for sev in sevs:
                r = idx[(mode, scene, kind, sev, "whole")]
                out += [f"## {scene} / {kind} {sev} / MODE={mode} (realistic={r['prefs']['realistic']}, originalGeometry={r['prefs']['originalGeometry']}); counts {r['counts']}; objects read {r['n_obj']}, recoloured {r['n_changed']}, key rows {r['nrows']}, cues {r['cues']}", ""]
                out += (ptab(r) if sev else ["severity 0: no solve, pairs not computed; see violations for A=B=C=D"]) + [""]
                if sev in (0.5, 0.7): out += otab(r) + [""]
open(H + "/PART1_tables.md", "w").write("\n".join(out))
# violations
V = ["# Violations (Part 1c), every case, none hidden", "check key: sev0 = severity 0 => A=B=C=D; hue = D differs from A by <=15 deg (Oklab, the repo's space, +0.5 tolerance; CIELCh also listed); C>=B = corrected-simulated pair dE >= simulated pair dE.",
     "Classification: hue on non-lamp objects is NOT locked by design (hue lock only for lamp + RED/ORANGE/AMBER/YELLOW/GREEN: paletteCorrectorV2.ts:142,175-177); C<B on a pair already clear is allowed down to min(B,12)-1 (paletteCorrectorV2.ts:9 PROTECT_DE/PROTECT_CAP/RENDER_SLACK; CORRECTION_V2.md I 'worsened'). Rows below mark `beyond protection` where C < min(B,12)-1.", ""]
tot = collections.Counter()
for r in R:
    c = r["case"]
    for v in r["violations"]:
        k = v["check"] + ((" (lamp obj, CIELCh-only exceedance; within repo Oklab window)" if "Oklab" in v["detail"] and float(v["detail"].split("Oklab ")[1].split(" ")[0]) <= 15.5 else " (lamp obj, Oklab window broken)") if v.get("safety") else ((" (lamp, reads non-safety colour: NOT locked by design)" if v.get("lampish") else " (non-lamp, unlocked)") if v["check"].startswith("hue") else "")) + (" BEYOND-PROTECTION" if v.get("beyond_protection") else (" within-protection" if v["check"] == "C>=B" else ""))
        tot[k] += 1; v["klass"] = k
V.append("## Totals"); V += [f"- {k}: {n}" for k, n in sorted(tot.items())] + [f"- all strict violations: {sum(tot.values())} over {len(R)} cases", ""]
V.append("## Per-case counts (strict)"); 
for r in R:
    n = collections.Counter(v["klass"] for v in r["violations"]); V.append(f"- {r['name']}: {dict(n)}")
V.append("\n## Every violation")
for r in R:
    for v in r["violations"]: V.append(f"- {r['name']} | {v['klass']} | {v['obj']} | {v['detail']}")
open(H + "/VIOLATIONS.md", "w").write("\n".join(V))
print(dict(tot), len(R))
