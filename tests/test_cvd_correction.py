"""End-to-end /correct regression per CVD kind on a two-colour scene that the observer confuses, solved for a train
observer and checked against perception recomputed from the returned colours. Not a benchmark (train observer)."""
import numpy as np
import pytest

from adapters.synthetic.generator import SynthConfig, generate
from core.allocator import Allocator
from core.observers import Observer
from core.perception import distance as D
from core.server import solve
from core.solver.problem import Problem, Scene

# linear RGB pairs found confusable (dE00 after simulation well below the unsimulated dE00) for each kind
PAIRS = {"protan": ((0.30, 0.12, 0.05), (0.12, 0.17, 0.05)),
         "deutan": ((0.35, 0.12, 0.05), (0.16, 0.20, 0.05)),
         "tritan": ((0.35, 0.25, 0.28), (0.35, 0.28, 0.14))}


def _snap(a, b, twin=True):
    base = next(iter(generate(SynthConfig(n_objects=4, n_frames=1), seed=1)))
    cols = [("sign", a), ("lamp", b)] + ([("sign", a)] if twin else [])
    objs = []
    for i, (cls, c) in enumerate(cols):
        o = base.objects[i]
        objs.append(o.model_copy(update={
            "cls": cls, "state": "on", "albedo_rgb": c, "emissive_rgb": (0.0, 0.0, 0.0), "task_tags": [],
            "bbox": o.bbox.model_copy(update={"x": 0.30 + 0.11 * i, "y": 0.4, "w": 0.1, "h": 0.1})}))
    return base.model_copy(update={"objects": objs, "budget_ms": 5000.0})


@pytest.mark.parametrize("kind", list(PAIRS))
def test_correction_separates_pair_and_matches_reported_de00(kind):
    obs = Observer(f"t-{kind}", "train", "machado", kind, 1.0)
    snap = _snap(*PAIRS[kind])
    before_snap = snap.model_dump_json()
    ov = solve(snap, obs, {obs.id: obs})
    assert snap.model_dump_json() == before_snap                      # the reference scene is untouched

    scene = Scene.from_snapshot(snap)
    fixed = Scene.from_snapshot(snap.model_copy(update={"objects": [
        o.model_copy(update={"albedo_rgb": p.albedo, "emissive_rgb": p.emissive})
        for o, p in zip(snap.objects, ov.palette_overrides)]}))
    i, j = 0, 1
    d0 = scene.graph(obs).D[i, j]
    d1 = fixed.graph(obs).D[i, j]                                     # recomputed from what the renderer receives
    plain = D.pair_distance(scene.colors[i], scene.colors[j])
    assert d0 < plain                                                 # the simulation removes contrast
    assert not np.allclose(fixed.colors[:2], scene.colors[:2], atol=1e-3)

    pair = next(p for p in ov.confusion_pairs if set(p.ids) == {scene.ids[i], scene.ids[j]})
    assert pair.de00_before == pytest.approx(d0, abs=1e-6)
    assert pair.de00_after == pytest.approx(d1, abs=0.05)
    assert d1 > d0 + 1.0
    # objects 0 and 2 share one palette entry: identical by design, never reported as a confusion
    assert all(set(p.ids) != {scene.ids[0], scene.ids[2]} for p in ov.confusion_pairs)
    assert ov.palette_overrides[0].albedo == pytest.approx(ov.palette_overrides[2].albedo, abs=1e-6)


def test_correction_depends_on_observer_kind():
    snap = _snap(*PAIRS["deutan"], twin=False)
    out = {}
    for kind in PAIRS:
        obs = Observer(f"t-{kind}", "train", "machado", kind, 1.0)
        out[kind] = np.array([p.albedo for p in solve(snap, obs, {obs.id: obs}).palette_overrides])
    assert not np.allclose(out["deutan"], out["tritan"], atol=1e-3)
    assert not np.allclose(out["protan"], out["tritan"], atol=1e-3)


def test_group_cache_is_never_shared_between_observers():
    """One server allocator serves every observer: a cached correction is only reusable for the same solver observers."""
    snap = _snap(*PAIRS["protan"], twin=False)
    a, b = (Observer(f"t-{k}", "train", "machado", k, 1.0) for k in ("protan", "deutan"))
    milder = Observer("t-mild", "train", "machado", "protan", 0.9)
    for o in (a, b, milder):                          # all three confuse the pair, so all three want a correction
        g = Scene.from_snapshot(snap).graph(o)
        assert g.D[0, 1] < g.tau[0, 1], o.id
    alloc = Allocator()
    solve(snap, a, {a.id: a}, alloc=alloc)
    hits = lambda o: alloc.plan(Problem(Scene.from_snapshot(snap), [o]), 5000.0).hits
    assert hits(a)                                    # the same observer still reuses its own corrections
    assert not hits(b)                                # another CVD type does not
    assert not hits(milder)                           # nor does another severity
    shared = solve(snap, b, {b.id: b}, alloc=alloc)
    fresh = solve(snap, b, {b.id: b}, alloc=Allocator())
    for p, q in zip(shared.palette_overrides, fresh.palette_overrides):
        assert p.albedo == pytest.approx(q.albedo, abs=1e-6)


def test_distinguishable_colours_are_left_alone():
    obs = Observer("t-deutan", "train", "machado", "deutan", 1.0)
    snap = _snap((0.8, 0.8, 0.8), (0.02, 0.02, 0.02), twin=False)
    ov = solve(snap, obs, {obs.id: obs})
    assert not ov.confusion_pairs
    for o, p in zip(snap.objects, ov.palette_overrides):
        assert p.albedo == pytest.approx(o.albedo_rgb, abs=1e-9)
