// The file name an e-mail attachment is written under.

import { extname } from "node:path";
import { slug } from "@/lib/shared/slug";

/** The attachment's file name: its place in the mail, its name in ASCII, the extension `ext` it is written under. */
export function attachmentFile(index: number, name: string, ext: string): string {
  const own = extname(name);
  return `${String(index + 1).padStart(2, "0")}-${slug(name.slice(0, -own.length || undefined)) || "priloha"}${ext}`;
}
