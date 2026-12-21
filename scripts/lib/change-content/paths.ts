// Where two parsed JSON values differ, as paths (`groups[2].links[0].description`), so a reader sees how much a
// change touches.

import { isDeepStrictEqual } from "node:util";

const MAX_PATHS = 10;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * The paths where two arrays differ. The equal items at both ends stay out, so an item added or removed inside a list
 * is one path, not every item after it; the items between are compared by place, and the longer side's rest is added
 * or removed.
 */
function walkArray(before: unknown[], after: unknown[], path: string, out: string[]) {
  const shorter = Math.min(before.length, after.length);
  let start = 0;
  while (start < shorter && isDeepStrictEqual(before[start], after[start])) start++;
  let end = 0;
  while (end < shorter - start && isDeepStrictEqual(before[before.length - 1 - end], after[after.length - 1 - end]))
    end++;
  const [beforeEnd, afterEnd] = [before.length - end, after.length - end];
  for (let i = start; i < Math.max(beforeEnd, afterEnd); i++) {
    if (i < beforeEnd && i < afterEnd) walk(before[i], after[i], `${path}[${i}]`, out);
    else out.push(`${path}[${i}]`);
  }
}

function walk(before: unknown, after: unknown, path: string, out: string[]) {
  if (isDeepStrictEqual(before, after)) return;
  if (Array.isArray(before) && Array.isArray(after)) {
    walkArray(before, after, path, out);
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
 * The paths where `after` differs from `before`: dotted keys and `[n]` indexes, arrays compared by place between their
 * equal ends. An item or key that is only in one of them is one path, not its leaves. After 10 paths the rest is one
 * `and <n> more`.
 */
export function changedPaths(before: unknown, after: unknown): string[] {
  const all: string[] = [];
  walk(before, after, "", all);
  return all.length <= MAX_PATHS ? all : [...all.slice(0, MAX_PATHS), `and ${all.length - MAX_PATHS} more`];
}
