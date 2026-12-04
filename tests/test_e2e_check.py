import pytest

from scripts import e2e_check as E

LIGHT = {"kind": "sh2", "coeffs": [[3.5449] * 3] + [[0, 0, 0]] * 8}


def snap(*objs):
    return {"schema_version": "1.0", "frame": 0, "t": 0, "observer_id": "x", "budget_ms": 100, "lighting": LIGHT, "events": [],
            "objects": [{"id": i, "class": c, "task_tags": t, "albedo_rgb": [0.4, 0.4, 0.4], "screen_area": 0.1,
                         "bbox": {"x": 0.1, "y": 0.1, "w": 0.1, "h": 0.1}, "depth": 1} for i, c, t in objs]}


def test_lit_y_ratio_is_returned_over_original_by_area():
    s = snap(("a", "wall", []), ("b", "wall", []))
    same = E.measure(s, {"frame": 0})
    half = E.measure(s, {"frame": 0, "palette_overrides": [{"id": "a", "albedo": [0.2, 0.2, 0.2], "emissive": [0, 0, 0]}]})
    assert same == {"ratio": 1.0, "changed": 0}
    assert half["ratio"] == pytest.approx(0.75, abs=0.01) and half["changed"] == 1


def test_safety_lamps_need_a_lamp_class_and_a_safety_tag():
    assert E.safety_lamps(snap(("a", "light", ["signal"]), ("b", "light", []), ("c", "wall", ["hazard"]))) == 1


def test_report_pairs_the_two_passes_and_keeps_zero():
    row = lambda m, u: {"file": "s.glb", "mode": m, "unknown_rate": u, "safety_lamps": "0", "status": "ok"}
    [line] = E.report({("s.glb", "names"): row("names", "0.9"), ("s.glb", "ai"): row("ai", "0.5")})
    assert "unknown 0.9 -> 0.5" in line and "safety lamps 0 -> 0" in line


def test_a_folder_expands_to_its_glbs_and_an_empty_one_is_an_error(tmp_path):
    (tmp_path / "b.glb").write_bytes(b""), (tmp_path / "a.glb").write_bytes(b""), (tmp_path / "a.labels.json").write_text("{}")
    assert [p.name for p in E.files([tmp_path])] == ["a.glb", "b.glb"]
    (tmp_path / "empty").mkdir()
    with pytest.raises(SystemExit):
        E.files([tmp_path / "empty"])


def test_the_redirect_handler_takes_the_route_only():
    import inspect
    seen = {}

    class Route:
        request = type("R", (), {"url": "http://localhost:8000/correct"})()

        def continue_(self, url):
            seen["url"] = url
    handler = E.redirect_to("http://127.0.0.1:1234")
    assert len(inspect.signature(handler).parameters) == 1
    handler(Route())
    assert seen["url"] == "http://127.0.0.1:1234/correct"
