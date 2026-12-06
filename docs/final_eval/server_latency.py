"""Stage 2.9: /correct latency + throughput over real HTTP against a live uvicorn (core.server:app, port 8765, started by reproduce.sh).
Cold = signature changes every request (albedo of object 0 jittered) -> real solve; warm = identical snapshot (signature cache). N objects 10/50/100 synthetic (seeded)."""
import sys, json, time, pathlib, statistics as st, concurrent.futures as cf, urllib.request, numpy as np
R = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(R))
from adapters.synthetic.generator import SynthConfig, generate
from protocol.io import read_ndjson
from protocol.models import Snapshot
URL = "http://127.0.0.1:8765/correct"; OBS = "tr-0-000"; SEED = 20261205
def post(body):
    t = time.perf_counter(); rq = urllib.request.Request(URL, data=body, headers={"content-type": "application/json"})
    with urllib.request.urlopen(rq, timeout=120) as r: r.read()
    return (time.perf_counter() - t) * 1000
def body(s, jitter=0.0):
    s = s.model_copy(update={"observer_id": OBS}); d = json.loads(s.model_dump_json(by_alias=True))
    if jitter: d["objects"][0]["albedo_rgb"][0] = min(1, max(0, d["objects"][0]["albedo_rgb"][0] + jitter))
    return json.dumps(d).encode()
def pct(x, q): return float(np.percentile(x, q))
rows = []
scenes = {"toy_fixture": list(read_ndjson(R / "tests/fixtures/toy_scene.ndjson", Snapshot))[0]}
for n in (10, 50, 100): scenes[f"synth_{n}"] = list(generate(SynthConfig(n_objects=n, n_frames=2), seed=SEED))[0]
rng = np.random.default_rng(SEED)
for name, s in scenes.items():
    nobj = len(s.objects); post(body(s))   # warm-up
    cold = [post(body(s, float(rng.uniform(1e-3, 5e-2)) * (1 if i % 2 else -1) + 1e-4 * i)) for i in range(30)]
    warm = [post(body(s)) for _ in range(60)]
    rows.append(dict(scene=name, n_objects=nobj, mode="cold_sequential", n=len(cold), p50_ms=pct(cold, 50), p95_ms=pct(cold, 95), p99_ms=pct(cold, 99), mean_ms=st.mean(cold), rps=1000 / st.mean(cold)))
    rows.append(dict(scene=name, n_objects=nobj, mode="warm_sequential", n=len(warm), p50_ms=pct(warm, 50), p95_ms=pct(warm, 95), p99_ms=pct(warm, 99), mean_ms=st.mean(warm), rps=1000 / st.mean(warm)))
    for conc in (4, 8):
        bodies = [body(s, 1e-3 * (i + 1)) for i in range(40)]; t = time.perf_counter()
        with cf.ThreadPoolExecutor(conc) as ex: lat = list(ex.map(post, bodies))
        wall = time.perf_counter() - t
        rows.append(dict(scene=name, n_objects=nobj, mode=f"cold_concurrent{conc}", n=len(lat), p50_ms=pct(lat, 50), p95_ms=pct(lat, 95), p99_ms=pct(lat, 99), mean_ms=st.mean(lat), rps=len(lat) / wall))
import pandas as pd
out = pd.DataFrame(rows); out.to_csv(R / "docs/final_eval/data/server_latency.csv", index=False); print(out.round(2).to_string())
