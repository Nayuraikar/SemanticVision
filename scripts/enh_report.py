"""Builds artifacts/final-validation/enh/REPORT.md from data/*.json. DE00 and the Machado simulation come from colour-science, not repo code."""
import json, re, sys, math, warnings, pathlib, numpy as np, colour
from PIL import Image
warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parents[1]; E = ROOT / "artifacts/final-validation/enh"
TY = dict(protan="Protanomaly", deutan="Deuteranomaly", tritan="Tritanomaly")
WP = colour.CCS_ILLUMINANTS["CIE 1931 2 Degree Standard Observer"]["D65"]
lab = lambda c: colour.XYZ_to_Lab(colour.RGB_to_XYZ(np.clip(c, 0, 1), "sRGB", WP, apply_cctf_decoding=False), WP)
def de(a, b): return float(colour.delta_E(lab(a), lab(b), method="CIE 2000"))
def oklab(c):
    r, g, b = np.clip(c, 0, 1); l = np.cbrt(.4122214708*r+.5363325363*g+.0514459929*b); m = np.cbrt(.2119034982*r+.6806995451*g+.1073969566*b); s = np.cbrt(.0883024619*r+.2817188376*g+.6299787005*b)
    return np.array([.2104542553*l+.793617785*m-.0040720468*s, 1.9779984951*l-2.428592205*m+.4505937099*s, .0259040371*l+.7827717662*m-.808675766*s])
def lch(c): L, a, b = oklab(c); return L, math.hypot(a, b), (math.degrees(math.atan2(b, a)) + 360) % 360
def hue_apart(a, b): d = abs(a - b) % 360; return 360 - d if d > 180 else d
def hexs(c):
    c = np.clip(np.asarray(c, float), 0, 1); e = np.where(c <= .0031308, 12.92*c, 1.055*c**(1/2.4)-.055); return "#%02x%02x%02x" % tuple(int(round(255*v)) for v in e)
def name(c):
    L, C, h = lch(c)
    if C < .03: return "white" if L > .9 else "light grey" if L > .7 else "grey" if L > .4 else "dark grey" if L > .2 else "black"
    base = ("pink" if L > .7 else "red") if (h < 15 or h >= 345) else "red" if h < 40 else ("orange" if L > .55 else "brown") if h < 75 else ("yellow" if L > .6 else "olive") if h < 110 \
        else "yellow-green" if h < 135 else "green" if h < 170 else "teal" if h < 215 else "blue" if h < 285 else "purple" if h < 330 else "magenta"
    return ("dark " if L < .4 and base not in ("brown", "olive") else "light " if L > .82 else "") + base
EMERG = re.compile(r"fire|extinguisher|alarm|emergency|siren|ambulance|police|defibrillator|first.?aid|sign|signal|traffic.?light|brake", re.I)
VEG = re.compile(r"plant|tree|grass|bush|hedge|foliage|leaf|leaves|shrub|lawn|flower|vegetation|palm", re.I)
LIGHT = re.compile(r"sky|road|asphalt|street|ground|floor|pavement|sidewalk|walkway|path|lane|wall|building|roof|ceiling|house|facade|terrain|soil|dirt|concrete|rail|track|ballast|platform", re.I)
def info(l):
    cls = (l.get("noun") or l.get("class") or ""); role = l.get("role") or ""
    tags = l.get("task_tags") or []
    lamp = role == "status_indicator" or (l.get("class") in ("light", "indicator") and any(t in ("signal", "hazard") for t in tags))
    t1 = lamp or role in ("status_indicator", "wayfinding") or bool(EMERG.search(cls))
    nat = "veg" if VEG.search(cls) else "light" if (LIGHT.search(cls) or role == "surface_path") else "free"
    return cls, role, t1, nat
def natural_flags(nat, b, a):
    (L0, C0, h0), (L1, C1, h1) = lch(b), lch(a); out = []
    if abs(L1 - L0) > .27: out.append(f"dL {L1-L0:+.2f}")
    if C0 > .02 and C1 > .02 and hue_apart(h0, h1) > 95: out.append(f"hue {hue_apart(h0,h1):.0f} deg")
    if nat == "veg" and C1 > .02 and not (80 <= h1 <= 180): out.append(f"vegetation hue {h1:.0f}")
    if nat == "light" and ((C0 > .02 and C1 > .02 and hue_apart(h0, h1) > 8) or abs(C1 - C0) > .03): out.append(f"light-only object changed hue/chroma ({hue_apart(h0,h1):.0f} deg, dC {C1-C0:+.2f})")
    if nat == "veg" and name(a).split()[-1] in ("pink", "magenta", "purple", "blue", "red", "orange"): out.append(f"vegetation now {name(a)}")
    if nat == "light" and name(a).split()[-1] != name(b).split()[-1] and name(a).split()[-1] in ("orange", "red", "pink", "magenta", "purple", "green", "blue"): out.append(f"light-only object now {name(a)}")
    return out
