// @vitest-environment jsdom
// Replay: in-test GLB -> loader -> snapshot -> real /correct app (FastAPI TestClient in .venv Python).
import { spawnSync } from "node:child_process";
import path from "node:path";
import { expect, it } from "vitest";
import { loadGLB } from "./GLBLoader";
import { glb } from "./testGlb";
import { snapshotUploaded } from "./uploadedScene";

const SERVER = `
import json, sys, tempfile
from pathlib import Path
from fastapi.testclient import TestClient
from core.server import create_app
from protocol.models import Overrides, Snapshot
body = sys.stdin.read()
Snapshot.model_validate_json(body)
with tempfile.TemporaryDirectory() as d:
    client = TestClient(create_app(gt_dir=Path(d) / "gt", profiles_db=Path(d) / "p.db"))
    r = client.post("/correct", content=body, headers={"content-type": "application/json"})
    valid = r.status_code == 200 and bool(Overrides.model_validate(r.json()))
    print(json.dumps({"status": r.status_code, "valid": valid, "body": r.json()}))
`;

it("POSTs an uploaded-GLB snapshot to /correct", async () => {
  const scene = await loadGLB(glb(["traffic_light_red", "traffic_light_green", "car"]));
  const snap = snapshotUploaded(scene, scene.labels, 4, "tr-0-000", 500);
  expect(snap.objects).toHaveLength(3);
  const root = path.resolve("..");
  const run = spawnSync(path.join(root, ".venv/bin/python"), ["-c", SERVER],
    { cwd: root, input: JSON.stringify(snap), encoding: "utf8", timeout: 90_000 });
  expect(run.status, run.stderr).toBe(0);
  const out = JSON.parse(run.stdout.trim().split("\n").pop()!);
  expect(out).toMatchObject({ status: 200, valid: true, body: { frame: 4 } });
}, 120_000);
