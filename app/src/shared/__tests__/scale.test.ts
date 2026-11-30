import { describe, expect, it } from "vitest";
import { allocateOutputPath, suggestedOutputName } from "../output-name";
import { displaySize, even, fitOutput, scaleFilter } from "../scale";

describe("scale", () => {
  it("keeps 1080p and below, and does not upscale", () => {
    expect(fitOutput({ width: 1920, height: 1080 })).toEqual({ width: 1920, height: 1080 });
    expect(fitOutput({ width: 1280, height: 720 })).toEqual({ width: 1280, height: 720 });
    expect(fitOutput({ width: 800, height: 600 })).toEqual({ width: 800, height: 600 });
    expect(even(17)).toBe(16);
  });

  it("scales 4K down to true 1920×1080", () => {
    const out = fitOutput({ width: 3840, height: 2160 });
    expect(out).toEqual({ width: 1920, height: 1080 });
    expect(out.width % 2).toBe(0);
    expect(out.height % 2).toBe(0);
  });

  it("keeps a rotated 1080p video at 1080×1920", () => {
    expect(displaySize(1920, 1080, 90)).toEqual({ width: 1080, height: 1920 });
    const fitted = fitOutput(displaySize(1920, 1080, 90));
    expect(fitted).toEqual({ width: 1080, height: 1920 });
  });

  it("emits a scale filter only for oversized sources", () => {
    expect(scaleFilter({ width: 800, height: 600 })).toBe("scale=trunc(iw/2)*2:trunc(ih/2)*2");
    expect(scaleFilter({ width: 1920, height: 1080 })).toBe("scale=trunc(iw/2)*2:trunc(ih/2)*2");
    expect(scaleFilter({ width: 3840, height: 2160 })).toBe("scale=1920:1080");
  });
});

describe("output naming", () => {
  it("uses 原名_1080p.mp4 even for 720p and increments without overwriting", () => {
    expect(suggestedOutputName("/tmp/假期.mov", { width: 1280, height: 720 })).toBe("假期_1080p.mp4");
    expect(suggestedOutputName("/tmp/假期.mov", { width: 1920, height: 1080 })).toBe("假期_1080p.mp4");
    const exists = (p: string) => p.endsWith("假期_1080p.mp4") || p.endsWith("假期_1080p (2).mp4");
    expect(allocateOutputPath("/tmp/假期.mov", exists)).toBe("/tmp/假期_1080p (3).mp4");
  });

  it("shares one folder, skips a path that resolves to the source, and keeps concurrent names apart", () => {
    const nowhere = () => false;
    const plan = { directory: "/out", fileName: null, suffix: "_1080p" };
    expect(allocateOutputPath("/videos/a/假期.mov", nowhere, plan)).toBe("/out/假期_1080p.mp4");
    expect(allocateOutputPath("/videos/假期.mp4", nowhere, { directory: "/videos", fileName: "假期.mp4", suffix: null })).toBe("/videos/假期 (2).mp4");
    expect(allocateOutputPath("/videos/nested/../假期.mp4", nowhere, { directory: "/videos", fileName: "假期.mp4", suffix: null })).toBe("/videos/假期 (2).mp4");
    const held = new Set<string>();
    const first = allocateOutputPath("/videos/假期.mov", nowhere, plan, held);
    const second = allocateOutputPath("/clips/假期.mp4", nowhere, plan, held);
    expect(first).toBe("/out/假期_1080p.mp4");
    expect(second).toBe("/out/假期_1080p (2).mp4");
    expect(first).not.toBe(second);
  });
});
