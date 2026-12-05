"""Phase 3 Stage B: parity fixtures for the TypeScript port of B1 (viewer/src/live/paletteCorrectorB1.ts).
Runs the UNMODIFIED reference methods/b1.py (best_params.json B1) on deterministic inputs and writes inputs + reference outputs as JSON.
Inputs: generated DEV scenes g01-g03 (eval_v2/scenes/out, material colours parsed from scene.glb, labels.json; tier1/nat = cells.corr_tier1/corr_nat)
and hand-made edge cases. The captured evaluation views (A.png/ids.npy) are absent on this machine (git-ignored), so object colours are material
colours and the pair list is every pair of objects (pairs_near needs the id buffer). Deterministic: no randomness.
usage: b1_parity.py [--out viewer/src/live/fixtures/b1]"""
import sys, json, struct, pathlib, argparse, numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
import cells, constraints as C
import methods.b1 as b1
from methods.common import Prob
from colours import de00, oklab, lin
from observers import m1_matrix
from observers2 import Obs
PARAMS = json.loads((ROOT / "eval_v2" / "results" / "best_params.json").read_text())["B1"]
T_MAIN = 12.0

class View:
    """the fields of metrics2.View that methods/b1.py and methods/common.Prob read"""
    def __init__(s, objs, pairs):
        s.n = len(objs); s.vis = np.arange(s.n); s.medA = np.array([o["rgb"] for o in objs], float)
        s.tier1 = np.array([o["tier1"] for o in objs]); s.nat = np.array([o["nat"] for o in objs]); s.cnt = np.array([o.get("cnt", 100) for o in objs])
        s.pairs = [(int(i), int(j), False, 0) for i, j in pairs]
    def conf_pairs(s, obs3):
        import metrics2 as M
        return M.View.conf_pairs(s, obs3)

def glb_objects(scene):
    d = ROOT / "eval_v2" / "scenes" / "out" / scene; raw = (d / "scene.glb").read_bytes()
    n = struct.unpack("<I", raw[12:16])[0]; g = json.loads(raw[20:20 + n]); labels = json.loads((d / "labels.json").read_text())
    out = []
    for node in g["nodes"]:
        if "mesh" not in node: continue
        m = g["materials"][g["meshes"][node["mesh"]]["primitives"][0]["material"]]
        base = m["pbrMetallicRoughness"]["baseColorFactor"][:3]; em = m.get("emissiveFactor"); lab = labels.get(node["name"], {})
        rgb = em if em and max(em) > 1e-6 else base
        out.append(dict(id=node["name"], rgb=[float(v) for v in rgb], tier1=bool(cells.corr_tier1(lab)), nat=cells.corr_nat(lab), cls=lab.get("class", ""), role=lab.get("role", ""),
                        lamp=bool(em and max(em) > 1e-6)))
    return out

def s8(*c): return [float(v) for v in lin(np.array(c))]
def edge_cases():
    """hand-made: hue boundary (light class, chromatic), grey object, vegetation, Tier-1 neighbours, a previously distinguishable pair"""
    o = lambda i, c, t1=False, nat="free", cls="": dict(id=i, rgb=c, tier1=t1, nat=nat, cls=cls, role="", lamp=False)
    return {
        "edge_light_hue": [o("wall_red", s8(170, 70, 60), nat="light", cls="wall"), o("wall_green", s8(120, 110, 50), nat="light", cls="wall"), o("box", s8(150, 90, 40))],
        "edge_grey_veg": [o("grey", s8(128, 128, 128)), o("bush", s8(90, 140, 60), nat="veg", cls="bush"), o("crate", s8(140, 120, 70)), o("tree", s8(100, 120, 40), nat="veg", cls="tree")],
        "edge_tier1": [o("sign_red", s8(214, 19, 13), t1=True, cls="sign"), o("sign_green", s8(22, 163, 74), t1=True, cls="sign"), o("car_a", s8(200, 60, 40), cls="car"),
                       o("car_b", s8(110, 120, 40), cls="car"), o("bin", s8(40, 60, 200), cls="bin")],
    }

def summary(view, obs, D, PR):
    P = Prob(view, obs); sim = P.simpair(D); conf = P.conf
    score = []
    for k in sorted({int(x) for c in P.components() for x in c}):
        nb = [int(q[0] if q[1] == k else q[1]) for q in P.P if k in q]
        sk = obs(D[k][None])[0]; w = min([min(float(de00(sk[None], obs(D[j][None]))[0]), PR["cap"]) for j in nb] or [0.0])
        score.append(w - PR["lam"] * float(np.linalg.norm(oklab(D[k]) - P.ok0[k])))
    v = C.violations(view.medA, D, view.nat, view.tier1, view.vis)
    unres = [[int(P.P[q, 0]), int(P.P[q, 1])] for q in range(len(P.P)) if conf[q] and sim[q] < T_MAIN]
    return dict(objective=float(np.sum(score)), sim_after=sim.tolist(), resolved=int((conf & (sim >= T_MAIN)).sum()), confusable=int(conf.sum()),
                unresolved=unres, tier1_changed=int(sum(np.abs(D[k] - view.medA[k]).max() > 1e-6 for k in view.vis if view.tier1[k])), violations=v)

