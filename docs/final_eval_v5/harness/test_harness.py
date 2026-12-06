import sys, json, struct, pathlib, random, numpy as np, pytest
from PIL import Image
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import maskval as mv, faultinj as fi, registry as rg
from glbscene import Scene, raycast
ROOT = pathlib.Path(__file__).resolve().parents[3]; V33 = ROOT / "docs/final_eval_v3/v3_3"

def box(c, s):
    x, y, z = c; h = s / 2; v = np.array([[x + a * h, y + b * h, z + d * h] for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)], np.float32)
    f = [(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)]
    return v, np.array(f, np.uint16).ravel()

def make_glb(path, boxes):
    """boxes: [(name, centre, size, rgb_linear)]"""
    bin_, bvs, accs, meshes, nodes, mats = b"", [], [], [], [], []
    for i, (nm, c, s, col) in enumerate(boxes):
        v, idx = box(c, s); off = len(bin_); bin_ += v.tobytes(); bvs.append(dict(buffer=0, byteOffset=off, byteLength=v.nbytes)); accs.append(dict(bufferView=len(bvs) - 1, componentType=5126, count=8, type="VEC3"))
        off = len(bin_); bin_ += idx.tobytes(); bvs.append(dict(buffer=0, byteOffset=off, byteLength=idx.nbytes)); accs.append(dict(bufferView=len(bvs) - 1, componentType=5123, count=len(idx), type="SCALAR"))
        mats.append(dict(name=nm, pbrMetallicRoughness=dict(baseColorFactor=list(col) + [1])))
        meshes.append(dict(name=nm, primitives=[dict(attributes=dict(POSITION=len(accs) - 2), indices=len(accs) - 1, material=i)])); nodes.append(dict(name=nm, mesh=i))
    j = json.dumps(dict(asset=dict(version="2.0"), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, materials=mats, accessors=accs, bufferViews=bvs, buffers=[dict(byteLength=len(bin_))])).encode()
    j += b" " * (-len(j) % 4); bin_ += b"\0" * (-len(bin_) % 4)
    b = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(bin_)) + struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(bin_), 0x004E4942) + bin_
    pathlib.Path(path).write_bytes(b)

BOXES = [("red", (-2.2, 0, 0), 2.0, (0.8, 0.05, 0.05)), ("green", (0, 0, 0), 2.0, (0.05, 0.7, 0.05)), ("blue", (2.2, 0, 0), 2.0, (0.05, 0.1, 0.8)), ("floor", (0, -5.0, 0), 8.0, (0.5, 0.5, 0.45))]
W, H = 320, 240

@pytest.fixture(scope="module")
def synth(tmp_path_factory):
    d = tmp_path_factory.mktemp("synth"); glb = d / "scene.glb"; make_glb(glb, BOXES); sc = Scene(glb)
    cam = mv.camera_for(sc, 20, (W, H)); ys, xs = np.mgrid[0:H, 0:W]; hit = raycast(sc, cam, xs.ravel(), ys.ravel()).reshape(H, W) + 1
    A = np.zeros((H, W, 3), np.uint8); A[:] = (40, 40, 60)
    for k, nm in enumerate(sc.names): A[hit == k + 1] = sc.objs[nm]["colour"].round().astype(np.uint8)
    return dict(sc=sc, ids=hit.astype(np.uint16), A=A, names=list(sc.names), glb=glb, dir=d)

def val(s, ids=None, names=None, A=None):
    return mv.validate_arrays(s["A"] if A is None else A, s["ids"] if ids is None else ids, s["names"] if names is None else names, s["sc"], 20)

def test_raycast_hits_boxes(synth):
    assert all((synth["ids"] == k).sum() > 400 for k in (1, 2, 3, 4))
def test_clean_synthetic_passes(synth):
    r = val(synth); assert r["pass"], r["reasons"]
def test_flip_detected(synth):
    r = val(synth, ids=synth["ids"][::-1].copy()); assert not r["pass"]
def test_shift_detected(synth):
    s = np.roll(synth["ids"], 30, axis=1); assert not val(synth, ids=s)["pass"]
def test_swap_detected(synth):
    i = synth["ids"].copy(); a, b = i == 1, i == 3; i[a] = 3; i[b] = 1; r = val(synth, ids=i); assert not r["pass"]
def test_missing_mask(synth):
    assert not val(synth, ids=np.zeros_like(synth["ids"]))["pass"]
    assert val(synth, ids=synth["ids"])["pass"]
def test_duplicate_names_and_unknown_id(synth):
    n = list(synth["names"]); n[1] = n[0]; r = val(synth, names=n); assert not r["pass"] and "duplicate_names" in r["checks"]["c"]["why"]
    i = synth["ids"].copy(); i[0:5, 0:5] = 99; assert "id_outside_registry" in val(synth, ids=i)["checks"]["c"]["why"]
def test_erased_object_detected(synth):
    i = synth["ids"].copy(); i[i == 2] = 0; r = val(synth, ids=i); assert not r["pass"] and "visible_objects_absent" in r["checks"]["c"]["why"]
def test_wrong_colour_detected(synth):
    A = synth["A"].copy(); A[synth["ids"] == 1] = (20, 200, 20); assert not val(synth, A=A)["checks"]["b"]["passed"]
def test_require_valid_gate(synth):
    good, bad = dict(capture="g", **{"pass": True, "reasons": []}), dict(capture="b", **{"pass": False, "reasons": ["a:x"]})
    assert mv.require_valid([good, bad], "g")
    with pytest.raises(RuntimeError): mv.require_valid([good, bad], "b")
    with pytest.raises(RuntimeError): mv.require_valid([good, bad], "unknown")
