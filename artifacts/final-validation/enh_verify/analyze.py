"""Offline analysis of raw/*.json with colour-science (not repo code). .venv/bin/python analyze.py"""
import json, glob, pathlib, math, re
import numpy as np, colour
from PIL import Image
V = pathlib.Path(__file__).resolve().parent
(V / "crops").mkdir(exist_ok=True); (V / "data").mkdir(exist_ok=True)
D65 = colour.CCS_ILLUMINANTS["CIE 1931 2 Degree Standard Observer"]["D65"]
def xyz(rgb): return colour.RGB_to_XYZ(np.clip(rgb, 0, None), "sRGB", apply_cctf_decoding=False)
def lab(rgb): return colour.XYZ_to_Lab(xyz(rgb), D65)
def oklab(rgb): return colour.XYZ_to_Oklab(xyz(rgb))
def de(a, b): return float(colour.delta_E(lab(a), lab(b), method="CIE 2000"))
def srgb8(rgb): return np.round(np.clip(colour.cctf_encoding(np.clip(rgb, 0, 1)), 0, 1) * 255).astype(int)
def srgbf(rgb): return np.clip(colour.cctf_encoding(np.clip(rgb, 0, 1)), 0, 1) * 255
def hexs(rgb): return "#%02x%02x%02x" % tuple(srgb8(rgb))
DEF = {"protan": "Protanomaly", "deutan": "Deuteranomaly", "tritan": "Tritanomaly"}
def sim(rgb, kind, sev):
    M = colour.matrix_cvd_Machado2009(DEF[kind], sev)
    return np.clip(M @ np.clip(rgb, 0, 1), 0, 1)
def lch(rgb):
    L, a, b = oklab(rgb); return L, math.hypot(a, b), (math.degrees(math.atan2(b, a)) + 360) % 360
def hue_apart(a, b): d = abs(a - b) % 360; return min(d, 360 - d)
def hsv_hue(rgb):
    import colorsys
    r, g, b = np.clip(colour.cctf_encoding(np.clip(rgb, 0, 1)), 0, 1); h, s, v = colorsys.rgb_to_hsv(r, g, b); return h * 360, s, v

# ---- classification (my own, plus the repo's definition for comparison) ----
EMERGENCY = re.compile(r"fire|extinguisher|alarm|emergency|siren|ambulance|police|defibrillator|first.?aid|sign|signal|traffic.?light|brake", re.I)
BROAD = re.compile(r"light|lamp|signal|sign\b|signs\b|alarm|indicator|beacon|siren|brake|emergency|extinguisher|hydrant|warning|status|stop", re.I)
VEG = re.compile(r"plant|tree|grass|bush|hedge|foliage|leaf|leaves|shrub|lawn|flower|vegetation|palm", re.I)
SURF = re.compile(r"sky|road|asphalt|street|ground|floor|pavement|sidewalk|walkway|building|wall|roof|terrain|concrete|rail|track|ballast|platform", re.I)
def is_lamp(o): return o["role"] == "status_indicator" or (o["cls"] in ("light", "indicator") and any(t in ("signal", "hazard") for t in o["tags"]))
def tier1_repo(o): return is_lamp(o) or o["role"] in ("status_indicator", "wayfinding") or bool(EMERGENCY.search(o["noun"] or o["cls"] or ""))
def tier1_broad(o): return bool(BROAD.search(" ".join([o["cls"] or "", o["noun"] or ""]))) and not VEG.search(o["noun"] or "")
def colour_of(o, which):
    """palette colour per docs/CORRECTION_V2.md A: lit lamp (max emission > 0.05) -> emissive/max(1,max emissive of A) else albedo"""
    AE = np.array(o["AE"]); sc = max(1.0, AE.max())
    if AE.max() > 0.05: return np.clip(np.array(o["AE" if which == "A" else "DE"]) / sc, 0, 1)
    return np.clip(np.array(o["A" if which == "A" else "D"]), 0, 1)
