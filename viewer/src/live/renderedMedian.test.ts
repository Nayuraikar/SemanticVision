import { expect, it } from "vitest";
import { maskMedians } from "./rendered";

it("maskMedians equals a full-sort median on random data (odd and even counts, ties)", () => {
  let x = 12345; const rnd = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (const [w, h] of [[40, 30], [41, 31], [64, 64]]) {
    const ids = new Uint8Array(w * h); for (let y = 2; y < h - 2; y++) for (let k = 2; k < w - 2; k++) ids[y * w + k] = k < w / 2 ? 1 : 2;
    const mk = () => Float32Array.from({ length: 4 * w * h }, () => Math.round(rnd() * 20) / 20);
    const before = mk(), after = mk(), got = maskMedians(ids, w, h, ["a", "b"], before, after);
    for (const [k, name] of [[1, "a"], [2, "b"]] as const) {
      const px: number[] = [];
      for (let y = 1; y < h - 1; y++) for (let k2 = 1; k2 < w - 1; k2++) { const at = y * w + k2; if (ids[at] === k && [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => ids[at + dy * w + dx] === k))) px.push(at); }
      const med = (d: Float32Array, c: number) => { const v = Float64Array.from(px, (p) => d[4 * p + c]).sort(); const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
      expect(got.get(name)!.before).toEqual([0, 1, 2].map((c) => med(before, c))); expect(got.get(name)!.after).toEqual([0, 1, 2].map((c) => med(after, c)));
    }
  }
});
