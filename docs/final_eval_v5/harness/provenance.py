"""Simulator provenance table. Every verdict is computed here from files in sources/ (fetched 2026-12-06, sha256 in sources/SHA256SUMS) and from the
reference implementation `daltonlens` 0.1.5 (PyPI, installed to a scratch dir, pass --dl-path). No constant is taken from memory: a row without a fetched
source or a reference-implementation derivation is UNVERIFIED. The primary papers (Machado 2009 PDF, Vienot 1999, Brettel 1997) were NOT fetched; verdicts
therefore mean 'matches a fetched secondary source / reference implementation', stated per row."""
import sys, re, json, pathlib, argparse, hashlib, numpy as np
HERE = pathlib.Path(__file__).parent; ROOT = HERE.parents[2]; SRC = HERE / "sources"
for p in (ROOT, ROOT / "eval", ROOT / "docs/final_eval_v3/code"): sys.path.insert(0, str(p))
KINDS = ("protan", "deutan", "tritan")

def floats(s): return [float(x) for x in re.findall(r"-?\d+\.\d+", s)]

def machado_page():
    t = re.sub(r"<[^>]*>", " ", (SRC / "machado_cvd_page.html").read_text(errors="ignore")); t = t[t.index("Simulation matrices"):]
    v = floats(t)
    if len(v) < 308: return None
    r = np.array(v[:308]).reshape(11, 28)   # per severity: label, then P, D, T 3x3
    if not np.allclose(r[:, 0], np.arange(11) / 10): return None   # severity labels must read 0.0..1.0
    return r[:, 1:].reshape(11, 3, 3, 3)

