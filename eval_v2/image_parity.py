"""Phase 3E: parity fixtures for viewer/src/live/imageMetrics.ts. Deterministic synthetic image pairs (seeded), reference values from
scipy (uniform_filter / gaussian_filter) and from eval/addendum2.layered_contrast itself. SSIM reference = skimage.metrics.structural_similarity's
documented algorithm (uniform 7x7, sample covariance, crop 3) written with scipy, because scikit-image is not installed here: if it is, the
result is cross-checked against skimage and the fixture says so.
  .venv/Scripts/python eval_v2/image_parity.py"""
from __future__ import annotations
import json
import sys
from pathlib import Path
import numpy as np
from scipy.ndimage import uniform_filter

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "eval"))
OUT = ROOT / "viewer" / "src" / "live" / "fixtures" / "image"


def enc(l):
    x = np.clip(l, 0, 1); return np.where(x <= 0.0031308, 12.92 * x, 1.055 * x ** (1 / 2.4) - 0.055)


def to8(l): return (enc(l) * 255 + 0.5).astype(np.uint8)


def ssim_ref(A, D):
    a, b = to8(A).astype(float), to8(D).astype(float); np_ = 49; cov = np_ / (np_ - 1); C1, C2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2; pad = 3; out = []
    for c in range(3):
        x, y = a[..., c], b[..., c]
        ux, uy, uxx, uyy, uxy = (uniform_filter(v, size=7) for v in (x, y, x * x, y * y, x * y))
        vx, vy, vxy = cov * (uxx - ux * ux), cov * (uyy - uy * uy), cov * (uxy - ux * uy)
        S = ((2 * ux * uy + C1) * (2 * vxy + C2)) / ((ux ** 2 + uy ** 2 + C1) * (vx + vy + C2))
        out.append(S[pad:-pad, pad:-pad].mean())
    return float(np.mean(out))


def layered(A, D):
    # eval/addendum2.layered_contrast (copied verbatim: importing the module pulls in the whole offline evaluation stack)
    from scipy.ndimage import gaussian_filter
    sig = (1, 2, 4, 8)
    def layers(Y):
        prev = Y; out = []
        for s in sig: cur = gaussian_filter(Y, s); out.append(prev - cur); prev = cur
        return out
    Ya, Yd = A @ [0.2126, 0.7152, 0.0722], D @ [0.2126, 0.7152, 0.0722]; ba, bd = layers(Ya), layers(Yd); rng = max(Ya.max() - Ya.min(), 1e-6); r = {}
    for s, a, d in zip(sig, ba, bd):
        m = np.abs(a).mean() + 1e-12; mask = np.abs(a) > 0.01 * rng
        r[f"ldr_diff_s{s}"] = float(np.abs(d - a).mean() / m); r[f"ratio_s{s}"] = float(np.abs(d).mean() / m); r[f"reversal_s{s}"] = float((np.sign(d[mask]) != np.sign(a[mask])).mean()) if mask.any() else 0.0
    for q in ("ldr_diff", "ratio", "reversal"): r[q] = float(np.mean([r[f"{q}_s{s}"] for s in sig]))
    return r


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    try:
        from skimage.metrics import structural_similarity as sk
        cross = True
    except ImportError:
        sk = None; cross = False
    cases = []
    for k, (w, h, noise, shift) in enumerate([(48, 40, 0.02, 0.0), (61, 37, 0.10, 0.15), (33, 33, 0.0, 0.3)]):
        rng = np.random.default_rng(20261205 + k)
        yy, xx = np.mgrid[0:h, 0:w]
        A = np.stack([0.5 + 0.4 * np.sin(xx / 5.0 + c) * np.cos(yy / 7.0 - c) for c in range(3)], -1) ** 2
        A[h // 4: h // 2, w // 4: w // 2] = [0.8, 0.2, 0.1]
        D = np.clip(A + rng.normal(0, noise, A.shape), 0, 1)
        D[h // 4: h // 2, w // 4: w // 2] = np.clip(D[h // 4: h // 2, w // 4: w // 2] * (1 - shift) + shift * np.array([0.1, 0.5, 0.2]), 0, 1)
        ref = ssim_ref(A, D)
        if cross:
            x = sk(to8(A), to8(D), channel_axis=2, data_range=255); assert abs(x - ref) < 1e-9, (x, ref)
        rgba = lambda M: np.concatenate([M, np.ones((h, w, 1))], -1).astype(np.float32)
        a32, d32 = rgba(A), rgba(D)
        # the reference sees exactly the float32 values the TypeScript gets
        A32, D32 = a32[..., :3].astype(np.float64), d32[..., :3].astype(np.float64)
        cases.append(dict(w=w, h=h, a=a32.ravel().tolist(), d=d32.ravel().tolist(), ssim=ssim_ref(A32, D32), contrast=layered(A32, D32)))
    (OUT / "cases.json").write_text(json.dumps(dict(skimage_cross_checked=cross, cases=cases)))
    print("wrote", OUT / "cases.json", "skimage cross-check:", cross)


if __name__ == "__main__":
    main()
