// What a content change may not change in a file that is only partly its to change: the Petrklíč issues (their PDFs
// and notes go through parish-correct-petrklic) and, in the gallery, everything but the albums' titles.

import { isDeepStrictEqual } from "node:util";

type Json = Record<string, unknown> | undefined;
const asRecord = (value: unknown): Json => (value && typeof value === "object" ? (value as Json) : undefined);

/** `file` is the name under src/content/; `before` and `after` the parsed JSON. Why `after` may not stand, if so. */
export function frozenProblem(file: string, before: unknown, after: unknown): string | undefined {
  const [was, now] = [asRecord(before), asRecord(after)];
  if (file === "petrklic.json") {
    return isDeepStrictEqual(was?.issues, now?.issues)
      ? undefined
      : "it changes the Petrklíč issues, which a content change may not (parish-correct-petrklic)";
  }
  if (file === "gallery.json") {
    const albums = (record: Json) =>
      Array.isArray(record?.albums)
        ? record.albums.map((album) => ({ ...asRecord(album), title: undefined }))
        : undefined;
    return was?.profileUrl === now?.profileUrl && isDeepStrictEqual(albums(was), albums(now))
      ? undefined
      : "it changes the gallery beyond the albums' titles";
  }
  return undefined;
}
