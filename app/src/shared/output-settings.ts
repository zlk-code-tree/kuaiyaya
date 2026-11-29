import {
  DEFAULT_OUTPUT_SUFFIX,
  batchOutputName,
  carriedBatchSuffix,
  defaultOutputName,
  normalizeBatchSuffix,
} from "./filename";

/** 这一次准备页或这一批队列上的输出选择。新开一轮时回到默认，不沿用上一轮。 */
export interface OutputSettings {
  /** null：原片同目录。批量在 null 时各支回各自目录。 */
  directory: string | null;
  /** 单文件输入框里的完整文件名。 */
  fileName: string;
  /** 批量全队后缀。 */
  suffix: string;
}

export function freshOutputSettings(sourcePath: string): OutputSettings {
  return {
    directory: null,
    fileName: defaultOutputName(sourcePath),
    suffix: DEFAULT_OUTPUT_SUFFIX,
  };
}

/** 新开一批：目录回原片同目录，后缀回 `_1080p`。 */
export function freshBatchSettings(): OutputSettings {
  return {
    directory: null,
    fileName: "",
    suffix: DEFAULT_OUTPUT_SUFFIX,
  };
}

/**
 * 准备页进入队列。文件夹照带。
 * 文件名仍是「原名 + 后缀」时带走后缀；原名被改掉则后缀回到 `_1080p`。
 */
export function carryPrepareToBatch(sourcePath: string, fileName: string, directory: string | null): OutputSettings {
  return {
    directory,
    fileName: "",
    suffix: carriedBatchSuffix(sourcePath, fileName),
  };
}

/** 队列回到准备页：这一支原名 + 当前全队后缀 + .mp4。文件夹照带。 */
export function carryBatchToPrepare(sourcePath: string, suffix: string, directory: string | null): OutputSettings {
  const normalized = normalizeBatchSuffix(suffix);
  return {
    directory,
    fileName: batchOutputName(sourcePath, normalized),
    suffix: normalized,
  };
}

export function restoreOutputSettings(sourcePath: string | null, mode: "single" | "batch"): OutputSettings {
  if (mode === "batch" || !sourcePath) return freshBatchSettings();
  return freshOutputSettings(sourcePath);
}

export function outputUsesDefault(settings: OutputSettings, sourcePath: string | null, mode: "single" | "batch"): boolean {
  if (settings.directory) return false;
  if (mode === "batch") return normalizeBatchSuffix(settings.suffix) === DEFAULT_OUTPUT_SUFFIX && settings.suffix.trim() === DEFAULT_OUTPUT_SUFFIX;
  if (!sourcePath) return !settings.fileName.trim();
  const name = settings.fileName.trim();
  return name === "" || name === defaultOutputName(sourcePath);
}