def run(dl_path):
    sys.path.insert(0, dl_path)
    from core.perception import cvd as C
    from core.perception._machado_table import MACHADO
    rows = []
    def row(const, ours, source, verified, evidence): rows.append(dict(constant=const, our_value=ours, source=source, verified=verified, evidence=evidence))
    # 1 Machado matrices vs the fetched authors' page tables
    pg = machado_page(); names = ["Protanomaly", "Deuteranomaly", "Tritanomaly"]
    if pg is not None:
        for ki, nm in enumerate(names):
            d = float(np.abs(np.array(MACHADO[nm]) - pg[:, ki]).max())
            row(f"Machado 2009 matrices, {nm}, severities 0..1 step 0.1 (core/perception/_machado_table.py)", f"max |ours - page| over 11x9 entries = {d:.2e}",
                "Machado, Oliveira, Fernandes, IEEE TVCG 15(6) 2009 (Vis 2009); matrices table on the authors' page www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html",
                "yes" if d < 1e-6 else "NO", f"authors' page fetched (sources/machado_cvd_page.html), tables parsed programmatically, 33 matrices compared; paper PDF not fetched")
    else: row("Machado matrices", "-", "authors' page", "UNVERIFIED", "page parse failed")
    import colour
    for ki, nm in enumerate(names):
        d = max(float(np.abs(np.array(MACHADO[nm][i]) - colour.blindness.matrix_cvd_Machado2009(nm, i / 10)).max()) for i in range(11))
        row(f"Machado matrices {nm} vs colour-science matrix_cvd_Machado2009 (used by eval/observers.m1_apply, sims_v3.s_mac)", f"max diff {d:.2e}", "colour-science (installed library; reference implementation of the same table)",
            "yes" if d < 1e-5 else "NO", "reference implementation output (colour.blindness.matrix_cvd_Machado2009), 0.0..1.0 step 0.1")
    # 2 Vienot RGB->LMS
    ref = floats((SRC / "daltonlens_convert.py.txt").read_text()[(SRC / "daltonlens_convert.py.txt").read_text().index("# LMS_from_linearRGB"):][:400])[:9]
    d = float(np.abs(np.array(ref).reshape(3, 3) - C.VIENOT_RGB2LMS).max())
    row("Vienot RGB->LMS matrix [[17.8824,43.5161,4.11935],[3.45565,27.1554,3.86714],[0.0299566,0.184309,1.46709]] (core/perception/cvd.py VIENOT_RGB2LMS; eval_v2/observers2 V99_RGB2LMS; sims_v3 V_RGB2LMS)",
        f"max diff vs daltonlens comment block {d:.1e}", "Vienot, Brettel, Mollon 1999, Color Res Appl 24(4), eq. 4 (as reproduced in daltonlens convert.py comments, attributed to Fidaner 2005 and Vienot 1999)",
        "yes (matches reference-implementation text; paper not fetched)" if d < 1e-9 else "NO", "sources/daltonlens_convert.py.txt, LMSModel_sRGB_SmithPokorny75 comment")
    # 3 Vienot dichromat rows, derived with the reference algorithm (plane through black/white... blue+yellow) from OUR RGB2LMS
    M = np.array(C.VIENOT_RGB2LMS)
    def plane_rows(kind):
        if kind == "tritan": n = np.cross(M @ [0, 1, 1], M @ [1, 0, 0]); return np.array([-n[0] / n[2], -n[1] / n[2]])
        n = np.cross(M @ [1, 1, 0], M @ [0, 0, 1]); return np.array([-n[1] / n[0], -n[2] / n[0]]) if kind == "protan" else np.array([-n[0] / n[1], -n[2] / n[1]])
    for k in KINDS:
        ours = C.VIENOT_COEF[k][1]; ours2 = ours[[1, 2]] if k == "protan" else ours[[0, 2]] if k == "deutan" else ours[[0, 1]]
        d = float(np.abs(plane_rows(k) - ours2).max())
        row(f"Vienot dichromat projection coefficients, {k}: {ours2.tolist()} (cvd.py VIENOT_COEF)", f"max diff vs plane-normal derivation {d:.1e}",
            "Vienot 1999 eq. 5 (protan, deutan); tritan is not in the paper (daltonlens: 'not accurate for tritanopia')",
            ("yes (re-derived with reference algorithm; printed paper values not fetched)" if k != "tritan" else "derivation only: coefficient reproduces, but model not in paper -> use Brettel") if d < 1e-4 else "NO",
            "algorithm = Simulator_Vienot1999 in sources/daltonlens_simulate.py.txt (n = cross(LMS(yellow),LMS(blue)); tritan: red x cyan), evaluated on our RGB->LMS")
    grep_hits = sum(((SRC / f).read_text().count("0.992052") + (SRC / f).read_text().count("0.957237")) for f in ("daltonlens_simulate.py.txt", "daltonlens_convert.py.txt", "libDaltonLens.c", "machado_cvd_page.html"))
    row("Vienot gamut-domain reduction eq. 2 constants (0.992052, 0.003974) protan; (0.957237, 0.0213814) deutan (sims_v3.V_SCALE)", "as coded", "Vienot 1999 eq. 2", "UNVERIFIED", f"no fetched source contains these constants ({grep_hits} hits); not derivable from fetched text; they were typed from memory")
    # 4 Brettel anchors
    sim = (SRC / "daltonlens_simulate.py.txt").read_text(); has = all(re.search(rf"\b{w}\b", sim) for w in (475, 575, 485, 660))
    row("Brettel anchor wavelengths 475/575 nm (protan, deutan) and 485/660 nm (tritan) (core/perception/cvd.py _ANCHORS; eval/observers.py M2; sims_v3 _ANCH)", "475, 575, 485, 660",
        "Brettel, Vienot, Mollon 1997 JOSA A 14(10), Sec. 3 (anchors)", "yes (wavelengths appear in reference implementation; paper text not fetched)" if has else "UNVERIFIED",
        "sources/daltonlens_simulate.py.txt docstring (475, 575, 485, 660 nm) and xyz anchors; wavelength identity only, not the paper's own LMS values")
    # numerical cross-check against reference implementation
    from daltonlens import simulate, convert
    rng = np.random.default_rng(20261206); lin = rng.random((64, 64, 3)); u8 = (C.C.linear_to_srgb(lin) * 255 + .5).astype(np.uint8) if hasattr(C.C, "linear_to_srgb") else None
    if u8 is None:
        s = np.where(lin <= 0.0031308, 12.92 * lin, 1.055 * lin ** (1 / 2.4) - 0.055); u8 = (s * 255 + .5).astype(np.uint8)
    def lin_of(u): x = u / 255.0; return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
    lin_q = lin_of(u8.astype(float))
    def ref(sim_, k): return lin_of(sim_.simulate_cvd(u8, getattr(simulate.Deficiency, k.upper()), severity=1.0).astype(float))
    import sims_v3 as S3, observers as OB
    ours = {"core brettel (cvd.py)": lambda k: C.brettel(lin_q, k), "S_BRE (sims_v3)": lambda k: S3.s_bre(lin_q, k, 1.0), "M2 (eval/observers.m2_apply)": lambda k: OB.m2_apply(lin_q, k, 1.0, 0.0),
            "core vienot (cvd.py)": lambda k: C.vienot(lin_q, k), "S_VIE (sims_v3)": lambda k: S3.s_vie(lin_q, k, 1.0)}
    refs = {"daltonlens Brettel1997/SmithPokorny75": simulate.Simulator_Brettel1997(convert.LMSModel_sRGB_SmithPokorny75()),
            "daltonlens Brettel1997/StockmanSharpe2000": simulate.Simulator_Brettel1997(convert.LMSModel_sRGB_StockmanSharpe2000()),
            "daltonlens Vienot1999/SmithPokorny75": simulate.Simulator_Vienot1999(convert.LMSModel_sRGB_SmithPokorny75())}
    cmp = []
    for on, f in ours.items():
        for rn, rs in refs.items():
            if ("Vienot" in rn) != ("vienot" in on.lower() or "VIE" in on): continue
            for k in KINDS:
                o = f(k)
                if np.isnan(o).any(): continue
                e = np.abs(o - ref(rs, k)); cmp.append(dict(ours=on, reference=rn, kind=k, mean_abs_lin=float(e.mean()), p95=float(np.quantile(e, .95)), frac_within_0_02=float((e < 0.02).mean())))
    # 5 M2 / derived Stockman-Sharpe fit
    row("M2 = Brettel-style projection in Stockman-Sharpe 2-deg cone space, LMS from least-squares fit to CIE 1931 CMFs (eval/observers.py _cones/_m2_full; relabelled M3 in eval_v2 observers2)",
        "no printed constants; anchors from S&S table at 475/575/485/660 nm", "Brettel 1997 algorithm + Stockman & Sharpe 2000 fundamentals (colour-science data)",
        "UNVERIFIED (as the paper's model); numerical agreement with reference implementation reported in cross_check", "reference-implementation output only: see cross_check rows vs daltonlens Brettel1997/StockmanSharpe2000 (different anchor XYZs and LMS fit, so equality is not expected)")
    row("M2 in eval_v2/observers2.py = Vienot-style dichromat projection ('constants from memory' per its own docstring)", "uses V99_RGB2LMS and V99 rows above", "Vienot 1999", "yes for protan/deutan constants via rows above; tritan row: NOT in paper", "see Vienot rows; tritan plane is a Vienot-style approximation (reference implementation warns inaccurate)")
    return dict(rows=rows, cross_check=cmp, sources={p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(SRC.glob("*")) if p.name != "SHA256SUMS"}, seed=20261206)

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--dl-path", required=True); ap.add_argument("--out-dir", required=True); a = ap.parse_args()
    r = run(a.dl_path); out = pathlib.Path(a.out_dir); out.mkdir(parents=True, exist_ok=True); json.dump(r, open(out / "provenance.json", "w"), indent=1)
    L = ["| Constant | Our value | Source | Verified | Evidence |", "|---|---|---|---|---|"] + [f"| {x['constant']} | {x['our_value']} | {x['source']} | {x['verified']} | {x['evidence']} |" for x in r["rows"]]
    L += ["", "Cross-check against reference implementation (random seeded colours, linear sRGB, uint8-quantised input):", "", "| ours | reference | kind | mean abs | p95 | frac<0.02 |", "|---|---|---|---|---|---|"]
    L += [f"| {c['ours']} | {c['reference']} | {c['kind']} | {c['mean_abs_lin']:.4f} | {c['p95']:.4f} | {c['frac_within_0_02']:.3f} |" for c in r["cross_check"]]
    (out / "provenance.md").write_text("\n".join(L) + "\n")
    for x in r["rows"]: print(x["verified"][:40].ljust(40), x["constant"][:90])
