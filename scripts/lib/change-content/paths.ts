// Where two parsed JSON values differ, as paths (`groups[2].links[0].description`), so a reader sees how much a
// change touches.

import { isDeepStrictEqual } from "node:util";

const MAX_PATHS = 10;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function walk(before: unknown, after: unknown, path: string, out: string[]) {
  if (isDeepStrictEqual(before, after)) return;
  if (Array.isArray(before) && Array.isArray(after)) {
    for (let i = 0; i < Math.max(before.length, after.length); i++) {
      if (i < before.length && i < after.length) walk(before[i], after[i], `${path}[${i}]`, out);
      else out.push(`${path}[${i}]`);
    }
  } else if (isObject(before) && isObject(after)) {
    for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
      const here = path ? `${path}.${key}` : key;
      if (key in before && key in after) walk(before[key], after[key], here, out);
      else out.push(here);
    }
  } else {
    out.push(path);
  }
}

/**
 * The paths where `after` differs from `before`: dotted keys and `[n]` indexes, arrays compared by index. An item or
 * key that is only in one of them is one path, not its leaves. After 10 paths the rest is one `and <n> more`.
 */
export function changedPaths(before: unknown, after: unknown): string[] {
  const all: string[] = [];
  walk(before, after, "", all);
  return all.length <= MAX_PATHS ? all : [...all.slice(0, MAX_PATHS), `and ${all.length - MAX_PATHS} more`];
}
