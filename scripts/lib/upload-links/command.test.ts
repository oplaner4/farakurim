import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT } from "../content-files";
import { freshTempDir } from "../test-helpers/files";
import { execute, parseCommand } from "./command";
import { linkedUploads } from "./linked";

const tempDir = freshTempDir("uploads-command");

const run = async (action: "linked" | "unused", uploadsDir = tempDir()) => {
  const lines: string[] = [];
  await execute({ action }, ROOT, uploadsDir, (line) => lines.push(line));
  return lines;
};

describe("parseCommand", () => {
  it("takes linked or unused alone", () => {
    expect(parseCommand(["linked"])).toEqual({ action: "linked" });
    expect(parseCommand(["unused"])).toEqual({ action: "unused" });
    for (const args of [[], ["delete"], ["unused", "x"], ["unused", "--yes"]])
      expect(() => parseCommand(args)).toThrow("Usage: pnpm uploads");
  });
});

describe("execute", () => {
  it("prints each linked upload on its own line", async () => {
    expect(await run("linked")).toEqual(await linkedUploads(ROOT));
  });

  it("prints the staged files nothing links, a total per folder and the sum", async () => {
    const [linked] = await linkedUploads(ROOT);
    const write = (rel: string, bytes: number) => {
      mkdirSync(join(tempDir(), rel, ".."), { recursive: true });
      writeFileSync(join(tempDir(), rel), Buffer.alloc(bytes));
    };
    write(linked.slice("/uploads/".length), 1000);
    write("stare/a.pdf", 2000);
    expect(await run("unused")).toEqual([
      "/uploads/stare/a.pdf  2.0 kB",
      "",
      "/uploads/stare/  1 file  2.0 kB",
      "Unused: 1 of 2 files in uploads/, 2.0 kB of 3.0 kB. Nothing was deleted; the server may hold files that pnpm pull-uploads has not downloaded yet.",
    ]);
  });

  it("asks for pnpm pull-uploads without a staging folder", async () => {
    await expect(run("unused", join(tempDir(), "missing"))).rejects.toThrow("run pnpm pull-uploads first");
  });
});
