import numpy as np
import pytest

import core.allocator.allocator as A
from core.allocator.allocator import Allocator, guard_confusion
from core.observers import train_observers
from core.solver.problem import Problem, Scene, SolverConfig
from core.solver.solver import display_colors
from protocol.models import Snapshot
from tests.test_perf_identity import load


def problem(n=80):
    snap = Snapshot.model_validate(load("market"))
    snap = snap.model_copy(update={"objects": snap.objects[:n]})
    return Problem(Scene.from_snapshot(snap), train_observers(8, 0)[:3], SolverConfig())


def new_confusions(pb, colors):
    sc = pb.scene
    adj = np.triu(sc.adjacency, 1) & (sc.groups[:, None] != sc.groups[None, :])
    fine, bad = np.ones_like(adj), np.zeros_like(adj)
    for o in pb.obs:
        g0, g1 = sc.graph(o), sc.graph(o, colors)
        fine &= g0.D >= g0.tau
        bad |= g1.D < g1.tau
    return int((adj & fine & bad).sum())


def test_random_palette_ends_without_new_confusion():
    pb = problem()
    rng = np.random.default_rng(0)
    P = pb.project((pb.lab0 + rng.uniform(-1, 1, pb.lab0.shape) * pb.delta[:, None])[None])[0]
    assert new_confusions(pb, display_colors(pb, P)) > 0
    Q, back = guard_confusion(pb, P)
    assert back and new_confusions(pb, display_colors(pb, Q)) == 0
    assert np.array_equal(Q[back], pb.lab0[back])
    kept = np.setdiff1d(np.arange(pb.E), back)
    assert np.array_equal(Q[kept], P[kept])


def test_original_palette_is_untouched():
    pb = problem()
    Q, back = guard_confusion(pb, pb.lab0)
    assert back == [] and np.array_equal(Q, pb.lab0)


def test_guard_is_disabled_in_the_live_path(monkeypatch):
    assert A.GUARD_CONFUSION is False
    monkeypatch.setattr(A, "guard_confusion", lambda pb, P: pytest.fail("disabled guard was called"))
    pb = problem()
    Allocator().solve(pb.scene, pb.obs, SolverConfig(budget_ms=500.0))


def test_solve_enforces_the_guard_when_enabled(monkeypatch):
    monkeypatch.setattr(A, "GUARD_CONFUSION", True)
    pb = problem()
    sol, _ = Allocator().solve(pb.scene, pb.obs, SolverConfig(budget_ms=500.0))
    assert new_confusions(pb, sol.colors) == 0
