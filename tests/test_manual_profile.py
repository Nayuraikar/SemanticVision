import pytest
from fastapi.testclient import TestClient

from extras.profile_app import create


@pytest.fixture()
def client(tmp_path):
    return TestClient(create(gt_dir=tmp_path, profiles_db=tmp_path / "p.sqlite"))


def test_manual_profile_is_stored_listed_and_correctable(client):
    r = client.post("/profiles/manual", json={"kind": "protan", "severity": 0.7, "k": 1.5})
    assert r.status_code == 201, r.text
    pid = r.json()["id"]
    assert r.json()["observer_id"] == f"profile:{pid}"
    row = next(p for p in client.get("/profiles").json() if p["id"] == pid)
    assert (row["kind"], row["n_trials"], row["width"]) == ("protan", 0, None)
    assert row["severity"] == pytest.approx(0.7)
    got = client.get(f"/profiles/{pid}").json()
    assert got["status"] == "complete" and got["config"] == {"source": "manual"}
    assert got["summary"]["params"]["k"] == {"mean": 1.5, "lo": 1.5, "hi": 1.5}
    assert client.get(f"/profiles/{pid}/next").status_code == 409
    obj = {"id": "a", "class": "car", "albedo_rgb": [0.4, 0.05, 0.05], "screen_area": 0.02,
           "bbox": {"x": 0.4, "y": 0.4, "w": 0.1, "h": 0.2}, "depth": 3}
    snap = {"schema_version": "1.0", "frame": 0, "t": 0, "objects": [obj], "observer_id": f"profile:{pid}", "budget_ms": 100,
            "lighting": {"kind": "sh2", "coeffs": [[3.5449] * 3] + [[0, 0, 0]] * 8}, "events": []}
    assert client.post("/correct", json=snap).status_code == 200


def test_severity_and_channels_reach_the_solver_observer(client):
    from core.profiles import profile_observer
    got = {}
    for sev in (0.3, 0.9):
        r = client.post("/profiles/manual", json={"kind": "protan", "severity": sev, "channels": {"deutan": 0.2}}).json()
        obs = profile_observer(r["id"], client.get(f"/profiles/{r['id']}").json()["summary"])
        got[obs.id] = (obs.kind, obs.severity)
        assert r["summary"]["effective_severity"] == [sev, 0.2, 0.0]
    assert list(got.values()) == [("protan", 0.3), ("protan", 0.9)] and len(got) == 2


@pytest.mark.parametrize("channels", [{"protan": 0.1}, {"deutan": 0.5}, {"tritan": 0.8}, {"rod": 0.1}])
def test_a_channel_may_not_outrank_the_chosen_type(client, channels):
    body = {"kind": "protan", "severity": 0.5, "channels": channels}
    assert client.post("/profiles/manual", json=body).status_code == 422


@pytest.mark.parametrize("body", [{"kind": "rod", "severity": 0.5}, {"kind": "protan", "severity": 1.2},
                                  {"kind": "protan", "severity": 0.5, "k": 9}, {"kind": "protan"}])
def test_manual_profile_rejects_bad_values(client, body):
    assert client.post("/profiles/manual", json=body).status_code == 422


def test_core_routes_are_still_there(client):
    assert client.get("/health").json() == {"ok": True}
    assert client.get("/observers").json()["train"]


@pytest.mark.parametrize("kind", ["protan", "deutan", "tritan"])
def test_severity_zero_keeps_the_typed_kind(client, kind):
    r = client.post("/profiles/manual", json={"kind": kind, "severity": 0})
    assert r.status_code == 201, r.text
    assert (r.json()["kind"], r.json()["severity"]) == (kind, 0)
    row = next(p for p in client.get("/profiles").json() if p["id"] == r.json()["id"])
    assert (row["kind"], row["severity"]) == (kind, 0)
