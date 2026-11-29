"""Enlarged B | C crops of the same rendered pixels around chosen lamps, one row per capture.
`python -m bench.browser.crops <out.png> <capture_dir>...`"""
from __future__ import annotations
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

LAMPS = ("sig_W_amber", "sig_S_red", "sig_N_red", "veh2_brake", "veh0_ind")
HALF, ZOOM, GAP = 14, 6, 6


def main(out, *folders):
    cell = 2 * HALF * ZOOM
    sheet = Image.new("RGB", (len(LAMPS) * (2 * cell + 24), len(folders) * (cell + 22)), (255, 255, 255))
    draw = ImageDraw.Draw(sheet)
    for row, folder in enumerate(folders):
        d = Path(folder)
        cap = json.loads((d / "capture.json").read_text())
        img = Image.open(d / "split_clean.png").convert("RGB")
        view, tw = cap["view"], (cap["view"]["w"] - 2 * GAP) / 3
        objs = {o["id"]: o for o in cap["split"]["snapshot"]["objects"]}
        for k, name in enumerate(LAMPS):
            x, y = k * (2 * cell + 24), row * (cell + 22)
            draw.text((x + 2, y + 4), f"{cap['observer']}  {name}  left=B  right=C", fill=(0, 0, 0))
            if name not in objs:
                continue
            b = objs[name]["bbox"]
            cy = view["y"] + (b["y"] + b["h"] / 2) * view["h"]
            for i in (1, 2):                               # tile B, tile C
                cx = view["x"] + i * (tw + GAP) + (b["x"] + b["w"] / 2) * tw
                crop = img.crop((round(cx) - HALF, round(cy) - HALF, round(cx) + HALF, round(cy) + HALF))
                sheet.paste(crop.resize((cell, cell), Image.NEAREST), (x + (i - 1) * (cell + 4), y + 18))
    sheet.save(out)


if __name__ == "__main__":
    main(*sys.argv[1:])
