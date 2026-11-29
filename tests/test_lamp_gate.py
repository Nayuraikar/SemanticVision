"""Product gate: safety-lamp corrections are accepted or rejected under the SELECTED observer. Colours here are test
inputs (hand-made candidates, plus captured viewer requests in fixtures/gate_captured.json); the gate itself reads only
class, tags, emission and the observer."""
import json
from pathlib import Path

import numpy as np
import pytest
from fastapi.testclient import TestClient

from adapters.synthetic.generator import SynthConfig, generate
from core.gate import MIN_GAIN, gate_lamps
from core.observers import Observer
from core.server import create_app, observer_table
from core.solver.problem import Scene
from protocol.models import Overrides, PaletteOverride, Snapshot

RED, GREEN, OFF = (0.6, 0.02, 0.01), (0.02, 0.85, 0.4), (0.0, 0.0, 0.0)
AMBER, DARKER = (0.3, 0.18, 0.02), (0.08, 0.05, 0.0)
SIG = ["signal"]
PROTAN = Observer("t-protan", "train", "machado", "protan", 1.0)
TYPICAL = Observer("t-mild", "heldout", "brettel", "protan", 0.1)   # same type, far milder
TRITAN = Observer("t-tritan", "train", "machado", "tritan", 1.0)


def _snap(*specs):
    base = next(iter(generate(SynthConfig(n_objects=12, n_frames=1), seed=1)))
    objs = []
    for i, (oid, cls, tags, alb, em) in enumerate(specs):
        o = base.objects[i]
        objs.append(o.model_copy(update={
            "id": oid, "cls": cls, "state": "on" if max(em) > 0 else "off", "task_tags": list(tags), "albedo_rgb": alb,
            "emissive_rgb": em, "bbox": o.bbox.model_copy(update={"x": 0.2 + 0.05 * i, "y": 0.4, "w": 0.04, "h": 0.04})}))
    return base.model_copy(update={"objects": objs, "budget_ms": 5000.0})


def _scene_snap():
    return _snap(("red_on", "light", SIG, (0.25, 0.02, 0.02), RED), ("amber_off", "indicator", SIG, AMBER, OFF),
                 ("green_on", "light", SIG, (0.02, 0.2, 0.08), GREEN), ("wall", "building", [], (0.42, 0.2, 0.12), OFF))


def _candidate(snap, **change):
    """Overrides that leave everything original except `change`: id -> (albedo, emissive)."""
    return Overrides(frame=snap.frame, palette_overrides=[PaletteOverride(
        id=o.id, albedo=change.get(o.id, (o.albedo_rgb, 0))[0],
        emissive=change[o.id][1] if o.id in change else o.emissive_rgb) for o in snap.objects])


def _colours(ov):
    return {p.id: (tuple(p.albedo), tuple(p.emissive)) for p in ov.palette_overrides}


def _distances(snap, ov, obs):
    po = _colours(ov)
    after = snap.model_copy(update={"objects": [
        o.model_copy(update={"albedo_rgb": po[o.id][0], "emissive_rgb": po[o.id][1]}) for o in snap.objects]})
    a, b = Scene.from_snapshot(snap), Scene.from_snapshot(after)
    return a.graph(obs), a.graph(obs, b.colors), {n: k for k, n in enumerate(a.ids)}


def _originals(snap):
    return {o.id: (tuple(o.albedo_rgb), tuple(o.emissive_rgb)) for o in snap.objects}


def test_a_beneficial_correction_of_a_confusing_pair_is_kept():
    snap = _scene_snap()
    cand = _candidate(snap, amber_off=(DARKER, OFF))
    g0, g1, i = _distances(snap, cand, PROTAN)
    a, b = i["red_on"], i["amber_off"]
    assert g0.D[a, b] < g0.tau[a, b] and g1.D[a, b] > g0.D[a, b] + 0.5        # the premise
    out, rep = gate_lamps(snap, cand, PROTAN)
    assert _colours(out)["amber_off"] == (DARKER, OFF)
    assert rep.kept == ["amber_off"] and rep.confusing >= 1 and not rep.reverted


def test_an_already_distinguishable_observer_gets_no_correction_and_exact_originals():
    snap = _scene_snap()
    g = Scene.from_snapshot(snap).graph(TYPICAL)
    sc = Scene.from_snapshot(snap)
    assert not (np.triu(sc.informative & (g.weight > 0)) & (g.D < g.tau)).any()     # premise: nothing confused
    cand = _candidate(snap, amber_off=(DARKER, OFF), red_on=((0.25, 0.02, 0.02), (0.5, 0.05, 0.04)))
    out, rep = gate_lamps(snap, cand, TYPICAL)
    assert _colours(out) == _originals(snap)                                        # byte-exact, not merely close
    assert rep.confusing == 0 and not rep.kept and sorted(rep.reverted) == ["amber_off", "red_on"]


