import { isTargetTooLarge, requiredDiskBytes } from "./bitrate";

export interface OutputDiskItem {
  filePath: string;
  targetMB: number | null;
  sizeBytes: number;
}

/** 父目录。批量默认「原片同目录」时，按这个字符串把要写进同一目录的条目加总。 */
export function parentDirectory(filePath: string): string {
  const slash = Math.max(filePath.lastIndexOf("/"), filePath.lastIndexOf("\\"));
  if (slash < 0) return ".";
  if (slash === 0) return filePath.slice(0, 1);
  return filePath.slice(0, slash);
}

/**
 * 真正要压的条目（上限已经不小于原片的跳过，不占磁盘）按输出目录加总。
 * directory 有值时全队共用这一处；否则各回原片所在目录。
 */
export function outputNeedByDirectory(items: readonly OutputDiskItem[], directory: string | null): Map<string, number> {
  const shared = directory?.trim() ? directory.trim() : null;
  const groups = new Map<string, number>();
  for (const item of items) {
    if (item.targetMB != null && isTargetTooLarge(item.targetMB, item.sizeBytes)) continue;
    const dir = shared ?? parentDirectory(item.filePath);
    const need = requiredDiskBytes(item.targetMB, item.sizeBytes);
    groups.set(dir, (groups.get(dir) ?? 0) + need);
  }
  return groups;
}
