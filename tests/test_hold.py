"""Per-object hold ("do not change", docs/SCOPE.md): held objects come back with their authored colours and no cue, stay
visible to the solver and the pair counts, and leave clustering as it was. Solver runs have the allocator deadline off."""
import numpy as np
import pytest

from core.allocator.allocator import Allocator
from core.server import observer_table
from core.solver.problem import Problem, Scene, SolverConfig
from core.solver.solver import display_colors
from protocol.models import SceneObject, Snapshot
from tests.test_perf_identity import INPUTS, TIMING_KEYS, _client, _post, load


@pytest.fixture(autouse=True)
def no_deadline(monkeypatch):
    run = Allocator.execute
    monkeypatch.setattr(Allocator, "execute", lambda self, pb, plan, deadline=None: run(self, pb, plan, None))


def with_hold(body, ids, value=True):
    return {**body, "objects": [{**o, "hold": value} if o["id"] in ids else o for o in body["objects"]]}


def session(client, body, n=2, start=0):
    out = []
    for k in range(start, start + n):
        reply, _ = _post(client, {**body, "frame": body["frame"] + k, "t": body["t"] + k / 30})
        for key in TIMING_KEYS:
            reply["diagnostics"].pop(key, None)
        out.append(reply)
    return out


def changed(body, reply):
    """ids whose reply is not exactly the authored albedo and emission"""
    authored = {o.id: (o.albedo_rgb, o.emissive_rgb) for o in Snapshot.model_validate(body).objects}
    return {p["id"] for p in reply["palette_overrides"]
            if (tuple(p["albedo"]), tuple(p["emissive"] or authored[p["id"]][1])) != authored[p["id"]]}


def test_hold_defaults_to_false():
    assert SceneObject.model_fields["hold"].default is False


def test_held_members_keep_their_colour_in_a_mixed_entry_and_a_fully_held_entry_is_not_active():
    body = load("traffic_day")
    plain = Scene.from_snapshot(Snapshot.model_validate(body))
    sizes = np.bincount(plain.groups)
    mixed, full = [int(g) for g in np.argsort(-sizes)[:2]]
    assert sizes[mixed] >= 2
    members = np.flatnonzero(plain.groups == mixed)
    ids = {plain.ids[members[0]], *(plain.ids[i] for i in np.flatnonzero(plain.groups == full))}
    sc = Scene.from_snapshot(Snapshot.model_validate(with_hold(body, ids)))
    assert np.array_equal(sc.groups, plain.groups) and np.array_equal(sc.colors, plain.colors)
    obs = [o for o in observer_table().values() if o.split == "train"][:2]
    pb, free = Problem(sc, obs, SolverConfig()), Problem(plain, obs, SolverConfig())
    assert pb.free[mixed] and not pb.free[full] and not pb.active[full]
    assert np.array_equal(pb.pairs, free.pairs) and np.array_equal(pb.lab0, free.lab0)   # still seen
    moved = pb.lab0 + np.array([0.0, 12.0, -12.0])
    shown = display_colors(pb, moved)
    assert np.array_equal(shown[sc.hold], sc.colors[sc.hold])
    assert (np.abs(shown[members[1:]] - sc.colors[members[1:]]).max(-1) > 1e-6).any()


@pytest.mark.parametrize("name", INPUTS)
def test_held_objects_are_bit_identical_in_every_reply(tmp_path, name):
    body = load(name)
    base = session(_client(tmp_path / "a"), body)
    moved = sorted(changed(body, base[0]))
    # every second object that would otherwise change, plus every second id
    ids = set(moved[::2]) | {o["id"] for o in body["objects"][::2]}
    held = with_hold(body, ids)
    for reply in session(_client(tmp_path / "b"), held):
        assert not changed(held, reply) & ids
        assert not {c["id"] for c in reply["cues"]} & ids
        got = {p["id"]: p for p in reply["palette_overrides"]}
        for o in Snapshot.model_validate(held).objects:
            if o.id in ids and o.id in got:
                assert tuple(got[o.id]["albedo"]) == o.albedo_rgb and tuple(got[o.id]["emissive"]) == o.emissive_rgb
    if name == "market":
        assert moved and set(moved[::2]) <= ids          # not vacuous: something held would have changed


def test_holding_a_corrected_object_in_the_same_session_restores_it_at_once(tmp_path):
    body = load("market")
    client = _client(tmp_path)
    before = session(client, body)
    ids = changed(body, before[-1])
    assert ids
    held = with_hold(body, ids)
    after = session(client, held, start=2)
    assert "hold_change" in after[0]["diagnostics"]["triggers"]
    for reply in after:
        assert not changed(held, reply) & ids
        assert not {c["id"] for c in reply["cues"]} & ids


def test_holding_everything_changes_nothing_but_pairs_are_still_reported(tmp_path):
    body = load("traffic_day")
    base = session(_client(tmp_path / "a"), body, 1)[0]
    held = with_hold(body, {o["id"] for o in body["objects"]})
    reply = session(_client(tmp_path / "b"), held, 1)[0]
    assert not changed(held, reply) and not reply["cues"]
    assert [p["ids"] for p in reply["confusion_pairs"]] == [p["ids"] for p in base["confusion_pairs"]]
    assert all(p["de00_after"] == pytest.approx(p["de00_before"]) for p in reply["confusion_pairs"])


@pytest.mark.parametrize("name", INPUTS)
def test_hold_false_gives_the_same_replies_as_no_hold_field(tmp_path, name):
    body = load(name)
    explicit = with_hold(body, {o["id"] for o in body["objects"]}, False)
    assert session(_client(tmp_path / "a"), body) == session(_client(tmp_path / "b"), explicit)
