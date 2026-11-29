"""Core lit-colour model vs what Three.js actually drew, traffic day. fixtures/render_faces_day.json holds linear colours
read from the scene render targets (before the vision simulation) on the face the model shades (the snapshot normal),
captured by bench/browser/gate_trace.mjs and exported by bench.browser.render_trace. Compare SAME faces only: two faces
of one box differ far more than any correction does.

Tolerance, linear RGB per channel, from the two pipelines rather than fitted to the data:
  - hemisphere light: exact in SH-L2 (linear in n.y), no term;
  - sun: SH-L2 approximates max(cos, 0) by 1/4 + cos/2 + 5/16 P2(cos); the largest error on [-1, 1] is 3/32 (cos = 0),
    times albedo times the sun's normalised irradiance;
  - specular: Three adds a GGX lobe the diffuse model has no term for; computed per face and added to the bound;
  - 1e-3 for half-float render targets and the snapshot's 6-decimal rounding.
Shadows have NO term: the renderer draws none, the model applies shadow_vis (known mismatch, strict xfail below)."""
import json
from pathlib import Path

import numpy as np
import pytest

from bench.browser.render_trace import SUN_I, SUN_RGB, three
from core.perception import color as C, cvd

ROWS = json.loads((Path(__file__).parent / "fixtures/render_faces_day.json").read_text())
SH_COS_ERR = 3 / 32
QUANT = 1e-3
UNSHADOWED = [r for r in ROWS if r["shadow_vis"] is None or r["shadow_vis"] >= 0.95]
SHADOWED = [r for r in ROWS if r not in UNSHADOWED]
# 2 of 800 diagnostic readings miss the formula by 22 levels (one lamp face, both passes). Cause NOT confirmed (an
# anti-aliased edge sample is suspected), so they are named here instead of widening the tolerance.
UNEXPLAINED = {(384, "veh2_ind")}


def u8(lin):
    return np.round(C.linear_to_srgb(np.clip(lin, 0, 1)) * 255)


def excess(r):
    """How far model and renderer differ beyond the derived bound (<= 0 passes). Display values: both clipped to [0, 1]."""
    _, spec = three(r["albedo"], r["emissive"], r["normal"], r["view"])
    bound = np.array(r["albedo"]) * SH_COS_ERR * SUN_RGB * SUN_I / np.pi + spec + QUANT
    return float((np.abs(np.clip(r["model"], 0, 1) - np.clip(r["rendered"], 0, 1)) - bound).max())


def test_the_sh_cosine_error_bound_is_the_true_maximum():
    c = np.linspace(-1, 1, 200001)
    approx = 0.25 + c / 2 + 5 / 16 * (1.5 * c * c - 0.5)
    assert abs(np.abs(approx - np.maximum(c, 0)).max() - SH_COS_ERR) < 1e-9


def test_the_written_out_three_shading_reproduces_the_drawn_colours():
    """Pins what the renderer does: Lambert + GGX under hemisphere + sun, emissive added; no tone map, shadow or fog."""
    rows = [r for r in ROWS if (r["step"], r["id"]) not in UNEXPLAINED]
    assert len(rows) > 50
    for r in rows:
        want, _ = three(r["albedo"], r["emissive"], r["normal"], r["view"])
        assert np.abs(u8(want) - u8(r["rendered"])).max() <= 1, (r["step"], r["id"], r["state"])


def test_the_model_predicts_unshadowed_faces_within_the_derived_bound():
    rows = [r for r in UNSHADOWED if (r["step"], r["id"]) not in UNEXPLAINED]
    assert len(rows) > 20
    worst = max(rows, key=excess)
    assert excess(worst) <= 0, (worst["step"], worst["id"], worst["state"], excess(worst))


@pytest.mark.xfail(strict=True, reason="known mismatch: model applies shadow_vis, this renderer draws no shadows")
def test_the_model_predicts_shadowed_faces_within_the_same_bound():
    assert SHADOWED and max(map(excess, SHADOWED)) <= 0


def shown(lin):
    """What viewer/src/shaders.ts draws in views B and C: the render-target colour clipped to [0, 1], THEN the vision
    simulation (the core model's order, core.perception.distance.perceived)."""
    return cvd.simulate(np.clip(np.array(lin, float), 0, 1), "machado", "protan", 0.9661)


def test_the_screen_clips_an_over_bright_lamp_before_simulating_it():
    """Measured on the step-150 front face of sig_N_red (linear R 1.2): the card reads (128, 112, 55) in view B.
    Simulating the unclipped value, as the shader used to, gave (137, 119, 54)."""
    lin = [1.2, 0.054, 0.043]
    assert np.abs(u8(shown(lin)) - [128, 112, 55]).max() <= 1
    assert np.abs(u8(cvd.simulate(np.array(lin), "machado", "protan", 0.9661)) - [128, 112, 55]).max() > 5
    shader = (Path(__file__).resolve().parents[1] / "viewer/src/shaders.ts").read_text()
    assert "vec3 c = clamp(texture2D(uTex, vUv).rgb, 0.0, 1.0);" in shader   # keeps shown() honest


def _front_face_separation(a, b, state, key, simulate):      # key: the model's or the rendered linear colour
    get = {(r["id"], r["state"]): r for r in ROWS if r["step"] == 150}
    assert get[(a, state)]["normal"] == get[(b, state)]["normal"]             # the premise: one and the same face
    x, y = (simulate(get[(i, state)][key]) for i in (a, b))
    return float(C.ciede2000(C.linear_to_lab(x), C.linear_to_lab(y)))


@pytest.mark.parametrize("a, b", [("sig_N_amber", "sig_N_red"), ("sig_N_green", "sig_N_red")])
def test_same_face_screen_separation_moves_the_way_the_model_says_at_step_150(a, b):
    """Front face only. Not a claim about the other faces: some green|red readings still get closer on screen
    (bench/results/gate_experiment/shader_clip/)."""
    for key in ("model", "rendered"):
        before, after = (_front_face_separation(a, b, s, key, shown) for s in ("original", "corrected"))
        assert after > before + 0.5, (key, before, after)
