"""scripts/final_eval.py: plan, failure handling and the report. No benchmark is run here."""
import sys

import pytest

from scripts import final_eval as fe


def test_plan_writes_only_into_the_run_folder_and_covers_every_config(tmp_path):
    plan = fe.steps(tmp_path, n_seeds=2, python="py")
    names = [s.name for s in plan]
    assert len(names) == len(set(names))
    assert {p.stem for p in (fe.ROOT / "bench/configs").glob("*.json")} <= set(names)
    for s in plan:
        assert any(str(tmp_path) in a for c in s.commands for a in c), s.name
        assert not any("--collect" in a or "importance_report" in a for c in s.commands for a in c)
    replay = plan[-1].commands[0]
    assert replay[replay.index("--budgets") + 1] == "500"


def test_a_step_is_tried_once_and_failures_and_timeouts_are_named(tmp_path):
    py = lambda code: (sys.executable, "-c", code)
    mark = tmp_path / "second"
    after = py(f"open({str(mark)!r}, 'w')")
    assert fe.run_step(fe.Step("good", (py("print(1)"),)), tmp_path, 30)["status"] == "ok"
    assert fe.run_step(fe.Step("bad", (py("raise SystemExit(3)"), after)), tmp_path, 30)["status"] == "failed (exit 3)"
    assert not mark.exists()
    slow = fe.run_step(fe.Step("slow", (py("import time; time.sleep(20)"),)), tmp_path, 0.5)
    assert slow["status"] == "timed out after 0.5 s" and slow["seconds"] < 10


def test_rerun_reports_only_its_own_csvs(tmp_path, monkeypatch):
    writes = lambda out, name: (sys.executable, "-c",
                                f"open({str(out / name)!r}, 'w').write('arm,v\\na|b,1\\n')")
    monkeypatch.setattr(fe, "steps", lambda out, n=None: [
        fe.Step("one", (writes(out, "one_summary.csv"), writes(out, "one_raw.csv"))),
        fe.Step("two", ((sys.executable, "-c", "raise SystemExit(1)"),))])
    md = tmp_path / "RESULTS.md"
    assert fe.main(["--out", str(tmp_path / "run"), "--results", str(md)]) == 1
    text = md.read_text()
    assert "| two | failed (exit 1) |" in text and "| a\\|b | 1 |" in text
    assert "1 rows, not printed." in text
    assert "traffic_replay_summary" not in text      # no saved result stands in for a missing one
    for must in ("K2 is negative", "K5 black-box is missing", "E3 was not run in a browser"):
        assert must in text


def test_collect_only_runs_nothing_and_says_so(tmp_path, monkeypatch):
    monkeypatch.setattr(fe, "run_step", lambda *a: pytest.fail("ran a step"))
    saved = tmp_path / "s_summary.csv"
    saved.write_text("a,b\n1,2\n")
    monkeypatch.setattr(fe, "saved_csvs", lambda: [saved])
    md = tmp_path / "RESULTS.md"
    assert fe.main(["--collect-only", "--results", str(md)]) == 0
    assert "**Nothing was rerun.**" in md.read_text() and "| 1 | 2 |" in md.read_text()


def test_unknown_step_is_refused(tmp_path):
    with pytest.raises(SystemExit):
        fe.main(["--only", "nope", "--out", str(tmp_path)])
