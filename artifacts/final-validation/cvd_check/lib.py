"""Independent colour maths (colour-science 0.4.7) on the app's rendered linear colours. No repo colour code."""
import json, glob, numpy as np, colour
RAW = __import__("pathlib").Path(__file__).parent / "raw"
enc = lambda lin: np.clip(colour.cctf_encoding(np.clip(np.array(lin, float), 0, 1)), 0, 1)
def lab(lin): return colour.XYZ_to_Lab(colour.sRGB_to_XYZ(enc(lin)))
def de(l1, l2): return float(colour.delta_E(lab(l1), lab(l2), method="CIE 2000"))
def hab(lin):
    L, a, b = lab(lin); return float(np.degrees(np.arctan2(b, a)) % 360), float(np.hypot(a, b))
def hok(lin):
    xyz = colour.sRGB_to_XYZ(enc(lin)); L, a, b = colour.XYZ_to_Oklab(xyz)
    return float(np.degrees(np.arctan2(b, a)) % 360), float(np.hypot(a, b))
def hd(a, b): d = abs(a - b) % 360; return min(d, 360 - d)
def sim(cvd, lin):
    assert cvd["mode"] == 0, cvd
    M = np.array(cvd["M"], float).reshape(3, 3); lin = np.array(lin, float)
    full = np.clip(M @ lin, 0, 1); return (1 - cvd["blend"]) * lin + cvd["blend"] * full
def s8(lin): return [int(round(v * 255)) for v in enc(lin)]
def load(name): return json.load(open(RAW / (name + ".json")))
def objects(st):
    out = {}
    for r in st["rendered"]:
        A, D = r["before"], r["after"]; B, C = sim(st["cvd"], A), sim(st["cvd"], D)
        out[r["id"]] = dict(A=A, B=B, C=C, D=D, px=r["pixels"])
    return out
NAMES = json.load(open(__import__("pathlib").Path(__file__).parent / "names.json"))
def lampish(st, i):
    l = st["labels"].get(i, {}); return l.get("role") == "status_indicator" or "lamp" in i or "sig_" in i
def cname(lin): return NAMES.get(",".join(map(str, s8(lin))), "?")
def safety(st, i, lin_before=None):
    """hue-locked in the repo = lamp AND colourName in RED/ORANGE/AMBER/YELLOW/GREEN (paletteCorrectorV2.ts:11,142); name taken from rendered original"""
    return lampish(st, i) and lin_before is not None and cname(lin_before) in ("RED", "ORANGE", "AMBER", "YELLOW", "GREEN")
