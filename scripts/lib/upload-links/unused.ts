// The uploads on the server nothing links: the server's files (as `scripts/deploy.sh list-uploads` prints them) that
// are not among the linked ones, with their sizes. Only a list: nothing is deleted.

import { posix } from "node:path";
import { UPLOADS_PATH } from "@/lib/shared/uploads";

export type UploadedFile = { link: string; bytes: number };

/** One line of the server's list: "<size> <path>", the path as the site links it. */
const LIST_LINE = new RegExp(`^(\\d+) (${UPLOADS_PATH}\\S+)$`);

/**
 * The files of the server's list `text` ("117284 /uploads/aktuality/x.pdf" per line), sorted; a line in another form
 * throws, naming it, so a changed listing never passes as an empty or partial one.
 */
export function parseServerList(text: string): UploadedFile[] {
  return text
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => {
      const match = LIST_LINE.exec(line);
      if (!match) throw new Error(`unexpected line in the server's list of uploads: ${line}`);
      return { link: match[2], bytes: Number(match[1]) };
    })
    .sort((a, b) => a.link.localeCompare(b.link));
}

/** The files of `files` that `linked` does not name. */
export const unusedFiles = (files: UploadedFile[], linked: Iterable<string>) => {
  const used = new Set(linked);
  return files.filter((file) => !used.has(file.link));
};

/** `files` grouped by their folder ("/uploads/fotogalerie/x"), with the count and size of each, by folder. */
export function byFolder(files: UploadedFile[]): { folder: string; count: number; bytes: number }[] {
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