def mat(kind, sev): return np.asarray(colour.blindness.matrix_cvd_Machado2009(TY[kind], sev))
out = []; SUMMARY = []; TIER = []; NAT = []
files = sorted((E / "data").glob("*.json"))
for f in files:
    d = json.load(open(f))
    if "error" in d or "enhanced" not in d: out.append(f"\n## {d['case']} / lighting {d['light']}: FAILED ({d.get('error')})\n"); continue
    kind, sev = d["observer"]; M = mat(kind, sev); sim = lambda c: np.clip(M @ np.asarray(c, float), 0, 1)
    R = {v: {r["id"]: r for r in d[v]["rendered"]} for v in ("standard", "enhanced")}
    labels = d["standard"]["labels"]; ids = [i for i in R["standard"] if i in R["enhanced"]]
    inf = {i: info(labels.get(i, {})) for i in ids}
    cfg = f"{d['case']} · {kind} {sev} · {d['mode']} · lighting {'ON (shipped)' if d['light']=='on' else 'OFF, original geometry'}"
    out.append(f"\n## {cfg}\n")
    shots = [(v, t) for v in ("standard", "enhanced") for t in "ABCD"]
    tiles = [Image.open(E / "shots" / f"{d['case']}_{d['light']}_{v}_{t}.png") for v, t in shots]
    w = 480; tiles = [t.resize((w, int(t.height * w / t.width))) for t in tiles]; h = max(t.height for t in tiles)
    mont = Image.new("RGB", (4 * w, 2 * h)); [mont.paste(t, ((k % 4) * w, (k // 4) * h)) for k, t in enumerate(tiles)]
    mp = f"shots/{d['case']}_{d['light']}_montage.png"; mont.save(E / mp)
    out.append(f"Screenshots: ![montage]({mp}) (top row Standard A/B/C/D, bottom row Enhanced A/B/C/D). Full size: " + ", ".join(f"[{v[0]}{t}](shots/{d['case']}_{d['light']}_{v}_{t}.png)" for v, t in shots) + "\n")
    cs, ce = d["standard"]["pairs"]["counts"], d["enhanced"]["pairs"]["counts"]
    col = lambda c: c["robust"] + c["unchecked"] + c.get("model-dependent", 0)
    SUMMARY.append((d["case"], d["light"], cs, ce))
    out.append(f"Key pairs judged by the app (docs/CORRECTION_V2.md I), colour-resolved = robust + unchecked (no second-model check below severity 1.0) + model-dependent:\n\n| | colour-resolved | cue-assisted | unresolved | already clear |\n|---|---|---|---|---|\n| Standard | {col(cs)} (robust {cs['robust']}, unchecked {cs['unchecked']}, model-dep {cs.get('model-dependent',0)}) | {cs['cue']} | {cs['unresolved']} | {cs['clear']} |\n| Enhanced | {col(ce)} (robust {ce['robust']}, unchecked {ce['unchecked']}, model-dep {ce.get('model-dependent',0)}) | {ce['cue']} | {ce['unresolved']} | {ce['clear']} |\n")
    # six most confusable pairs (normal DE00 >= 10, different class, not both neutral), one per class pair, ordered by B
    vis = [i for i in ids if R["standard"][i]["pixels"] >= 150]; cand = {}
    for a in range(len(vis)):
        for b in range(a + 1, len(vis)):
            i, j = vis[a], vis[b]; ci, cj = inf[i][0], inf[j][0]
            if ci == cj or (inf[i][1] == "neutral" and inf[j][1] == "neutral"): continue
            bi, bj = R["standard"][i]["before"], R["standard"][j]["before"]
            if de(bi, bj) < 10: continue
            B = de(sim(bi), sim(bj)); key = tuple(sorted((ci, cj)))
            if key not in cand or B < cand[key][0]: cand[key] = (B, i, j)
    top = sorted(cand.values())[:6]
    out.append("| pair (class) | tier | dE00 normal | dE00 B (simulated original) | C Standard | C Enhanced | D Standard (normal vision) | D Enhanced (normal vision) |\n|---|---|---|---|---|---|---|---|")
    for B, i, j in top:
        def side(v, k): r = R[v][k]; return r["after"]
        cs_ = de(sim(side("standard", i)), sim(side("standard", j))); ce_ = de(sim(side("enhanced", i)), sim(side("enhanced", j)))
        nm = lambda v, k: f"{inf[k][0]} {name(R['standard'][k]['before'])}→{name(side(v, k))} {hexs(side(v, k))}"
        out.append(f"| {inf[i][0]} ({i}) / {inf[j][0]} ({j}) | {'T1' if inf[i][2] else 'T2'}/{'T1' if inf[j][2] else 'T2'} | {de(R['standard'][i]['before'], R['standard'][j]['before']):.1f} | {B:.1f} | {cs_:.1f} | {ce_:.1f} | {nm('standard', i)}; {nm('standard', j)} | {nm('enhanced', i)}; {nm('enhanced', j)} |")
    # tier 1 check
    t1 = [i for i in ids if inf[i][2]]
    vs_std = [(i, de(R["standard"][i]["after"], R["enhanced"][i]["after"])) for i in t1]
    vs_orig = [(i, de(R["enhanced"][i]["before"], R["enhanced"][i]["after"])) for i in t1]
    bad = [(i, round(x, 2)) for i, x in vs_std if x > 1.0]; moved = [i for i, x in vs_orig if x > 1.0]
    TIER.append((cfg, len(t1), bad, len(moved)))
    out.append(f"\nTier 1 objects visible: {len(t1)}. Enhanced vs Standard colour changed (normal-vision dE00 > 1.0 between the two rendered corrected colours): **{len(bad)}** {bad[:8]}. Tier 1 recoloured by v2 itself, Standard and Enhanced alike (original vs corrected > 1.0): {len(moved)} {moved[:8]}.\n")
    # tier 2 changes and naturalness
    t2 = [i for i in ids if not inf[i][2]]; ch = [i for i in t2 if de(R["enhanced"][i]["before"], R["enhanced"][i]["after"]) > 2]
    chs = [i for i in t2 if de(R["standard"][i]["before"], R["standard"][i]["after"]) > 2]
    flags = []
    for i in ch:
        fl = natural_flags(inf[i][3], R["enhanced"][i]["before"], R["enhanced"][i]["after"])
        if fl: flags.append((i, inf[i][0], inf[i][3], name(R["enhanced"][i]["before"]), name(R["enhanced"][i]["after"]), fl))
    NAT.append((cfg, len(t2), len(chs), len(ch), flags))
    out.append(f"Tier 2 objects visible {len(t2)}; recoloured (dE00 > 2 in D): Standard {len(chs)}, Enhanced {len(ch)}. Naturalness flags in Enhanced: **{len(flags)}**" + ("".join(f"\n- `{i}` ({c}, rule {n}): {b} → {a}: {'; '.join(fl)}" for i, c, n, b, a, fl in flags[:12]) or "") + "\n")
    out.append("Enhanced Tier 2 recolours (D, normal vision), largest first: " + "; ".join(f"{inf[i][0]} {name(R['enhanced'][i]['before'])}→{name(R['enhanced'][i]['after'])}" for i in sorted(ch, key=lambda k: -de(R["enhanced"][k]["before"], R["enhanced"][k]["after"]))[:10]) + "\n")
head = ["# Enhanced (two-tier) corrector: validation\n", "Simulated Machado CIEDE2000 (colour-science) on rendered object colours, sim paused. Not a human test. Standard = v2 unchanged. Generated by scripts/enh_report.py from data/*.json (scripts/enh_validate.py).\n",
        "Threshold for 'confusable' and the goal: docs/CORRECTION_V2.md C (target = min(25, max(12, normal DE00)), constraint Machado DE00 >= target + MARGIN 1.0); the pair-candidate rule (normal DE00 >= 10) is docs/CORRECTION_V2.md B. Enhanced uses the same numbers.\n",
        "## Summary: key-pair counts (colour-resolved / cue-assisted / unresolved)\n", "| scene | lighting | Standard | Enhanced |\n|---|---|---|---|"]
cr = lambda c: f"{c['robust']+c['unchecked']+c.get('model-dependent',0)} / {c['cue']} / {c['unresolved']}"
for c, l, s, e in SUMMARY: head.append(f"| {c} | {l} | {cr(s)} | {cr(e)} |")
head += ["\n## Tier 1 unchanged check (Enhanced vs Standard)\n", "| run | Tier 1 visible | Enhanced differs from Standard | recoloured by v2 itself |\n|---|---|---|---|"]
for cfg, n, bad, m in TIER: head.append(f"| {cfg} | {n} | {len(bad)} {bad[:4]} | {m} |")
head += ["\n## Naturalness check\n", "| run | Tier 2 visible | recoloured Standard | recoloured Enhanced | flagged unnatural |\n|---|---|---|---|---|"]
for cfg, n, s, e, fl in NAT: head.append(f"| {cfg} | {n} | {s} | {e} | {len(fl)} |")
(E / "REPORT_data.md").write_text("\n".join(head + out))
print("\n".join(head)[:6000])
