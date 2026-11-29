"""Seeded workloads. synthetic: random and hand-made colours. captured: scenes recorded from the app (viewer requests and
adapter streams in tests/fixtures) with the candidate batches the real solver sends to Problem.distance_tensor.
The candidates are produced by re-running that deterministic solver here; the original live batches were not recorded."""
from __future__ import annotations
import json
from pathlib import Path

import numpy as np

from core.observers import Observer
from core.perception import color as C
from core.server import LIVE_CFG, observer_table, solver_observers
from core.solver.problem import Problem, Scene, SolverConfig
from core.solver.solver import coordinate_descent
from native.harness import make_case
from protocol.models import Snapshot

FIXTURES = Path(__file__).resolve().parents[1] / "tests" / "fixtures"
SEED = 20261129
WHITE_NIGHT = (1.0098, 1.0, 0.6441)       # adapters/threejs/environments.ts
WHITE_FOG = (0.9497, 1.0, 1.2264)
ENTRIES_OPTIMISED = 8                      # captured: the solver optimises the first 8 active palette entries


def _obs(model, kind, severity):
    return Observer(f"{model}-{kind}-{severity}", "train", model, kind, severity)


def all_model_observers():
    """No observer; every model and kind; partial and full severity (0, table steps, between steps, 1)."""
    out = [None] + [_obs("machado", k, s) for k in ("protan", "deutan", "tritan") for s in (0.0, 0.3, 0.9661, 1.0)]
    out += [_obs("vienot", k, s) for k in ("protan", "deutan", "tritan") for s in (0.2116, 1.0)]
    return out + [_obs("brettel", k, s) for k in ("protan", "deutan", "tritan") for s in (0.1582, 1.0)]


def _pairs(rng, E, P):
    every = np.argwhere(np.triu(np.ones((E, E), bool), 1))
    return every if P >= len(every) else every[np.sort(rng.choice(len(every), P, replace=False))]


def _random(name, B, E, observers, P, white, key):
    rng = np.random.default_rng([SEED, key])
    rgb = rng.uniform(0.0, 1.0, (B, E, 3))
    rgb[:, :: 7] *= 0.02                      # dark colours: the linear branch of the Lab curve
    return make_case(name, "synthetic", rgb, observers, _pairs(rng, E, P), white, seed=[SEED, key])


def edge_colours():
    """Hand-made inputs for the branches: black, white, greys (hue is rounding noise), primaries and secondaries,
    around the Lab curve knee, out of range (clipped by observer models only), subnormal, almost-equal colours."""
    knee = (6 / 29) ** 3
    colours = [(0, 0, 0), (1, 1, 1), (0.5, 0.5, 0.5), (0.18, 0.18, 0.18), (1e-9, 1e-9, 1e-9),
               (1, 0, 0), (0, 1, 0), (0, 0, 1), (1, 1, 0), (0, 1, 1), (1, 0, 1),
               (knee,) * 3, (knee * (1 + 1e-9),) * 3, (knee * (1 - 1e-9),) * 3,
               (1.2, 0.054, 0.043), (1.6, -0.2, 0.5), (-0.1, -0.1, -0.1), (5e-310, 0.0, 0.0),
               (0.25, 0.4, 0.6), (0.25 + 1e-12, 0.4, 0.6), (0.25, 0.4, 0.6), (0.05, 0.08, 0.9), (0.2, 0.02, 0.02),
               (0.2, 0.02, 0.0201), (0.02, 0.2, 0.2)]
    return np.array(colours, float)[None]


def gpu_stress(seed_key: int = 7001, B: int = 48):
    """Extra GPU-specific edge cases (not one of the 14 established workloads): near-greys with chroma spread over many
    orders of magnitude against saturated colours (ill-conditioned CIEDE2000), exact greys, dark and over-bright values,
    under every observer model, with and without adaptation."""
    rng = np.random.default_rng([SEED, seed_key])
    E = 48
    rgb = rng.uniform(0.0, 1.0, (B, E, 3))
    grey = rng.uniform(0.001, 1.0, (B, 24, 1))
    rgb[:, :24] = grey * (1.0 + rng.choice([-1.0, 1.0], (B, 24, 3)) * 10.0 ** rng.uniform(-12, -1, (B, 24, 3)))
    rgb[:, :3] = grey[:, :3]                                    # exactly grey
    rgb[:, 24:27] *= 1e-6                                       # very dark
    rgb[:, 27:30] *= 3.0                                        # over-bright
    every = np.argwhere(np.triu(np.ones((E, E), bool), 1))
    observers = all_model_observers()[:: 2]
    for tag, white in (("adapted", WHITE_FOG), ("unadapted", None)):
        yield make_case(f"gpu_stress_{tag}", "synthetic", rgb, observers, every, white, seed=[SEED, seed_key])