def test_validate_capture_dir_roundtrip(synth, tmp_path):
    d = tmp_path / "cam20"; d.mkdir(); Image.fromarray(synth["A"]).save(d / "A.png"); np.save(d / "ids.npy", synth["ids"]); json.dump(synth["names"], open(d / "names.json", "w")); json.dump(dict(camera=20), open(d / "meta.json", "w"))
    assert mv.validate_capture(d, synth["glb"])["pass"]
    (d / "ids.npy").unlink(); r = mv.validate_capture(d, synth["glb"]); assert not r["pass"] and "mask_missing" in r["reasons"][0]

real = sorted(V33.glob("data/captures/g33/deutan0.7/standard/cam*")) if V33.exists() else []
@pytest.mark.skipif(not real, reason="v3_3 captures absent")
def test_real_capture_needs_flip():
    d = real[0]; glb = V33 / "scenes/out/g33/scene.glb"
    assert not mv.validate_capture(d, glb, flip_ids=False)["pass"]
    assert mv.validate_capture(d, glb, flip_ids=True)["pass"]
@pytest.mark.skipif(not real, reason="v3_3 captures absent")
@pytest.mark.parametrize("kind", fi.FAULTS)
def test_injected_fault_on_real_capture(kind, tmp_path):
    d = real[1]; info = fi.inject(kind, d, tmp_path / "x", random.Random(1)); glb = V33 / "scenes/out/g33/scene.glb"
    assert (tmp_path / "x" / "ids.npy").exists() == (kind != "missing_mask")
    assert not mv.validate_capture(tmp_path / "x", glb, flip_ids=False)["pass"], (kind, info)

# ---- registry
def _mk(tmp_path, rows=(("a", 0.123456, 12), ("b", 0.5, 7))):
    p = tmp_path / "t.csv"; p.write_text("name,x,n\n" + "\n".join(",".join(map(str, r)) for r in rows) + "\n")
    pre = tmp_path / "prereg.md"; pre.write_text("frozen"); code = tmp_path / "c.py"; code.write_text("x=1")
    return p, pre, code
def test_registry_record_fields_and_write_once(tmp_path):
    p, pre, code = _mk(tmp_path); rec = rg.write_run(tmp_path / "reg", "r1", pre, [code], [1, 2], {"k": 3}, [p], "complete")
    for k in ("prereg", "code", "seeds", "config", "hardware", "load_average", "status", "csvs"): assert k in rec
    assert rec["prereg"]["sha256"] == rg.sha256(pre) and rec["seeds"] == [1, 2] and set(rec["load_average"]) == {"m1", "m5", "m15"}
    with pytest.raises(FileExistsError): rg.write_run(tmp_path / "reg", "r1", pre, [code], [1], {}, [p], "complete")
    with pytest.raises(ValueError): rg.write_run(tmp_path / "reg", "r2", pre, [code], [1], {}, [p], "bogus")
def test_check_markdown_matches_and_rounding(tmp_path):
    p, pre, code = _mk(tmp_path); rg.write_run(tmp_path / "reg", "r1", pre, [code], [1], {}, [p], "complete")
    md = tmp_path / "r.md"; md.write_text("# Title 99\nValue 0.12 and 0.123 and 12.3% and 50%.\n| b | 0.5 | 7 |\nSee [x](http://a/1234.5) on 2026-12-06.\n- 2 rows\n")
    r = rg.check_markdown(md, tmp_path / "reg"); assert r["ok"], r["unmatched"]
def test_check_markdown_flags_unmatched_and_changed_csv(tmp_path):
    p, pre, code = _mk(tmp_path); rg.write_run(tmp_path / "reg", "r1", pre, [code], [1], {}, [p], "complete")
    md = tmp_path / "r.md"; md.write_text("Result is 0.77 here.\n"); r = rg.check_markdown(md, tmp_path / "reg"); assert not r["ok"] and r["unmatched"][0][0] == "0.77"
    md.write_text("Value 0.5\n"); assert rg.check_markdown(md, tmp_path / "reg")["ok"]
    p.write_text(p.read_text() + "c,0.9,1\n"); r = rg.check_markdown(md, tmp_path / "reg"); assert not r["ok"] and "changed" in r["problems"][0]
def test_check_markdown_no_numbers_not_ok(tmp_path):
    p, pre, code = _mk(tmp_path); rg.write_run(tmp_path / "reg", "r1", pre, [code], [1], {}, [p], "complete"); md = tmp_path / "r.md"; md.write_text("words only\n")
    assert not rg.check_markdown(md, tmp_path / "reg")["ok"]
def test_registry_cli_roundtrip(tmp_path):
    import subprocess; p, pre, code = _mk(tmp_path); me = str(pathlib.Path(rg.__file__))
    subprocess.run([sys.executable, me, "write", "--dir", str(tmp_path / "reg"), "--run-id", "r", "--prereg", str(pre), "--code", str(code), "--seeds", "1", "--csv", str(p), "--status", "complete"], check=True)
    md = tmp_path / "m.md"; md.write_text("n = 12\n"); assert subprocess.run([sys.executable, me, "check", "--dir", str(tmp_path / "reg"), "--md", str(md)]).returncode == 0
    md.write_text("n = 13\n"); assert subprocess.run([sys.executable, me, "check", "--dir", str(tmp_path / "reg"), "--md", str(md)]).returncode == 1
