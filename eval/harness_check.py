"""Harness verification: rendered B/C panes (screenshot) vs offline M1 simulation of A/D from the same render targets. Needs servers."""
import sys, json, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from pwlib import *
from capture import settle_cam, srgb8
from f_pw import pane_crops
from observers import m1_apply
from colours import lin
from playwright.sync_api import sync_playwright
OUT = ROOT / "eval" / "results" / "harness_check.json"
res = {}
with sync_playwright() as pw:
    ctx, page = launch(pw, "hc"); page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
    for kind, sev in (("deutan", 0.7), ("tritan", 0.7)):
        set_prefs(page, "enhanced"); set_observer_ui(page, kind, sev); set_prefs(page, "enhanced")
        open_scene(page, "road"); to_experience(page); set_camera(page, 120); settle_cam(page, sev)
        L = read_levels(page); A, B, C, D = pane_crops(page)
        h, w = min(A.shape[0], L["h"] - 6), min(A.shape[1], L["w"] - 6)
        sl = (slice(3, 3 + h), slice(3, 3 + w)); a8, d8 = srgb8(L["before"])[sl].astype(float), srgb8(L["after"])[sl].astype(float)
        b_off = srgb8(m1_apply(L["before"], kind, sev))[sl].astype(float); c_off = srgb8(m1_apply(L["after"], kind, sev))[sl].astype(float)
        m = lambda x, y: round(float(np.abs(x[:h, :w] - y[:h, :w]).mean()), 3)
        res[f"{kind}{sev}"] = dict(pane_A_vs_A=m(A, a8), pane_B_vs_offlineB=m(B, b_off), pane_C_vs_offlineC=m(C, c_off), pane_D_vs_D=m(D, d8), control_B_vs_A=m(B, a8), size=[h, w])
        print(res, flush=True)
    ctx.close()
OUT.write_text(json.dumps(res, indent=1))
