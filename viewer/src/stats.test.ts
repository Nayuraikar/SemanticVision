import { afterEach, describe, expect, it, vi } from "vitest";
import { Stats } from "./stats";

afterEach(() => vi.restoreAllMocks());

describe("live rendering stats", () => {
  it("measures main-thread work for each rendered frame", () => {
    vi.spyOn(performance, "now").mockReturnValueOnce(100).mockReturnValueOnce(112);
    const stats = new Stats({
      getContext: () => ({}),
      info: { render: { calls: 4, triangles: 12 }, memory: { geometries: 2, textures: 3 } },
    });

    stats.startFrame();
    stats.end(200);

    expect(stats.snapshot().mainThreadMs).toBe(12);
  });
});
