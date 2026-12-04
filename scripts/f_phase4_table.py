"""Phase 4 table from phase3 base.json: signal/lamp/sign/top-priority objects: original / simulated / corrected colour and DeltaE00 of their worst pair
before and after. Simulation and DeltaE recomputed independently (colour-science)."""
import json, sys, warnings, numpy as np, colour
warnings.filterwarnings("ignore")
TAG = sys.argv[1] if len(sys.argv) > 1 else "base"
R = json.load(open(f"artifacts/final-validation/phase3/{TAG}.json")); TY = dict(protan="Protanomaly", deutan="Deuteranomaly", tritan="Tritanomaly")
WP = colour.CCS_ILLUMINANTS["CIE 1931 2 Degree Standard Observer"]["D65"]
lab = lambda c: colour.XYZ_to_Lab(colour.RGB_to_XYZ(np.clip(c, 0, 1), "sRGB", WP, apply_cctf_decoding=False), WP)
def hexs(c):
    c = np.clip(np.asarray(c, float), 0, 1); e = np.where(c <= .0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - .055)
    return "#%02x%02x%02x" % tuple(int(round(255 * v)) for v in e)
KEY = ("lamp", "light", "signal", "sign", "alarm", "indicator", "beacon", "brake", "stop")
out = []
for kind, sev in [("deutan", .75), ("protan", 1.0), ("tritan", 1.0)]:
    out.append(f"\n## {kind} {sev}\n")
    for sc in ["road", "industrial", "railway", "hospital"]:
        d = R[f"{sc}|{kind}|{sev}"]; M = colour.blindness.matrix_cvd_Machado2009(TY[kind], sev)
        rend = {r["id"]: r for r in d["rendered"]}; labs = d["labels"]; top = [r["id"] for r in d["ranking"][:6]]
        ids = [i for i in rend if any(k in (labs.get(i, {}).get("class") or "").lower() + i.lower() for k in KEY) or labs.get(i, {}).get("role") in ("status_indicator", "hazard", "wayfinding")]
        ids = [i for i in dict.fromkeys(top + sorted(ids)) if i in rend][:14]
        out.append(f"\n### {sc}  (key pairs {d['n_key']}; robust {d['counts']['robust']}, cue {d['counts']['cue']}, unresolved {d['counts']['unresolved']})\n")
        out.append("| object | class | original | simulated | corrected | corrected, simulated | worst pair partner | dE00 before | dE00 after | outcome |\n|---|---|---|---|---|---|---|---|---|---|")
        for i in ids:
            r = rend[i]; o, c = np.array(r["before"]), np.array(r["after"])
            rows = [x for x in d["rows"] + d["lamps"] if i in (x["a"], x["b"])]; w = min(rows, key=lambda x: x["before"]) if rows else None
            partner = (w["b"] if w["a"] == i else w["a"]) if w else "-"
            out.append(f"| {i} | {labs.get(i, {}).get('class')} | {hexs(o)} | {hexs(M @ o)} | {hexs(c)} | {hexs(M @ c)} | {partner} | {'%.1f' % w['before'] if w else '-'} | {'%.1f' % w['after'] if w else '-'} | {w['outcome'] if w else 'no pair in view'} |")
        # recompute one consistency number: dE00 original vs corrected as seen by observer for changed objects
        ch = [(i, float(colour.delta_E(lab(M @ np.array(r['before'])), lab(M @ np.array(r['after'])), method='CIE 2000'))) for i, r in rend.items() if np.abs(np.array(r['before']) - np.array(r['after'])).max() > 1e-3]
        out.append(f"\nobjects whose rendered colour changed: {len(ch)}; median seen shift dE00 {np.median([c for _, c in ch]) if ch else 0:.1f}\n")
open(f"artifacts/final-validation/phase4/table_{TAG}.md", "w").write("\n".join(out)); print("\n".join(out)[:3500])
