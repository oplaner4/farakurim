import { describe, expect, it } from "vitest";
import { ROOT } from "../content-files";
import { execute, parseCommand } from "./command";
import { linkedUploads } from "./linked";

/** Runs the command with `serverList` as the server's answer, returning the printed lines. */
const run = async (action: "linked" | "unused", serverList = "") => {
  const lines: string[] = [];
  await execute(
    { action },
    ROOT,
    () => serverList,
    (line) => lines.push(line),
  );
  return lines;
};

describe("parseCommand", () => {
  it("takes linked or unused alone", () => {
    expect(parseCommand(["linked"])).toEqual({ action: "linked" });
    expect(parseCommand(["unused"])).toEqual({ action: "unused" });
    for (const args of [[], ["delete"], ["unused", "x"], ["unused", "--local"]])
      expect(() => parseCommand(args)).toThrow("Usage: pnpm uploads");
  });
});

describe("execute", () => {
  it("prints each linked upload on its own line, without asking the server", async () => {
    const lines: string[] = [];
    const listServer = () => {
      throw new Error("asked the server");
    };
    await execute({ action: "linked" }, ROOT, listServer, (line) => lines.push(line));
    expect(lines).toEqual(await linkedUploads(ROOT));
  });

  it("prints the server's files nothing links, a total per folder and the sum", async () => {
    const [linked] = await linkedUploads(ROOT);
    expect(await run("unused", `1000 ${linked}\n2000 /uploads/stare/a.pdf\n`)).toEqual([
      "/uploads/stare/a.pdf  2.0 kB",
      "",
      "/uploads/stare/  1 file  2.0 kB",
      "Unused: 1 of 2 files on the server, 2.0 kB of 3.0 kB. Nothing was deleted.",
    ]);
  });

  it("refuses an empty list from the server", async () => {
    await expect(run("unused", "\n")).rejects.toThrow("the server listed no uploads");
  });
});
