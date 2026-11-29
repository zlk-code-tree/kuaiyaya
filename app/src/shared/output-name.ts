import { basename, dirname, join, resolve } from "node:path";
import { resolveOutputFileName, suffixedFileName, suggestedOutputName } from "./filename";
import type { OutputPlan } from "./types";

export { suggestedOutputName };

export function partialPath(finalPath: string): string {
  return `${finalPath}.partial`;
}

export function passLogPrefix(finalPath: string): string {
  return `${finalPath}.x265pass`;
}

/**
 * 分配最终路径。重名、或解析后等于原片时自动加 (2)、(3)。
 * held 里记下解析后的最终路径和 .partial，避免并发抢同一个。
 */
export function allocateOutputPath(
  inputPath: string,
  exists: (p: string) => boolean,
  output?: Pick<OutputPlan, "directory" | "fileName" | "suffix"> | null,
  held?: Set<string>,
): string {
  const dir = output?.directory?.trim() ? output.directory.trim() : dirname(inputPath);
  const fileName = resolveOutputFileName(inputPath, output);
  const source = resolve(inputPath);
  for (let i = 1; i < 1000; i++) {
    const name = suffixedFileName(fileName, i);
    const candidate = join(dir, name);
    if (basename(candidate) !== name) break;
    const resolved = resolve(candidate);
    const partial = resolve(partialPath(candidate));
    if (resolved === source) continue;
    if (exists(candidate) || (resolved !== candidate && exists(resolved))) continue;
    if (held?.has(resolved) || held?.has(partial)) continue;
    held?.add(resolved);
    held?.add(partial);
    return candidate;
  }
  throw new Error("无法分配不冲突的输出文件名");
}
