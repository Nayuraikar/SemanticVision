"""Experiment registry. write_run(...) writes one JSON per run; check_markdown(md, registry_dir) confirms every number in a markdown file appears in the
CSVs the registry lists (at the precision printed), and that those CSVs still hash as registered.
CLI: registry.py write --dir D --run-id ID --prereg P --code F [F..] --seeds 1 2 --config '{}' --csv C [C..] --status complete|failed|partial
     registry.py check --dir D --md FILE.md [--list-unmatched]"""
import sys, os, re, csv, json, time, hashlib, pathlib, platform, argparse, subprocess, math

def sha256(p): return hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()

def hardware():
    h = dict(platform=platform.platform(), machine=platform.machine(), processor=platform.processor(), cpu_count=os.cpu_count(), python=sys.version.split()[0])
    try:
        import numpy; h["numpy"] = numpy.__version__
    except Exception: pass
    if sys.platform == "darwin":
        for k, key in (("cpu_brand", "machdep.cpu.brand_string"), ("mem_bytes", "hw.memsize")):
            try: h[k] = subprocess.run(["sysctl", "-n", key], capture_output=True, text=True, timeout=5).stdout.strip()
            except Exception: pass
    return h

def write_run(reg_dir, run_id, prereg, code_files, seeds, config, csvs, status):
    if status not in ("complete", "failed", "partial", "running"): raise ValueError("status")
    reg = pathlib.Path(reg_dir); reg.mkdir(parents=True, exist_ok=True); out = reg / f"{run_id}.json"
    if out.exists(): raise FileExistsError(f"{out} exists; registry entries are write-once")
    la = os.getloadavg()
    rec = dict(run_id=run_id, utc=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), prereg=dict(path=str(prereg), sha256=sha256(prereg)),
               code={str(c): sha256(c) for c in code_files}, seeds=list(seeds), config=config, hardware=hardware(),
               load_average=dict(m1=la[0], m5=la[1], m15=la[2]), csvs={str(c): sha256(c) for c in csvs}, status=status)
    out.write_text(json.dumps(rec, indent=1)); return rec

_NUM = re.compile(r"(?<![\w.\-+/])[-−]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?%?(?![\w/])")
def md_numbers(text):
    """(number_text, line_no) for numbers in prose/tables. Skipped as structure: headings, fenced code, URLs, ISO dates, hex hashes, list markers, link targets."""
    out, fence = [], False
    for i, line in enumerate(text.splitlines(), 1):
        if line.strip().startswith("```"): fence = not fence; continue
        if fence or line.lstrip().startswith("#"): continue
        s = re.sub(r"\]\([^)]*\)|https?://\S+|\b\d{4}-\d{2}-\d{2}\b|\b[0-9a-f]{12,}\b|`[^`]*`", " ", line); s = re.sub(r"^\s*(\d+[.)]|[-*+])\s+", "", s)
        for m in _NUM.finditer(s): out.append((m.group(0), i))
    return out

def csv_values(paths):
    vals, rows = [], set()
    for p in paths:
        with open(p, newline="") as f:
            n = 0
            for r in csv.reader(f):
                n += 1
                for c in r:
                    try: v = float(c)
                    except ValueError: continue
                    if math.isfinite(v): vals.append(v)
            rows.add(max(n - 1, 0)); rows.add(n)
    return vals, rows

def matches(token, vals, rows):
    t = token.replace("−", "-"); pct = t.endswith("%"); t = t.rstrip("%")
    try: x = float(t)
    except ValueError: return False
    dec = len(t.split(".")[1].split("e")[0].split("E")[0]) if "." in t else 0; tol = 0.5 * 10 ** (-dec) + 1e-12
    cands = (x, x / 100) if pct else (x,)
    for c, tl in ((cands[0], tol),) + (((cands[1], tol / 100),) if pct else ()):
        if any(abs(v - c) <= tl for v in vals): return True
        if pct and any(abs(v * 100 - x) <= tol for v in vals): return True
    return dec == 0 and not pct and int(x) == x and int(x) in rows

def check_markdown(md, reg_dir):
    regs = [json.loads(p.read_text()) for p in sorted(pathlib.Path(reg_dir).glob("*.json"))]
    problems, paths = [], []
    for r in regs:
        for c, h in r["csvs"].items():
            if not pathlib.Path(c).exists(): problems.append(f"missing csv {c} (run {r['run_id']})")
            elif sha256(c) != h: problems.append(f"csv changed since registration {c} (run {r['run_id']})")
            else: paths.append(c)
    vals, rows = csv_values(sorted(set(paths))); toks = md_numbers(pathlib.Path(md).read_text())
    unmatched = [(t, ln) for t, ln in toks if not matches(t, vals, rows)]
    return dict(md=str(md), runs=len(regs), csvs=len(set(paths)), numbers=len(toks), matched=len(toks) - len(unmatched), unmatched=unmatched, problems=problems, ok=not unmatched and not problems and bool(toks))

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); sub = ap.add_subparsers(dest="cmd", required=True)
    w = sub.add_parser("write"); w.add_argument("--dir", required=True); w.add_argument("--run-id", required=True); w.add_argument("--prereg", required=True)
    w.add_argument("--code", nargs="+", required=True); w.add_argument("--seeds", nargs="+", type=int, required=True); w.add_argument("--config", default="{}")
    w.add_argument("--csv", nargs="*", default=[]); w.add_argument("--status", required=True)
    c = sub.add_parser("check"); c.add_argument("--dir", required=True); c.add_argument("--md", required=True); c.add_argument("--list-unmatched", action="store_true")
    a = ap.parse_args()
    if a.cmd == "write": write_run(a.dir, a.run_id, a.prereg, a.code, a.seeds, json.loads(a.config), a.csv, a.status); print("written", a.run_id)
    else:
        r = check_markdown(a.md, a.dir); print(f"{'OK' if r['ok'] else 'FAIL'}: {r['matched']}/{r['numbers']} numbers matched, {len(r['problems'])} registry problems")
        for p in r["problems"]: print(" ", p)
        if a.list_unmatched:
            for t, ln in r["unmatched"]: print(f"  unmatched {t} (line {ln})")
        sys.exit(0 if r["ok"] else 1)