def hue_boundaries():
    """Extra GPU edge case: RGB inputs (no observer, no adaptation) whose Lab hues are exactly or nearly 180 degrees apart,
    or sit at 0 / 360, built by inverting chosen Lab values with the reference's own conversions."""
    rng = np.random.default_rng([SEED, 7100])
    ab = rng.uniform(-30, 30, (12, 2))
    lab = [(60.0, a, b) for a, b in ab] + [(55.0, -a, -b) for a, b in ab]          # exact opposites: i and i + 12
    lab += [(60.0, -a, -b + 1e-9) for a, b in ab[:6]]                               # just beside the boundary
    lab += [(50.0, 25.0, e) for e in (0.0, 1e-12, -1e-12, 1e-8, -1e-8)] + [(70.0, -25.0, e) for e in (0.0, 1e-12, -1e-12)]
    lab += [(40.0, 1.0, -45.0), (45.0, 2.0, -50.0), (60.0, 0.0, 30.0), (60.0, 0.0, -30.0)]   # blue: rotation term
    rgb = C.xyz_to_linear(C.lab_to_xyz(np.array(lab)))[None]
    every = np.argwhere(~np.eye(len(lab), dtype=bool))
    return make_case("gpu_hue_boundaries", "synthetic", rgb, [None], every, None)


def synthetic():
    yield _random("syn_grid27", 27, 16, [_obs("machado", k, 0.9) for k in ("protan", "deutan", "tritan")], 120,
                  WHITE_NIGHT, 1)
    yield _random("syn_refine6", 6, 40, [_obs("machado", "protan", 0.9661)], 200, WHITE_FOG, 2)
    yield _random("syn_all_models_adapted", 64, 32, all_model_observers(), 300, WHITE_NIGHT, 3)
    yield _random("syn_all_models_unadapted", 64, 32, all_model_observers(), 300, None, 4)
    yield _random("syn_large", 256, 64, all_model_observers()[1:9], 2016, WHITE_FOG, 5)
    rgb = edge_colours()
    E = rgb.shape[1]
    every = np.argwhere(np.ones((E, E), bool))            # every ordered pair, including i == j
    for tag, white in (("adapted", WHITE_NIGHT), ("unadapted", None)):
        yield make_case(f"syn_edges_{tag}", "synthetic", rgb, all_model_observers(), every, white)


# ---- captured application inputs ----
class _Enough(Exception):
    pass


def solver_batches(snap: Snapshot, observers):
    """-> (Problem, [(X, distance_tensor(X))]) recorded from the real solver on a captured scene."""
    cfg = SolverConfig(budget_ms=5000.0, **{**LIVE_CFG, "max_iter": 2})
    pb = Problem(Scene.from_snapshot(snap), observers, cfg)
    seen, real = [], pb.distance_tensor

    def record(X):
        out = real(X)                       # the unmodified application method
        seen.append((np.array(X), out))
        return out

    pb.distance_tensor = record             # this instance only; core is not edited
    coordinate_descent(pb, cfg=cfg, act=np.flatnonzero(pb.active)[:ENTRIES_OPTIMISED])   # no deadline: deterministic
    del pb.distance_tensor
    return pb, seen


def _captured(name, snap, observer_id, table):
    observers = solver_observers(table[observer_id], table)   # what the live server optimises for
    pb, seen = solver_batches(snap, observers)
    rgb = np.concatenate([pb.to_rgb(X) for X, _ in seen])     # the colours distance_tensor passes to perception
    ref = np.concatenate([d for _, d in seen])
    return make_case(name, "captured", rgb, observers, pb.pairs, pb.scene.illum_xyz, ref,
                     batch_sizes=[len(X) for X, _ in seen], observer_id=observer_id)


def captured():
    table = observer_table()
    gate = json.loads((FIXTURES / "gate_captured.json").read_text())
    for step in ("150", "384"):                               # real viewer requests, traffic day
        snap = Snapshot.model_validate({**gate[step]["snapshot"], "session_id": None})
        yield _captured(f"app_viewer_traffic_{step}", snap, "tr-0-001", table)
    # recorded adapter streams (first frame); held-out ids resolve to the pool of train observers of that kind
    for stream, oid in (("traffic_night", "he-0-003"), ("traffic_fog", "tr-0-003"), ("traffic_rain", "he-0-004"),
                        ("dashboard_normal", "he-0-007"), ("toy_scene", "tr-0-001")):
        line = (FIXTURES / f"{stream}.ndjson").read_text().splitlines()[0]
        yield _captured(f"app_{stream}", Snapshot.model_validate_json(line), oid, table)


def all_cases():
    yield from synthetic()
    yield from captured()
