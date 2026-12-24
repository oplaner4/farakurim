import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { ROOT } from "../content-files";
import { execute, parseCommand, type Deps } from "./command";

const LINKS = {
  groups: [
    {
      id: "a",
      title: "Group",
      color: "blue",
      links: [{ name: "A", description: "Old description", href: "https://example.org/a" }],
    },
  ],
};

let root: string;
let folder: string;
let log: MockInstance<typeof console.log>;
let links: string[];
let test: ReturnType<typeof vi.fn<Deps["test"]>>;
let deps: Deps;

const content = (name: string) => join(root, "src/content", name);
const read = (path: string) => readFileSync(path, "utf8");
const writeJson = (path: string, data: unknown) => writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
const printed = () => log.mock.calls.map((call) => call.join(" ")).join("\n");

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "change-content-root-"));
  folder = mkdtempSync(join(tmpdir(), "change-content-copy-"));
  mkdirSync(join(root, "src/content"), { recursive: true });
  writeJson(content("web-links.json"), LINKS);
  log = vi.spyOn(console, "log").mockImplementation(() => undefined);
  links = ["/uploads/a.pdf"];
  test = vi.fn<Deps["test"]>();
  deps = { root, links: () => links, test };
});

afterEach(() => {
  log.mockRestore();
  rmSync(root, { recursive: true, force: true });
  rmSync(folder, { recursive: true, force: true });
});

describe("parseCommand", () => {
  it("reads get", () => {
    expect(parseCommand(["get", "web-links.json", "/tmp/x"])).toEqual({
      action: "get",
      file: "web-links.json",
      folder: "/tmp/x",
    });
  });

  it("reads put with and without --check", () => {
    expect(parseCommand(["put", "web-links.json", "/tmp/c.json"])).toEqual({
      action: "put",
      file: "web-links.json",
      copy: "/tmp/c.json",
      check: false,
    });
    expect(parseCommand(["put", "web-links.json", "/tmp/c.json", "--check"])).toMatchObject({ check: true });
  });

  it("refuses an unknown action, a missing argument, an unknown option and --check on get", () => {
    expect(() => parseCommand([])).toThrow("Usage:");
    expect(() => parseCommand(["fetch", "a", "b"])).toThrow("Usage:");
    expect(() => parseCommand(["get", "a"])).toThrow("Usage:");
    expect(() => parseCommand(["put", "a", "b", "c"])).toThrow("Usage:");
    expect(() => parseCommand(["put", "a", "b", "--chek"])).toThrow("Usage:");
    expect(() => parseCommand(["get", "a", "b", "--check"])).toThrow("Usage:");
  });
});

describe("get", () => {
  it("copies the file to the folder, by name or by path", async () => {
    await execute({ action: "get", file: "web-links.json", folder }, deps);
    expect(read(join(folder, "web-links.json"))).toBe(read(content("web-links.json")));
    expect(printed()).toBe(`Copied web-links.json to ${join(folder, "web-links.json")}`);
    rmSync(join(folder, "web-links.json"));
    await execute({ action: "get", file: "src/content/web-links.json", folder }, deps);
    expect(read(join(folder, "web-links.json"))).toBe(read(content("web-links.json")));
  });

  it.each(["service-sheets.json", "site.ts", "news/2026/01.json", "../../package.json"])("refuses %s", async (file) => {
    await expect(execute({ action: "get", file, folder }, deps)).rejects.toThrow(
      `${file} is not a file a change may touch\n`,
    );
  });

  it("lists the files a change may touch", async () => {
    await expect(execute({ action: "get", file: "site.ts", folder }, deps)).rejects.toThrow(
      /\nnext: change only one of these files: .*parish-council\.json/,
    );
  });

  it("refuses a folder inside the checkout, also through a symlink, and a copy that links into it", async () => {
    const inside = join(root, "src");
    for (const target of [root, inside]) {
      await expect(execute({ action: "get", file: "web-links.json", folder: target }, deps)).rejects.toThrow(
        `${target} is inside the checkout: give a folder outside it`,
      );
    }
    const link = join(folder, "link");
    symlinkSync(inside, link);
    await expect(execute({ action: "get", file: "web-links.json", folder: link }, deps)).rejects.toThrow(
      "is inside the checkout",
    );
    symlinkSync(content("web-links.json"), join(folder, "web-links.json"));
    await expect(execute({ action: "get", file: "web-links.json", folder }, deps)).rejects.toThrow(
      "is inside the checkout",
    );
  });

  it("refuses a file changed with its own command", async () => {
    await expect(execute({ action: "get", file: "schedule-exceptions.json", folder }, deps)).rejects.toThrow(
      "schedule-exceptions.json is changed with pnpm add-exception\nnext: follow parish-manage-exceptions",
    );
    await expect(execute({ action: "get", file: "venues.json", folder }, deps)).rejects.toThrow(
      "venues.json is changed with pnpm venue\nnext: follow parish-manage-venues",
    );
  });
});

