import { describe, expect, it } from "vitest";
import { batchOutputName, carriedBatchSuffix, defaultOutputName, normalizeOutputPlan, singleOutputName } from "../filename";
import { carryBatchToPrepare, carryPrepareToBatch, freshBatchSettings, freshOutputSettings, restoreOutputSettings } from "../output-settings";

describe("default output name", () => {
  it("stays 原名_1080p.mp4 for a 720p source", () => {
    expect(defaultOutputName("/tmp/假期.mov")).toBe("假期_1080p.mp4");
    expect(singleOutputName("/tmp/假期.mov", "")).toBe("假期_1080p.mp4");
    expect(singleOutputName("/tmp/假期.mov", "   ")).toBe("假期_1080p.mp4");
    expect(batchOutputName("/tmp/假期.mov", null)).toBe("假期_1080p.mp4");
    expect(singleOutputName("/tmp/假期.mov", "成片")).toBe("成片.mp4");
    expect(singleOutputName("/tmp/假期.mov", "../成片")).toBe("..成片.mp4");
  });
});

describe("prepare and queue output settings", () => {
  it("carries a suffix change and the folder, but resets the suffix when the stem changes", () => {
    const source = "/videos/假期.mov";
    expect(carriedBatchSuffix(source, "假期_mail.mp4")).toBe("_mail");
    expect(carriedBatchSuffix(source, "成片.mp4")).toBe("_1080p");
    expect(carriedBatchSuffix(source, "")).toBe("_1080p");
    expect(carryPrepareToBatch(source, "假期_mail.mp4", "/out")).toEqual({
      directory: "/out",
      fileName: "",
      suffix: "_mail",
    });
    expect(carryPrepareToBatch(source, "成片_1080p.mp4", "/out").suffix).toBe("_1080p");
    expect(carryPrepareToBatch(source, "成片_1080p.mp4", "/out").directory).toBe("/out");
  });

  it("refills the prepare page from the team suffix and resets a new prepare or batch", () => {
    const back = carryBatchToPrepare("/videos/假期.mov", "_mail", "/out");
    expect(back.fileName).toBe("假期_mail.mp4");
    expect(back.directory).toBe("/out");
    expect(back.suffix).toBe("_mail");

    const again = freshOutputSettings("/videos/假期.mov");
    expect(again.directory).toBeNull();
    expect(again.fileName).toBe("假期_1080p.mp4");
    expect(again.suffix).toBe("_1080p");
    expect(freshBatchSettings()).toEqual({ directory: null, fileName: "", suffix: "_1080p" });
    expect(restoreOutputSettings("/videos/假期.mov", "single").fileName).toBe("假期_1080p.mp4");
    expect(restoreOutputSettings("/videos/假期.mov", "single").directory).toBeNull();
    expect(restoreOutputSettings("/videos/假期.mov", "batch").suffix).toBe("_1080p");
    expect(normalizeOutputPlan({ directory: "  /out  ", fileName: "  ", suffix: "  " })).toEqual({
      directory: "/out",
      fileName: null,
      suffix: null,
    });
  });
});