def test_a_correction_cannot_make_a_distinguishable_pair_confusing():
    snap = _scene_snap()
    green = next(o for o in snap.objects if o.id == "green_on")
    cand = _candidate(snap, amber_off=(green.albedo_rgb, green.emissive_rgb))   # "fixes" red, copies the green lamp
    g0, g1, i = _distances(snap, cand, PROTAN)
    a, b, r = i["amber_off"], i["green_on"], i["red_on"]
    assert g0.D[a, b] >= g0.tau[a, b] and g1.D[a, b] < g1.tau[a, b] and g1.D[a, r] > g0.D[a, r]
    out, rep = gate_lamps(snap, cand, PROTAN)
    assert _colours(out) == _originals(snap) and rep.reverted == ["amber_off"]


def test_a_change_that_helps_no_confusing_pair_is_dropped_but_the_useful_one_stays():
    snap = _scene_snap()
    cand = _candidate(snap, amber_off=(DARKER, OFF), green_on=((0.02, 0.2, 0.08), (0.02, 0.75, 0.38)),
                      wall=((0.2, 0.2, 0.2), OFF))
    out, rep = gate_lamps(snap, cand, PROTAN)
    got = _colours(out)
    assert got["amber_off"] == (DARKER, OFF) and got["green_on"] == _originals(snap)["green_on"]
    assert got["wall"] == ((0.2, 0.2, 0.2), OFF)                      # the gate only judges safety lamps
    assert rep.kept == ["amber_off"] and rep.reverted == ["green_on"]


def test_a_candidate_that_worsens_the_confusing_pair_is_rejected():
    snap = _scene_snap()
    red = next(o for o in snap.objects if o.id == "red_on")
    cand = _candidate(snap, amber_off=(red.albedo_rgb, red.emissive_rgb))
    out, _ = gate_lamps(snap, cand, PROTAN)
    assert _colours(out)["amber_off"] == _originals(snap)["amber_off"]


def test_the_decision_follows_observer_and_severity():
    snap = _scene_snap()
    cand = _candidate(snap, amber_off=(DARKER, OFF))
    kept = {o.id: gate_lamps(snap, cand, o)[1].kept for o in (PROTAN, TYPICAL, TRITAN, PROTAN)}
    assert kept == {"t-protan": ["amber_off"], "t-mild": [], "t-tritan": []}
    assert _colours(cand)["amber_off"] == (DARKER, OFF)               # the candidate itself is never modified


def test_endpoint_gates_under_the_selected_observer_with_no_stale_decision(tmp_path):
    app = create_app(gt_dir=tmp_path / "gt")
    client = TestClient(app)
    strong = next(o for o in app.state.corrector.table.values() if o.id == "tr-0-001")
    mild = next(o for o in app.state.corrector.table.values() if o.id == "he-0-007")
    snap = _scene_snap()

    def post(o):
        s = snap.model_copy(update={"observer_id": o.id})
        r = client.post("/correct", content=s.model_dump_json(by_alias=True), headers={"content-type": "application/json"})
        assert r.status_code == 200, r.text
        return Overrides.model_validate(r.json())

    first, other, again = post(strong), post(mild), post(strong)
    assert _colours(first) == _colours(again)
    orig = _originals(snap)
    for o, ov in ((strong, first), (mild, other)):
        sc = Scene.from_snapshot(snap)
        g0, g1, _ = _distances(snap, ov, o)
        inf = np.triu(sc.informative)
        assert not (inf & (g0.D >= g0.tau) & (g1.D < g1.tau)).any()  # nothing distinguishable became confusing
        flag = next(f for f in ov.diagnostics.fallback_flags if f.startswith("lamp_gate:"))
        if not (inf & (g0.weight > 0) & (g0.D < g0.tau)).any():
            assert "confusing=0,kept=0" in flag
            assert all(_colours(ov)[k] == orig[k] for k in ("red_on", "amber_off", "green_on"))
        idx = {n: k for k, n in enumerate(sc.ids)}
        for p in ov.confusion_pairs:                                  # reported values describe the gated colours
            assert abs(p.de00_after - g1.D[idx[p.ids[0]], idx[p.ids[1]]]) < 1e-6


