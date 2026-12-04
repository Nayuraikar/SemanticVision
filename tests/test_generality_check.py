import csv

from scripts import generality_check as G


def test_row_flattens_record():
    r = G.row("named", "a.glb", {"load": "ok", "skipped": {"skinned mesh": 2, "line geometry": 1}, "mixer_clips": 1,
                                 "pointer_tracks": 3, "classes": {"object": 4}, "unknown_rate": 2 / 3})
    assert r["meshes_skipped"] == 3 and r["unknown_rate"] == 0.667 and r["first_crash"] == ""
    assert r["animation_path"] == "AnimationMixer + KHR_animation_pointer fallback"
    assert set(r) == set(G.FIELDS)


def test_row_for_early_crash_stays_empty():
    r = G.row("named", "a.glb", {"load": "error", "crash": "load: boom"})
    assert (r["first_crash"], r["animation_path"], r["meshes_skipped"]) == ("load: boom", "unknown", "")


def test_missing_folder_and_header(tmp_path, capsys):
    (tmp_path / "named").mkdir()
    G.main([str(tmp_path), "--out", str(tmp_path / "o.csv")])
    assert "missing folder" in capsys.readouterr().out
    assert not (tmp_path / "o.csv").exists() or list(csv.DictReader((tmp_path / "o.csv").open())) == []