describe("put", () => {
  const copy = () => join(folder, "web-links.json");
  const edited = () => ({
    groups: [{ ...LINKS.groups[0], links: [{ ...LINKS.groups[0].links[0], description: "New description" }] }],
  });
  const put = (check = false) => execute({ action: "put", file: "web-links.json", copy: copy(), check }, deps);

  it("refuses a copy that is not JSON", async () => {
    writeFileSync(copy(), "{ not json");
    await expect(put()).rejects.toThrow("is not a JSON file");
  });

  it("refuses a copy its schema refuses, naming the field", async () => {
    const bad = edited();
    delete (bad.groups[0].links[0] as { href?: string }).href;
    writeJson(copy(), bad);
    const before = read(content("web-links.json"));
    await expect(put()).rejects.toThrow(/groups\.0\.links: .*\nnext: fix the copy at these paths$/);
    expect(read(content("web-links.json"))).toBe(before);
  });

  it("refuses a copy equal to the file", async () => {
    writeJson(copy(), LINKS);
    await expect(put()).rejects.toThrow("Nothing changed in web-links.json\nnext: edit the copy");
  });

  it("refuses a file changed with its own command", async () => {
    writeJson(content("schedule-exceptions.json"), []);
    await expect(
      execute({ action: "put", file: "schedule-exceptions.json", copy: copy(), check: false }, deps),
    ).rejects.toThrow("is changed with pnpm add-exception");
  });

  it("writes nothing with --check", async () => {
    writeJson(copy(), edited());
    const before = read(content("web-links.json"));
    await put(true);
    expect(printed()).toBe("Changed: groups[0].links[0].description");
    expect(read(content("web-links.json"))).toBe(before);
    expect(test).not.toHaveBeenCalled();
  });

  it("writes the Prettier-formatted file and runs its tests", async () => {
    writeFileSync(copy(), JSON.stringify(edited()));
    await put();
    const after = read(content("web-links.json"));
    expect(after).toBe(`${JSON.stringify(edited(), null, 2)}\n`);
    expect(JSON.parse(after)).toEqual(edited());
    expect(test).toHaveBeenCalledWith(content("web-links.json"), ["src/content/loaders/web-links.test.ts"]);
    expect(printed()).toBe("Changed: groups[0].links[0].description\nUpdated web-links.json");
  });

  it("does not run the tests for a file without any", async () => {
    const support = JSON.parse(readFileSync(join(ROOT, "src/content/support.json"), "utf8"));
    writeJson(content("support.json"), support);
    support.support.projects[0].title += "!";
    writeJson(copy(), support);
    await execute({ action: "put", file: "support.json", copy: copy(), check: false }, deps);
    expect(JSON.parse(read(content("support.json"))).support.year).toBe(support.support.year);
    expect(test).not.toHaveBeenCalled();
  });

  it("puts the file back when the links report a new one", async () => {
    writeJson(copy(), edited());
    const before = read(content("web-links.json"));
    let calls = 0;
    deps.links = () => (calls++ === 0 ? ["/uploads/a.pdf"] : ["/uploads/a.pdf", "/uploads/b.pdf"]);
    await expect(put()).rejects.toThrow(
      "links /uploads/b.pdf, which the site does not link yet\nnext: link only files the site already links",
    );
    expect(read(content("web-links.json"))).toBe(before);
  });

  it("puts the file back when a test fails", async () => {
    writeJson(copy(), edited());
    const before = read(content("web-links.json"));
    test.mockImplementation(() => {
      throw new Error("tests failed");
    });
    await expect(put()).rejects.toThrow("tests failed");
    expect(read(content("web-links.json"))).toBe(before);
  });
});

describe("put of a partly frozen file", () => {
  const petrklic = JSON.parse(readFileSync(join(ROOT, "src/content/petrklic.json"), "utf8"));
  const issues = petrklic.issues;
  const put = (data: unknown, check: boolean) => {
    const copy = join(folder, "petrklic.json");
    writeJson(copy, data);
    return execute({ action: "put", file: "petrklic.json", copy, check }, deps);
  };

  beforeEach(() => {
    writeJson(content("petrklic.json"), petrklic);
  });

  it("refuses a changed issue, with and without --check", async () => {
    const changed = { ...petrklic, issues: [{ ...issues[0], pageCount: 41 }, ...issues.slice(1)] };
    await expect(put(changed, true)).rejects.toThrow(
      /changes the Petrklíč issues.*\nnext: leave `issues` as they are; .*parish-correct-petrklic$/,
    );
    await expect(put(changed, false)).rejects.toThrow("changes the Petrklíč issues");
    expect(JSON.parse(read(content("petrklic.json")))).toEqual(petrklic);
  });

  it("passes a changed lead", async () => {
    await put({ ...petrklic, texts: { ...petrklic.texts, lead: "New" } }, false);
    expect(JSON.parse(read(content("petrklic.json"))).texts.lead).toBe("New");
  });
});