def test_entries_that_only_justify_each_other_are_reverted_when_nothing_benefits():
    """A near-swap: reverting either lamp alone breaks the a|b pair, yet no confusing pair gains more than MIN_GAIN."""
    a, b, c = (0.7737, 0.3512, 0.2714), (0.647, 0.2432, 0.2246), (0.7169, 0.2925, 0.2486)
    snap = _snap(("a", "light", SIG, (0.01,) * 3, a), ("b", "indicator", SIG, (0.011,) * 3, b),
                 ("c", "light", SIG, (0.012,) * 3, c))
    cand = _candidate(snap, a=((0.01,) * 3, (0.6429, 0.2403, 0.2232)), b=((0.011,) * 3, (0.7771, 0.3547, 0.2728)))
    g0, g1, _ = _distances(snap, cand, PROTAN)
    assert g0.D[0, 1] >= g0.tau[0, 1] and g1.D[0, 1] >= g1.tau[0, 1]                       # the premise
    assert all(g0.D[p] < g0.tau[p] and 0 <= g1.D[p] - g0.D[p] <= MIN_GAIN for p in ((0, 2), (1, 2)))
    out, rep = gate_lamps(snap, cand, PROTAN)
    assert _colours(out) == _originals(snap) and not rep.kept and rep.reverted == ["a", "b"]


@pytest.mark.parametrize("change", [{}, {"amber_off": "red_on"}, {"amber_off": "red_on", "green_on": "red_on"}])
def test_an_already_confusing_original_with_no_valid_correction_returns_exact_originals(change):
    snap = _scene_snap()
    orig = _originals(snap)
    out, rep = gate_lamps(snap, _candidate(snap, **{k: orig[v] for k, v in change.items()}), PROTAN)
    assert rep.confusing >= 1 and rep.unmet == rep.confusing and not rep.kept    # the original is invalid and stays so
    assert _colours(out) == orig


def test_severity_alone_changes_the_decision():
    snap = _scene_snap()
    cand = _candidate(snap, amber_off=(DARKER, OFF))
    weak = Observer("t-protan-weak", "train", "machado", "protan", 0.1)
    assert [gate_lamps(snap, cand, o)[1].kept for o in (PROTAN, weak, PROTAN)] == [["amber_off"], [], ["amber_off"]]


@pytest.mark.parametrize("copy_green", [False, True])
def test_lamps_sharing_a_palette_entry_are_kept_or_reverted_together(copy_green):
    snap = _snap(("red_on", "light", SIG, (0.25, 0.02, 0.02), RED), ("amber_off", "indicator", SIG, AMBER, OFF),
                 ("green_on", "light", SIG, (0.02, 0.2, 0.08), GREEN), ("amber_off2", "indicator", SIG, AMBER, OFF))
    sc = Scene.from_snapshot(snap)
    assert sc.groups[1] == sc.groups[3]                                                    # the premise
    new = _originals(snap)["green_on"] if copy_green else (DARKER, OFF)
    cand = _candidate(snap, amber_off=new, amber_off2=new)
    out, rep = gate_lamps(snap, cand, PROTAN)
    both = ["amber_off", "amber_off2"]
    assert (rep.reverted, rep.kept) == ((both, []) if copy_green else ([], both))
    g0, g1, _ = _distances(snap, out, PROTAN)
    assert not (np.triu(sc.informative) & (g0.D >= g0.tau) & (g1.D < g1.tau)).any()


def test_one_session_switching_observers_never_reuses_a_gate_decision(tmp_path):
    client = TestClient(create_app(gt_dir=tmp_path / "gt"))
    snap = _scene_snap().model_copy(update={"session_id": "same"})

    def post(oid):
        r = client.post("/correct", content=snap.model_copy(update={"observer_id": oid}).model_dump_json(by_alias=True),
                        headers={"content-type": "application/json"})
        assert r.status_code == 200, r.text
        ov = Overrides.model_validate(r.json())
        return _colours(ov), next(f for f in ov.diagnostics.fallback_flags if f.startswith("lamp_gate:"))

    seq = [post(o) for o in ("tr-0-001", "he-0-007", "tr-0-001")]
    assert "confusing=0,kept=0" not in seq[0][1] and "confusing=0,kept=0" not in seq[2][1]
    assert "confusing=0,kept=0" in seq[1][1]
    assert all(seq[1][0][k] == _originals(snap)[k] for k in ("red_on", "amber_off", "green_on"))


CAPTURED = Path(__file__).parent / "fixtures/gate_captured.json"   # real viewer requests + frozen ungated candidates
PRESETS = {"tr-0-001": ("machado", "protan", 0.9661), "he-0-007": ("vienot", "deutan", 0.2116),
           "tr-0-003": ("machado", "tritan", 0.9406)}


def _captured(step):
    d = json.loads(CAPTURED.read_text())[str(step)]
    return Snapshot.model_validate({**d["snapshot"], "session_id": None}), Overrides.model_validate(d["candidate"])


def _preset(oid):
    o = observer_table()[oid]
    assert (o.model, o.kind, round(o.severity, 4)) == PRESETS[oid]
    return o


