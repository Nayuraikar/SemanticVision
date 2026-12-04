"""Fixed data split (pre-reg section 2). DEV tune, VAL select, TEST once. Originals + generated in every set."""
GEN = [f"g{i:02d}" for i in range(1, 16)]
DEV = ["road", "industrial"] + GEN[0:7]
VAL = ["city_street", "test"] + GEN[7:11]
TEST = ["hospital", "railway"] + GEN[11:15]
SPLIT = {**{s: "dev" for s in DEV}, **{s: "val" for s in VAL}, **{s: "test" for s in TEST}}
GRID_KINDS = ("deutan", "protan", "tritan"); GRID_SEVS = (0.3, 0.5, 0.7, 1.0)
TUNE_OBS = [(k, s) for k in ("deutan", "protan") for s in (0.5, 0.7)]       # tuning observers (pre-reg): deutan, protan 0.5 and 0.7 only
TUNE_CAMS = (0, 180)                                                         # tuning uses two cameras per scene (cost; logged deviation)
POP_SEED = 20261203
