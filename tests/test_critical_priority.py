"""Safety-lamp priority: which lamp pairs are targets, that confused ones are planned first, and the no-new-confusion
guard. Colours below are test inputs; the pipeline only reads class, tags and emission."""
import numpy as np

from adapters.synthetic.generator import SynthConfig, generate
from core.allocator import Allocator
from core.allocator.allocator import guard_priority, priority_groups
from core.observers import Observer
from core.perception import color as C
from core.server import solve
from core.solver.problem import Problem, Scene, SolverConfig

RED, GREEN, OFF = (0.6, 0.02, 0.01), (0.02, 0.85, 0.4), (0.0, 0.0, 0.0)     # a dim lit red: protan confuses it
PROTAN = Observer("t-protan", "train", "machado", "protan", 1.0)


def _snap(*specs):
    """specs: (id, class, state, tags, albedo, emissive), laid out side by side (all adjacent)."""
    base = next(iter(generate(SynthConfig(n_objects=12, n_frames=1), seed=1)))
    objs = []
    for i, (oid, cls, state, tags, alb, em) in enumerate(specs):
        o = base.objects[i]
        objs.append(o.model_copy(update={
            "id": oid, "cls": cls, "state": state, "task_tags": list(tags), "albedo_rgb": alb, "emissive_rgb": em,
            "bbox": o.bbox.model_copy(update={"x": 0.2 + 0.05 * i, "y": 0.4, "w": 0.04, "h": 0.04})}))
    return base.model_copy(update={"objects": objs, "budget_ms": 5000.0})


def _lamps():
    sig = ["signal"]
    return _snap(("sig_red_on", "light", "red", sig, (0.25, 0.02, 0.02), RED),
                 ("brake_on", "indicator", "on", sig, (0.3, 0.02, 0.02), RED),
                 ("sig_green_on", "light", "green", sig, (0.02, 0.2, 0.08), GREEN),
                 ("amber_off", "indicator", "off", sig, (0.3, 0.18, 0.02), OFF),
                 ("red_off", "light", "off", sig, (0.25, 0.02, 0.02), OFF),
                 ("wall", "building", "default", [], (0.42, 0.2, 0.12), OFF))


def test_only_lamp_pairs_that_carry_information_are_targets():
    sc = Scene.from_snapshot(_lamps())
    g = sc.graph(PROTAN)
    i = {n: k for k, n in enumerate(sc.ids)}
    target = lambda a, b: g.weight[i[a], i[b]] > 0
    assert target("sig_red_on", "sig_green_on")          # which signal is it
    assert target("sig_red_on", "amber_off")             # is it on
    assert target("brake_on", "red_off")                 # is the brake on
    assert not target("sig_red_on", "brake_on")          # same light, same meaning
    assert not target("amber_off", "red_off")            # nothing is lit
    assert target("amber_off", "wall")                   # pairs with non-lamps are unchanged
    assert not sc.informative[i["amber_off"], i["wall"]]
    again = Allocator.with_entering(sc, _lamps(), {"red_off": [0.2, 0.4, 0.3, 0.1]})
    assert not (again.adjacency & again.neutral).any()   # predicted boxes cannot bring neutral pairs back


def test_same_meaning_lamps_are_not_pushed_apart():
    snap = _snap(("sig_red_on", "light", "red", ["signal"], (0.25, 0.02, 0.02), RED),
                 ("brake_on", "indicator", "on", ["signal"], (0.3, 0.02, 0.02), RED))
    ov = solve(snap, PROTAN, {PROTAN.id: PROTAN}, alloc=Allocator())
    assert not ov.confusion_pairs
    for o, p in zip(snap.objects, ov.palette_overrides):
        assert np.allclose(p.albedo, o.albedo_rgb) and np.allclose(p.emissive, o.emissive_rgb)


def test_lit_safety_lamps_keep_their_colour_and_unlit_lenses_separate():
    snap = _snap(("sig_red_on", "light", "red", ["signal"], (0.25, 0.02, 0.02), RED),
                 ("amber_off", "indicator", "off", ["signal"], (0.3, 0.18, 0.02), OFF))
    sc = Scene.from_snapshot(snap)
    assert sc.protected.tolist() == [True, False]
    assert sc.graph(PROTAN).D[0, 1] < sc.graph(PROTAN).tau[0, 1]
    ov = solve(snap, PROTAN, {PROTAN.id: PROTAN}, alloc=Allocator())
    after = Scene.from_snapshot(snap.model_copy(update={"objects": [
        o.model_copy(update={"albedo_rgb": p.albedo, "emissive_rgb": p.emissive})
        for o, p in zip(snap.objects, ov.palette_overrides)]}))
    moved = C.ciede2000(C.linear_to_lab(sc.colors), C.linear_to_lab(after.colors))
    assert moved[0] <= SolverConfig().delta_mem + 0.1 < moved[1]
    assert after.graph(PROTAN).D[0, 1] >= after.graph(PROTAN).tau[0, 1]


def _confused_lamps():
    snap = _lamps()
    sc = Scene.from_snapshot(snap)
    pb = Problem(sc, [PROTAN])
    D0 = pb.distance_tensor(pb.lab0[None])
    low = pb.priority & (D0[0] < pb.tau).any(0)
    assert low.any(), "the fixture needs a lamp pair that full protanopia confuses"
    return snap, pb, D0, low


def test_confused_lamp_groups_are_planned_even_when_the_cost_estimate_says_no():
    _, pb, D0, low = _confused_lamps()
    crit = priority_groups(pb, D0)
    assert set(crit) == set(pb.pairs[low].ravel())
    al = Allocator(floor_groups=0)
    plan = al.plan(pb, al.overhead_ms + 1e-3)            # next to no budget: the knapsack alone picks nothing costly
    al.apply_floor(plan)
    assert (plan.tiers[crit] > 0).all()
    none = al.plan(pb, 0.0)
    assert (al.apply_floor(none).tiers == 0).all()       # no budget at all still means no work


def test_guard_reverts_a_new_lamp_confusion():
    snap, *_ = _confused_lamps()
    pb = Problem(Scene.from_snapshot(snap), [PROTAN], SolverConfig(delta=100.0, delta_mem=100.0))  # wide: bad palettes possible
    D0 = pb.distance_tensor(pb.lab0[None])
    k = np.flatnonzero(pb.priority & (D0[0] >= pb.tau).all(0))
    assert len(k)
    a, b = pb.pairs[k[0]]
    bad = pb.lab0.copy()
    bad[a] = pb.lab0[b]                                  # a "correction" that paints one lamp like the other
    fixed, reverted = guard_priority(pb, D0, bad)
    assert int(a) in reverted and np.allclose(fixed[a], pb.lab0[a])
    same, nothing = guard_priority(pb, D0, pb.lab0)
    assert not nothing and np.allclose(same, pb.lab0)