def _assert_protected(snap, ov, obs):
    g0, g1, _ = _distances(snap, ov, obs)
    inf = np.triu(Scene.from_snapshot(snap).informative)
    assert not (inf & (g0.D >= g0.tau) & (g1.D < g1.tau)).any()      # distinguishable stays distinguishable
    assert not (inf & (g0.D < g0.tau) & (g1.D < g0.D - 1e-5)).any()  # confusing never closer


@pytest.mark.parametrize("step, lens, lit", [(150, "sig_N_amber", "sig_N_red"), (384, "veh0_ind", "veh0_brake")])
def test_a_small_partner_gain_does_not_discard_a_more_useful_safe_change(step, lens, lit):
    snap, cand = _captured(step)
    obs = _preset("tr-0-001")
    out, rep = gate_lamps(snap, cand, obs)
    only_lit = cand.model_copy(update={"palette_overrides": [
        p for p in cand.palette_overrides if p.id == lit]})            # what the previous gate left on this pair
    g0, ga, i = _distances(snap, out, obs)
    _, gl, _ = _distances(snap, only_lit.model_copy(update={"palette_overrides": only_lit.palette_overrides + [
        PaletteOverride(id=o.id, albedo=o.albedo_rgb, emissive=o.emissive_rgb) for o in snap.objects if o.id != lit]}), obs)
    a, b = i[lens], i[lit]
    assert g0.D[a, b] < g0.tau[a, b] and gl.D[a, b] > g0.D[a, b] + MIN_GAIN      # premise: lit alone "improves" it
    assert lens in rep.kept and ga.D[a, b] > gl.D[a, b] + MIN_GAIN
    assert _colours(out)[lens] == _colours(cand)[lens]
    _assert_protected(snap, out, obs)


@pytest.mark.parametrize("step", [150, 384])
def test_captured_requests_are_judged_per_observer(step):
    snap, cand = _captured(step)
    lamps = [o.id for o in snap.objects if o.cls in ("light", "indicator") and {"signal", "hazard"} & set(o.task_tags)]
    for oid in ("he-0-007", "tr-0-003"):                    # nothing confusing for these: byte-exact originals
        out, rep = gate_lamps(snap, cand, _preset(oid))
        assert rep.confusing == 0 and not rep.kept
        assert all(_colours(out)[k] == _originals(snap)[k] for k in lamps)
    for kind in ("protan", "deutan", "tritan"):             # full severity: whatever is kept respects the protections
        obs = Observer(f"t-{kind}", "train", "machado", kind, 1.0)
        out, rep = gate_lamps(snap, cand, obs)
        _assert_protected(snap, out, obs)
        if rep.confusing == 0:
            assert not rep.kept


@pytest.mark.parametrize("extra_gain_kept", [True, False])
def test_a_lamp_shared_by_two_confusing_pairs(extra_gain_kept):
    """amber_off is confused with both reds. A darker amber is kept; a sub-MIN_GAIN nudge is not."""
    snap = _snap(("red_on", "light", SIG, (0.25, 0.02, 0.02), RED), ("amber_off", "indicator", SIG, AMBER, OFF),
                 ("red_on2", "light", SIG, (0.25, 0.021, 0.02), (0.58, 0.02, 0.01)))
    new = DARKER if extra_gain_kept else (0.303, 0.1818, 0.0202)       # 1 % brighter: slightly away from both reds
    cand = _candidate(snap, amber_off=(new, OFF))
    g0, g1, i = _distances(snap, cand, PROTAN)
    a, pairs = i["amber_off"], [i["red_on"], i["red_on2"]]
    assert all(g0.D[a, r] < g0.tau[a, r] for r in pairs)
    gains = [g1.D[a, r] - g0.D[a, r] for r in pairs]
    assert min(gains) > MIN_GAIN if extra_gain_kept else 0 < max(gains) <= MIN_GAIN
    out, rep = gate_lamps(snap, cand, PROTAN)
    assert rep.kept == (["amber_off"] if extra_gain_kept else [])
    assert extra_gain_kept or _colours(out) == _originals(snap)
    _assert_protected(snap, out, PROTAN)


def test_research_path_is_not_gated(tmp_path):
    """Benchmarks call core.server.solve / Corrector directly: those never consult the gate."""
    app = create_app(gt_dir=tmp_path / "gt", lamp_gate=False)
    s = _scene_snap().model_copy(update={"observer_id": "tr-0-001"})
    r = TestClient(app).post("/correct", content=s.model_dump_json(by_alias=True),
                             headers={"content-type": "application/json"})
    assert not any(f.startswith("lamp_gate:") for f in r.json()["diagnostics"]["fallback_flags"])
    raw = app.state.corrector(Snapshot.model_validate(s.model_dump()))
    assert not any(f.startswith("lamp_gate:") for f in raw.diagnostics.fallback_flags)
