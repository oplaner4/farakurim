// The staged uploads nothing links: the files of the staging folder (a mirror of the server's after
// `pnpm pull-uploads`) that are not among the linked ones, with their sizes. Only a list: nothing is deleted.

import { readdirSync, statSync } from "node:fs";
import { join, posix, relative } from "node:path";
import { UPLOADS_PATH } from "@/lib/shared/uploads";

export type StagedFile = { link: string; bytes: number };

/** Every file in `uploadsDir` as the site would link it ("/uploads/aktuality/x.pdf"), with its size, sorted. */
export function stagedFiles(uploadsDir: string): StagedFile[] {
  return readdirSync(uploadsDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const file = join(entry.parentPath, entry.name);
      const link = `${UPLOADS_PATH}${relative(uploadsDir, file).split("\\").join("/")}`;
      return { link, bytes: statSync(file).size };
    })
    .sort((a, b) => a.link.localeCompare(b.link));
}

/** The files of `staged` that `linked` does not name. */
export const unusedFiles = (staged: StagedFile[], linked: Iterable<string>) => {
  const used = new Set(linked);
  return staged.filter((file) => !used.has(file.link));
};

/** `files` grouped by their folder ("/uploads/fotogalerie/x"), with the count and size of each, by folder. */
export function byFolder(files: StagedFile[]): { folder: string; count: number; bytes: number }[] {
  const folders = new Map<string, { count: number; bytes: number }>();
  for (const { link, bytes } of files) {
    const folder = posix.dirname(link);
    const total = folders.get(folder) ?? { count: 0, bytes: 0 };
    folders.set(folder, { count: total.count + 1, bytes: total.bytes + bytes });
  }
  return [...folders].map(([folder, total]) => ({ folder, ...total })).sort((a, b) => a.folder.localeCompare(b.folder));
}

/** A size as people read it: "980 B", "412 kB", "9.8 MB", "1.1 GB" (decimal units). */
export function formatSize(bytes: number): string {
  const units = ["B", "kB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit++;
  }
  return `${unit === 0 || value >= 100 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`;
}
