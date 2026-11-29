/** 纯字符串版，渲染进程也可调用（不依赖 node:path）。 */

import type { Size } from "./scale";
import type { OutputPlan } from "./types";

/** 画面清晰度档。输出文件名不使用它，默认后缀固定为 `_1080p`。 */
export function outputTag(size?: Size): string {
  if (!size) return "1080p";
  const long = Math.max(size.width, size.height);
  const short = Math.min(size.width, size.height);
  if (long >= 1920 || short >= 1080) return "1080p";
  if (short >= 720 || long >= 1280) return "720p";
  return `${short}p`;
}

export function fileStem(inputPath: string): string {
  const file = inputPath.split(/[/\\]/).pop() ?? "video";
  const dot = file.lastIndexOf(".");
  return dot > 0 ? file.slice(0, dot) : file;
}

/** 默认文件名固定为「原名_1080p.mp4」，不跟分辨率走。 */
export const DEFAULT_OUTPUT_SUFFIX = "_1080p";

export function defaultOutputName(inputPath: string): string {
  return `${safeStem(inputPath)}${DEFAULT_OUTPUT_SUFFIX}.mp4`;
}

export function suggestedOutputName(inputPath: string, _size?: Size): string {
  return defaultOutputName(inputPath);
}

/** 单文件文件名。空的、清掉的、不能用的都回到默认，不另报错。扩展名强制 .mp4。 */
export function singleOutputName(inputPath: string, fileName?: string | null): string {
  const name = sanitizeFileName(fileName ?? "");
  if (!name) return defaultOutputName(inputPath);
  return name;
}

/** 批量全队后缀。空的回到 `_1080p`。 */
export function normalizeBatchSuffix(raw?: string | null): string {
  let text = sanitizeSuffix(raw ?? "");
  if (!text) return DEFAULT_OUTPUT_SUFFIX;
  if (/\.mp4$/i.test(text)) text = text.slice(0, -4).trim();
  return text || DEFAULT_OUTPUT_SUFFIX;
}

export function batchOutputName(inputPath: string, suffix?: string | null): string {
  return `${safeStem(inputPath)}${normalizeBatchSuffix(suffix)}.mp4`;
}

/**
 * 准备页的完整文件名若仍是「这一支原名 + 后缀」，返回那个后缀。
 * 原名被改掉、或清空时，返回默认 `_1080p`。文件夹由调用方另外带走。
 */
export function carriedBatchSuffix(sourcePath: string, fileName: string): string {
  const trimmed = fileName.trim();
  if (!trimmed) return DEFAULT_OUTPUT_SUFFIX;
  const name = sanitizeFileName(trimmed);
  if (!name) return DEFAULT_OUTPUT_SUFFIX;
  const stem = safeStem(sourcePath);
  const base = name.slice(0, -4);
  if (!base.startsWith(stem)) return DEFAULT_OUTPUT_SUFFIX;
  return normalizeBatchSuffix(base.slice(stem.length));
}

export function normalizeOutputPlan(raw?: Partial<OutputPlan> | null): OutputPlan {
  const directory = typeof raw?.directory === "string" ? raw.directory.trim() : "";
  const fileName = typeof raw?.fileName === "string" ? raw.fileName.trim() : "";
  const suffix = typeof raw?.suffix === "string" ? raw.suffix.trim() : "";
  return {
    directory: directory || null,
    fileName: fileName || null,
    suffix: suffix || null,
  };
}

/** 文件名本身不拦截。目录里的空字符留给主进程判无效。 */
export function outputPlanProblem(plan: OutputPlan): string | null {
  if (plan.directory?.includes("\0")) return "所选文件夹无效。";
  return null;
}

/** 主进程用：单文件看 fileName，批量看 suffix，都空则默认原名_1080p.mp4。 */
export function resolveOutputFileName(inputPath: string, output?: Pick<OutputPlan, "fileName" | "suffix"> | null): string {
  if (output?.fileName && output.fileName.trim()) return singleOutputName(inputPath, output.fileName);
  if (output?.suffix && output.suffix.trim()) return batchOutputName(inputPath, output.suffix);
  return defaultOutputName(inputPath);
}

function sanitizeFileName(raw: string): string {
  let name = stripControl(raw.trim().replace(/[/\\]/g, "")).trim();
  if (!name || name === "." || name === "..") return "";
  if (/[<>:"|?*]/.test(name)) name = name.replace(/[<>:"|?*]/g, "");
  name = name.trim();
  if (!name || name === "." || name === "..") return "";
  if (!/\.mp4$/i.test(name)) name += ".mp4";
  if (name.toLowerCase() === ".mp4") return "";
  return name;
}

function sanitizeSuffix(raw: string): string {
  return stripControl(raw.trim().replace(/[/\\]/g, "")).replace(/[<>:"|?*]/g, "").trim();
}

export function suffixedFileName(fileName: string, index: number): string {
  if (index < 2) return fileName;
  const dot = fileName.lastIndexOf(".");
  const stem = dot > 0 ? fileName.slice(0, dot) : fileName;
  const ext = dot > 0 ? fileName.slice(dot) : "";
  return `${stem} (${index})${ext}`;
}

function stripControl(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code <= 31 || code === 127) continue;
    out += text[i] ?? "";
  }
  return out;
}

function safeStem(inputPath: string): string {
  const cleaned = stripControl(fileStem(inputPath)).trim();
  if (!cleaned || cleaned === "." || cleaned === "..") return "video";
  return cleaned;
}