EXCL_ID = {"window","door","windscreen","wheel","bumper","button","lamp","light","sign","pole","head","body","cabin"}
def idtok(o): return [t for t in re.split(r"[_\W]+", o["id"].lower()) if t and not t.isdigit()]
def cls_text(o):
    c = (o["noun"] or o["cls"] or "")
    if c.lower() in ("object", "", "none"):
        t = idtok(o)
        if not (set(t) & EXCL_ID): return " ".join(t)
    return c
def meaning(o): return f'{o["role"]}|{o["state"]}'

def load():
    out = {}
    for f in sorted(glob.glob(str(V / "raw" / "*.json"))):
        if f.endswith(".err.json") or "extra" in f: continue
        d = json.load(open(f)); out[(d["scene"], d["observer"][0], d["light"])] = d
    return out

def crop(case, objid, objs, d, variant="enhanced", pad=0.25):
    """A | D side-by-side crop around the object's projected bbox"""
    v = d["variants"][variant]; o = next(x for x in v["objects"] if x["id"] == objid)
    if not o["ndc"] or not (o["rendered"] and o["rendered"]["pixels"] > 0): return None
    pA, pD = pathlib.Path(V / v["shots"]["A"]), pathlib.Path(V / v["shots"]["D"])
    A, D = Image.open(pA), Image.open(pD); W, H = A.size
    x0, y0, x1, y1 = o["ndc"]; px0, px1 = (x0 + 1) / 2 * W, (x1 + 1) / 2 * W; py0, py1 = (1 - y1) / 2 * H, (1 - y0) / 2 * H
    w, h = max(px1 - px0, 24), max(py1 - py0, 24); cx, cy = (px0 + px1) / 2, (py0 + py1) / 2
    w, h = w * (1 + 2 * pad), h * (1 + 2 * pad); box = (max(0, int(cx - w / 2)), max(0, int(cy - h / 2)), min(W, int(cx + w / 2)), min(H, int(cy + h / 2)))
    if box[2] - box[0] < 4 or box[3] - box[1] < 4: return None
    a, dd = A.crop(box), D.crop(box); s = max(1, int(160 / max(a.size)))
    a, dd = a.resize((a.size[0] * s, a.size[1] * s), Image.NEAREST), dd.resize((dd.size[0] * s, dd.size[1] * s), Image.NEAREST)
    im = Image.new("RGB", (a.size[0] + dd.size[0] + 6, a.size[1]), (255, 0, 255)); im.paste(a, (0, 0)); im.paste(dd, (a.size[0] + 6, 0))
    p = V / "crops" / f"{case}_{objid}.png"; im.save(p); return str(p.relative_to(V))

