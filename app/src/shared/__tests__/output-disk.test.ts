import { describe, expect, it } from "vitest";
import { requiredDiskBytes } from "../bitrate";
import { outputNeedByDirectory } from "../output-disk";

describe("output disk totals", () => {
  it("sums files that share a directory and skips ones that will not be compressed", () => {
    const ten = 10 * 1024 * 1024;
    const one = requiredDiskBytes(null, ten);
    const shared = outputNeedByDirectory([
      { filePath: "/videos/a.mp4", targetMB: null, sizeBytes: ten },
      { filePath: "/videos/b.mp4", targetMB: 4, sizeBytes: ten },
      { filePath: "/videos/c.mp4", targetMB: 20, sizeBytes: ten },
    ], null);
    expect(shared.get("/videos")).toBe(one + requiredDiskBytes(4, ten));
    expect(shared.has("/elsewhere")).toBe(false);

    const split = outputNeedByDirectory([
      { filePath: "/videos/a.mp4", targetMB: null, sizeBytes: ten },
      { filePath: "/other/b.mp4", targetMB: null, sizeBytes: ten },
    ], null);
    expect(split.get("/videos")).toBe(one);
    expect(split.get("/other")).toBe(one);

    const together = outputNeedByDirectory([
      { filePath: "/videos/a.mp4", targetMB: null, sizeBytes: ten },
      { filePath: "/other/b.mp4", targetMB: null, sizeBytes: ten },
    ], "/out");
    expect(together.size).toBe(1);
    expect(together.get("/out")).toBe(one * 2);
  });
});
