"""Phase 1: synthetic observers of known type/severity/sensitivity vs calibration.Session.
Observer is independent of the estimator: colour-science Machado2009 matrices + colour-science CIEDE2000,
probit response, own threshold law. Usage: f_calib_harness.py [--seeds N] [--out DIR]"""
import argparse, json, sys, time, pathlib
import numpy as np, colour
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from calibration.session import Session, CalibConfig
from scipy.stats import norm

TYPES = {"protan": "Protanomaly", "deutan": "Deuteranomaly", "tritan": "Tritanomaly"}
WP = colour.CCS_ILLUMINANTS["CIE 1931 2 Degree Standard Observer"]["D65"]

def lab(rgb):
    return colour.XYZ_to_Lab(colour.RGB_to_XYZ(np.clip(rgb, 0, 1), "sRGB", WP, apply_cctf_decoding=False), WP)

class Obs:
    def __init__(s, kind, sev, scale, rng, noisy):
        s.M = np.eye(3) if sev == 0 else colour.blindness.matrix_cvd_Machado2009(TYPES[kind], sev)
        s.scale, s.rng, s.noisy = scale, rng, noisy
    def d(s, c1, c2):
        return float(colour.delta_E(lab(s.M @ np.asarray(c1)), lab(s.M @ np.asarray(c2)), method="CIE 2000"))
    def thr(s, size, bg):
        t = 2.3 * s.scale * (2.0 / size) ** 0.25 * (1 + 0.6 * abs(bg - 0.2))
        return t * (np.exp(s.rng.normal(0, 0.25)) if s.noisy else 1.0)
    def answer(s, st):
        r = s.d(st["c1"], st["c2"]) / s.thr(st["size_deg"], st["bg_lum"])
        lapse = 0.15 if s.noisy else 0.02
        if s.rng.random() < lapse:
            if st["mode"] == "same_different":
                return "same" if s.rng.random() < .5 else "different"
            return float(s.rng.random())
        if st["mode"] == "same_different":
            return "different" if s.rng.random() < 0.03 + 0.94 * norm.cdf((r - 1) / 0.5) else "same"
        return float(np.clip(r / 3 + s.rng.normal(0, 0.35 if s.noisy else 0.08), 0, 1))

def run(kind, sev, scale, seed, noisy):
    rng = np.random.default_rng([seed, int(sev * 100), int(scale * 100), noisy])
    o = Obs(kind, sev, scale, rng, noisy)
    se = Session(CalibConfig(seed=seed))
    while not se.done:
        st = se.next(); se.answer(st["trial_id"], o.answer(st))
    s = se.summary()
    e = s["effective_severity"]; st = s["params"]
    return dict(kind=kind, sev=sev, scale=scale, seed=seed, noisy=noisy, n=s["n_trials"], width=s["width"],
                dom=s["dominant"], est_sev=max(e), est_e=e, type_probs=s["type_probs"],
                est_k=st["k"]["mean"], sev_lo=st["severity"]["lo"], sev_hi=st["severity"]["hi"],
                p_normal=s["type_probs"].get("normal"))

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--seeds", type=int, default=2); ap.add_argument("--seed-start", type=int, default=0); ap.add_argument("--noisy", type=int, nargs="+", default=[0, 1]); ap.add_argument("--out", default="artifacts/final-validation/phase1")
    a = ap.parse_args(); rows = []; t0 = time.time()
    for noisy in a.noisy:
        for kind in TYPES:
            for sev in (0, .25, .5, .75, 1.0):
                if sev == 0 and kind != "protan": continue
                for scale in (0.7, 1.0, 1.5):
                    for seed in range(a.seed_start, a.seed_start + a.seeds):
                        rows.append(run(kind, sev, scale, seed, noisy))
        print("noisy", noisy, "done", round(time.time() - t0), "s", flush=True)
    pathlib.Path(a.out).mkdir(parents=True, exist_ok=True)
    json.dump(rows, open(f"{a.out}/calib_runs.json", "w"), indent=1)