def primitives():
    """reference values of the colour primitives B1 uses (colour-science), seeded"""
    from colours import lab, oklab_to_lin
    rng = np.random.default_rng(20261203); a = rng.random((200, 3)); b = rng.random((200, 3)); a[:20] = a[:20] * 0.02; b[20:40] = a[20:40] + rng.normal(0, 0.01, (20, 3)).clip(-a[20:40], 1 - a[20:40])
    ok0 = oklab(rng.random((120, 3))); okc = ok0 + rng.normal(0, 0.15, (120, 3)); nat = [["free", "light", "veg"][i % 3] for i in range(120)]
    rep = [C.repair_one(okc[i], ok0[i], nat[i]).tolist() for i in range(120)]
    mats = {f"{k}{s:g}": m1_matrix(k, s).tolist() for k in ("protan", "deutan", "tritan") for s in (0.0, 0.05, 0.33, 0.5, 0.77, 1.0)}
    obs23 = {f"{m}:{k}{s:g}": Obs(m, k, s)(a[:60]).tolist() for m in ("M2", "M3") for k in ("protan", "deutan", "tritan") for s in (0.5, 1.0)}
    from observers import _m2_full
    m3 = {k: [np.asarray(x).tolist() if not np.isscalar(x) else float(x) for x in _m2_full(k, 0.0)] for k in ("protan", "deutan", "tritan")}
    return dict(a=a.tolist(), b=b.tolist(), de00=de00(a, b).tolist(), obs23=obs23, m3=m3, lab=lab(a).tolist(), oklab=oklab(a).tolist(), back=oklab_to_lin(oklab(a)).tolist(),
                ok0=ok0.tolist(), okc=okc.tolist(), nat=nat, repair=rep, machado=mats)

def metrics_of(view, D, kind, sev):
    """metrics2.separability + relationship (M1/M2/M3 triple) on the reference output: checks the app-side evaluation code"""
    import metrics2 as M
    obs3 = [Obs(m, kind, sev) for m in M.MODELS]; P = view.conf_pairs(obs3)
    sep = M.separability(view, D, obs3, P); rel = M.relationship(view, D, obs3[0], P[0]) if len(P[0]) else {}
    keep = ("n_pairs", "R_M1", "R_M2", "R_M3", "R_all", "kendall_sub")
    return {k: (float(v) if v is not None and np.isfinite(v) else None) for k, v in {**sep, **rel}.items() if k in keep}

def fixture(name, objs, kind, sev, params=None):
    pairs = [(i, j) for i in range(len(objs)) for j in range(i + 1, len(objs))]
    view = View(objs, pairs); obs = Obs("M1", kind, sev); P = Prob(view, obs); comps = P.components()
    PR = params or PARAMS; D = b1.run(view, obs, PR)
    # the reference processes components in CPython set/dict order; the port uses ascending order of each component's smallest index.
    # Re-run with that order to record whether the order changes the output on this fixture
    orig = Prob.components
    Prob.components = lambda s, only_conf=True: sorted(orig(s, only_conf), key=min)
    try: D_sorted = b1.run(view, obs, PR)
    finally: Prob.components = orig
    cand = {}
    for comp in comps[:2]:
        for k in comp[:3]: cand[str(k)] = b1.candidates(P, k, PR).tolist()
    return dict(name=name, kind=kind, severity=sev, params=PR, objects=objs, pairs=pairs, machado=m1_matrix(kind, sev).tolist(),
                expected=dict(colours=D.tolist(), order_sensitive=bool(np.abs(D - D_sorted).max() > 1e-9), components=comps, kept_pairs=P.P.tolist(),
                              typ=P.typ.tolist(), target=P.target.tolist(), sim_before=P.simA.tolist(), conf=P.conf.tolist(), candidates=cand,
                              ok0=P.ok0.tolist(), metrics=metrics_of(view, D, kind, sev), **summary(view, obs, D, PR)))

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--out", default=str(ROOT / "viewer" / "src" / "live" / "fixtures" / "b1")); a = ap.parse_args()
    out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)
    jobs = [(sc, glb_objects(sc), k, s) for sc in ("g01", "g02", "g03") for k, s in (("deutan", 0.5), ("protan", 0.7), ("tritan", 1.0))]
    jobs += [("g01", glb_objects("g01"), "deutan", 0.0)]
    jobs += [(n, objs, k, s) for n, objs in edge_cases().items() for k, s in (("deutan", 1.0), ("protan", 0.5))]
    # a second point of the B1 search space (methods/b1.SPACE): area order, one pass, high displacement cost, low cap; per-object pixel counts vary
    alt = dict(nL=3, nH=3, cboost=1.0, lam=40.0, passes=1, cap=12.0, order="area")
    g2 = [dict(o, cnt=50 + 37 * i % 400) for i, o in enumerate(glb_objects("g02"))]
    jobs += [("alt_g02", g2, "deutan", 1.0, alt), ("alt_g02", g2, "protan", 0.7, alt)]
    (out / "primitives.json").write_text(json.dumps(primitives()))
    index = []
    for name, objs, kind, sev, *pp in jobs:
        f = fixture(name, objs, kind, sev, pp[0] if pp else None); fn = f"{name}_{kind}{sev:g}.json"; (out / fn).write_text(json.dumps(f))
        e = f["expected"]; index.append(fn)
        print(fn, "objs", len(objs), "kept", len(e["kept_pairs"]), "conf", e["confusable"], "resolved", e["resolved"], "comps", [len(c) for c in e["components"]],
              "order_sensitive", e["order_sensitive"], "t1", e["tier1_changed"], "viol", e["violations"], flush=True)
    (out / "index.json").write_text(json.dumps(index, indent=1))
