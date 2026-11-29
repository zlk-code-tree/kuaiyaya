import { access, constants, stat, statfs } from "node:fs/promises";
import { isAbsolute, resolve } from "node:path";
import type { GuardResult, ProbeInfo } from "../../shared/types";
import { isTargetTooLarge } from "../../shared/bitrate";
import { MSG } from "../../shared/messages";
import { outputNeedByDirectory, type OutputDiskItem } from "../../shared/output-disk";

export async function checkGuards(
  probe: ProbeInfo,
  targetMB: number | null,
  outputDirectory?: string | null,
  readFree: (dir: string) => Promise<number | null> = readFreeBytes,
): Promise<GuardResult> {
  if (targetMB != null && isTargetTooLarge(targetMB, probe.sizeBytes)) {
    return { ok: false, reason: "target_too_large", message: MSG.targetTooLarge };
  }
  return checkOutputPlan([{ filePath: probe.path, targetMB, sizeBytes: probe.sizeBytes }], outputDirectory ?? null, readFree);
}

/** 开始前按真正要写的目录查权限，并把同一目录里要压的体积加总。 */
export async function checkOutputPlan(
  items: readonly OutputDiskItem[],
  directory: string | null,
  readFree: (dir: string) => Promise<number | null> = readFreeBytes,
): Promise<GuardResult> {
  const shared = directory?.trim() ? directory.trim() : null;
  if (shared && (!isAbsolute(shared) || shared.includes("\0"))) {
    return { ok: false, reason: "no_write", message: MSG.outputNotFolder };
  }
  const groups = outputNeedByDirectory(items, shared);
  for (const [dir, need] of groups) {
    const blocked = await checkOneDirectory(dir, need, items, shared != null, readFree);
    if (!blocked.ok) return blocked;
  }
  return { ok: true };
}

async function checkOneDirectory(
  dir: string,
  need: number,
  items: readonly OutputDiskItem[],
  custom: boolean,
  readFree: (dir: string) => Promise<number | null>,
): Promise<GuardResult> {
  const denied = custom ? MSG.noWriteCustom : MSG.noWrite;
  for (const item of items) {
    if (resolve(dir) === resolve(item.filePath)) {
      return { ok: false, reason: "no_write", message: MSG.outputIsSource };
    }
  }
  try {
    const info = await stat(dir);
    if (!info.isDirectory()) return { ok: false, reason: "no_write", message: custom ? MSG.outputNotFolder : denied };
    await access(dir, constants.W_OK);
  } catch {
    return { ok: false, reason: "no_write", message: denied };
  }
  const free = await readFree(dir);
  if (free != null && free < need) {
    const needMB = Math.ceil(need / (1024 * 1024));
    return {
      ok: false,
      reason: "disk_low",
      requiredMB: needMB,
      message: `${MSG.diskLowPrefix}${needMB} MB${MSG.diskLowSuffix}`,
    };
  }
  return { ok: true };
}

async function readFreeBytes(dir: string): Promise<number | null> {
  try {
    const fs = await statfs(dir);
    return Number(fs.bavail) * Number(fs.bsize);
  } catch {
    return null;
  }
}