def analyse():
    cases = load(); res = {}
    for (scene, kind, light), d in cases.items():
        case = f"{scene}_{kind}0.7_{light}"; sev = d["observer"][1]
        S, E = d["variants"]["standard"], d["variants"]["enhanced"]
        so = {o["id"]: o for o in S["objects"]}; eo = {o["id"]: o for o in E["objects"]}
        ids = [i for i in eo if i in so]
        # ---------- CHECK 1 ----------
        t1 = [i for i in ids if tier1_repo(eo[i]) or tier1_broad(eo[i])]
        rows1 = []
        for i in t1:
            o = eo[i]; A = colour_of(o, "A"); Ds = colour_of(so[i], "D"); De = colour_of(o, "D")
            dmax = float(np.abs(srgbf(Ds) - srgbf(De)).max())
            hA, hE = lch(A), lch(De); hue_sh = hue_apart(hA[2], hE[2]) if hA[1] >= 0.02 and hE[1] >= 0.02 else None
            r = o["rendered"]; rs = so[i]["rendered"]
            rend = None
            if r and rs and r["pixels"] > 0 and rs["pixels"] > 0:
                rend = float(np.abs(srgbf(np.array(rs["after"])) - srgbf(np.array(r["after"]))).max())
            rows1.append(dict(id=i, cls=o["cls"], noun=o["noun"], role=o["role"], repo_tier1=tier1_repo(o), A=hexs(A), D_standard=hexs(Ds), D_enhanced=hexs(De),
                              A_lin=A.tolist(), D_standard_lin=Ds.tolist(), D_enhanced_lin=De.tolist(),
                              std_vs_enh_max_8bit=round(dmax, 3), differs=dmax > 1.0, hue_shift_enh_vs_A=None if hue_sh is None else round(hue_sh, 2),
                              hue_over_15=bool(hue_sh is not None and hue_sh > 15), rendered_after_diff_8bit=None if rend is None else round(rend, 3),
                              pixels=(r or {}).get("pixels", 0)))
        # ---------- CHECK 2 ----------
        rows2, flags2 = [], []
        t1set = set(t1)
        for i in ids:
            if i in t1set: continue
            o = eo[i]; A = colour_of(o, "A"); De = colour_of(o, "D")
            if np.abs(srgbf(A) - srgbf(De)).max() <= 1.0: continue
            lA, lE = lch(A), lch(De); hs = hue_apart(lA[2], lE[2]) if lA[1] >= 0.02 and lE[1] >= 0.02 else None
            dL = lE[0] - lA[0]; cls = cls_text(o)
            f = []
            if VEG.search(cls):
                h, s, v_ = hsv_hue(De)
                if lE[1] >= 0.02 and not (45 <= h <= 170): f.append(f"VEG hue {h:.0f} deg (HSV) outside green/yellow 45-170")
                if lE[1] < 0.02 and lA[1] >= 0.04: f.append("VEG greyed out (chroma %.3f -> %.3f)" % (lA[1], lE[1]))
            if SURF.search(cls) or o["role"] == "surface_path":
                if hs is not None and hs > 10: f.append(f"SURFACE hue shift {hs:.1f} > 10")
                if hs is None and lE[1] - lA[1] > 0.03: f.append(f"SURFACE neutral gained chroma {lA[1]:.3f} -> {lE[1]:.3f}")
                if abs(dL) > 0.25: f.append(f"SURFACE dL {dL:+.3f} > 0.25")
            if hs is not None and hs > 90: f.append(f"hue shift {hs:.0f} > 90")
            row = dict(id=i, cls=o["cls"], noun=o["noun"], role=o["role"], A=hexs(A), D=hexs(De), A_lin=A.tolist(), D_lin=De.tolist(),
                       hue_shift=None if hs is None else round(hs, 2), dL_oklab=round(dL, 4), chroma_A=round(lA[1], 4), chroma_D=round(lE[1], 4),
                       pixels=(o["rendered"] or {}).get("pixels", 0), flags=f)
            rows2.append(row)
        # tier-2 landing near tier-1 neighbour (simulated); Lab precomputed
        vis = [i for i in ids if (eo[i]["rendered"] or {}).get("pixels", 0) > 0 and eo[i]["ndc"]]
        def ctr(o): x0, y0, x1, y1 = o["ndc"]; return ((x0 + x1) / 2, (y0 + y1) / 2)
        asp = E["panes"][0]["w"] / E["panes"][0]["h"]
        def near(a, b):
            (ax, ay), (bx, by) = ctr(eo[a]), ctr(eo[b]); return math.hypot((ax - bx) / 2 * asp, (ay - by) / 2) < 0.5 * math.hypot(asp, 1)
        LA = {i: lab(colour_of(eo[i], "A")) for i in ids}; LB = {i: lab(sim(colour_of(eo[i], "A"), kind, sev)) for i in ids}
        LCs = {i: lab(sim(colour_of(so[i], "D"), kind, sev)) for i in ids}; LCe_ = {i: lab(sim(colour_of(eo[i], "D"), kind, sev)) for i in ids}
        def dd(x, y): return float(colour.delta_E(x, y, method="CIE 2000"))
        for r in rows2:
            i = r["id"]
            if i not in vis: continue
            for j in t1:
                if j not in vis or not near(i, j): continue
                typ = dd(LA[i], LA[j])
                if typ < 10 or meaning(eo[i]) == meaning(eo[j]): continue
                tgt = min(25.0, max(12.0, typ)); B = dd(LB[i], LB[j]); C = dd(LCe_[i], LCe_[j])
                if C < tgt:
                    r["flags"].append(f"LANDS near Tier1 {j}: simC {C:.1f} < target {tgt:.1f} (simB {B:.1f}{', WORSE than B' if C < B else ''})")
        for r in rows2:
            if r["flags"]:
                r["crop"] = crop(case, r["id"], eo, d)
                flags2.append(r)
        # ---------- CHECK 3 ----------
        visible = [i for i in ids if ((so[i]["rendered"] or {}).get("pixels", 0) > 0 or (eo[i]["rendered"] or {}).get("pixels", 0) > 0) and (eo[i]["ndc"])]
        cuesS = {c["id"] for c in S["cues"]}; cuesE = {c["id"] for c in E["cues"]}
        cand = []
        n_ = len(visible)
        if n_ > 1:
            ia, ib = np.triu_indices(n_, 1)
            ok = np.array([(meaning(eo[visible[x]]) != meaning(eo[visible[y]])) and not (eo[visible[x]]["role"] == "neutral" and eo[visible[y]]["role"] == "neutral") for x, y in zip(ia, ib)])
            ia, ib = ia[ok], ib[ok]
            if len(ia):
                typ_v = colour.delta_E(np.array([LA[visible[x]] for x in ia]), np.array([LA[visible[y]] for y in ib]), method="CIE 2000")
                bb = colour.delta_E(np.array([LB[visible[x]] for x in ia]), np.array([LB[visible[y]] for y in ib]), method="CIE 2000")
                for k in range(len(ia)):
                    i, j = visible[ia[k]], visible[ib[k]]
                    if typ_v[k] < 10 or not near(i, j): continue
                    cand.append((float(bb[k]), i, j, float(typ_v[k])))
        cand.sort(); pairs3 = []
        for Bd, i, j, typ in cand[:6]:
            tgt = min(25.0, max(12.0, typ)); out = dict(a=i, b=j, a_cls=cls_text(eo[i]), b_cls=cls_text(eo[j]), normal_dE=round(typ, 2), target=round(tgt, 2), B=round(Bd, 2))
            for name, objs, cues, LC in (("standard", so, cuesS, LCs), ("enhanced", eo, cuesE, LCe_)):
                C = dd(LC[i], LC[j])
                ri, rj = objs[i]["rendered"], objs[j]["rendered"]
                Cr = de(sim(np.array(ri["after"]), kind, sev), sim(np.array(rj["after"]), kind, sev)) if ri and rj and ri["pixels"] > 0 and rj["pixels"] > 0 else None
                outc = "robust" if C >= tgt else ("cue-assisted" if (i in cues and j in cues) else "unresolved")
                out[name] = dict(C=round(C, 2), C_rendered=None if Cr is None else round(Cr, 2), outcome=outc)
            out["enh_worse_dE"] = out["enhanced"]["C"] < out["standard"]["C"] - 0.05
            rank = {"robust": 2, "cue-assisted": 1, "unresolved": 0}
            out["enh_worse_outcome"] = rank[out["enhanced"]["outcome"]] < rank[out["standard"]["outcome"]]
            out["C_lt_B_standard"] = out["standard"]["C"] < Bd - 0.05; out["C_lt_B_enhanced"] = out["enhanced"]["C"] < Bd - 0.05
            pairs3.append(out)
        cnt = {n: {k: sum(p[n]["outcome"] == k for p in pairs3) for k in ("robust", "cue-assisted", "unresolved")} for n in ("standard", "enhanced")}
        res[case] = dict(scene=scene, observer=kind, severity=sev, light=light, n_objects=len(ids), n_visible=len(visible),
                         check1=dict(n_tier1=len(rows1), n_repo_tier1=sum(r["repo_tier1"] for r in rows1), n_differs=sum(r["differs"] for r in rows1),
                                     n_hue_over_15=sum(r["hue_over_15"] for r in rows1), rows=rows1),
                         check2=dict(n_tier2_changed=len(rows2), n_flagged=len(flags2), rows=rows2),
                         check3=dict(pairs=pairs3, counts=cnt))
        json.dump(res[case], open(V / "data" / f"{case}.json", "w"), indent=1)
    return res

if __name__ == "__main__":
    r = analyse()
    for k, v in r.items(): print(k, "T1", v["check1"]["n_tier1"], "diff", v["check1"]["n_differs"], "hue>15", v["check1"]["n_hue_over_15"], "| T2 changed", v["check2"]["n_tier2_changed"], "flagged", v["check2"]["n_flagged"], "|", v["check3"]["counts"])
