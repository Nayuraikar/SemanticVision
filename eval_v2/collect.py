import json, glob, pathlib, pandas as pd
ROWS = pathlib.Path(__file__).resolve().parent / "results" / "rows"
def collect(tag):
    rs = []
    for f in sorted(glob.glob(str(ROWS / f"{tag}__*.json"))): rs += json.load(open(f))
    return pd.DataFrame(rs)
