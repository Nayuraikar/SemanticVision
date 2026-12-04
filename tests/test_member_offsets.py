import numpy as np

from core.observers import train_observers
from core.perception import color as C
from core.solver.problem import Problem, Scene, SolverConfig
from core.solver.solver import changed_groups, display_colors
from tests.test_confusion_guard import problem


def moved_palette(pb):
    P = pb.lab0.copy()
    P[::2] += np.random.default_rng(1).uniform(-0.4, 0.4, P[::2].shape) * pb.delta[::2, None]
    return pb.project(P[None])[0]


def test_every_member_gets_the_entry_change_on_its_own_colour():
    pb = problem(200)
    P = moved_palette(pb)
    g = pb.scene.groups
    ch = changed_groups(pb, P)[g]
    got = display_colors(pb, P)
    assert np.array_equal(got[~ch], pb.scene.colors[~ch])
    want = C.linear_to_lab(pb.scene.colors) + (P - pb.lab0)[g]
    assert np.allclose(got[ch], pb.to_rgb(want)[ch], atol=1e-6)
    assert (np.bincount(g[ch]) > 1).any()


def test_lab_differences_between_members_are_preserved():
    pb = problem(200)
    P = moved_palette(pb)
    g = pb.scene.groups
    got = display_colors(pb, P)
    inside = ((got > 1e-6) & (got < 1 - 1e-6)).all(1)               # clipped members are exempt
    before, after = C.linear_to_lab(pb.scene.colors), C.linear_to_lab(got)
    checked = 0
    for e in np.flatnonzero(changed_groups(pb, P)):
        m = np.flatnonzero((g == e) & inside)
        if len(m) > 1:
            assert np.allclose(after[m] - after[m[0]], before[m] - before[m[0]], atol=1e-5)
            checked += 1
    assert checked


def test_single_member_entry_lands_on_the_entry_colour():
    sc = Scene.build([[0.4, 0.1, 0.1], [0.1, 0.4, 0.1]], ["a", "b"], [2.0, 2.0], [0.1, 0.1],
                     ~np.eye(2, dtype=bool))
    pb = Problem(sc, train_observers(8, 0)[:1], SolverConfig())
    P = pb.project((pb.lab0 + np.array([4.0, -3.0, 2.0]))[None])[0]
    assert changed_groups(pb, P).all()
    assert np.allclose(display_colors(pb, P), pb.to_rgb(P), atol=1e-4)
