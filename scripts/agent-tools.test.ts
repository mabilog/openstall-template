import { describe, expect, test } from "vitest";
import { failureLines, FULL, QUICK, stepEnv } from "./check";
import { fileKey, keysOf, outline, pick } from "./content-get";
import { byNumber, checksOf, nextTask, parsePlan, readFirst, report, stepNames, stepOverview } from "./task";

const plan = [
  "| Done | Task | Depends on |",
  "| --- | --- | --- |",
  "| 23 Dec 2026 | [1.1 Setup](tasks/1-1-setup.md) | - |",
  "| 23 Dec 2026 | [1.2 Modules](tasks/1-2-modules.md) | 1.1 |",
  "| Built, 23 Dec 2026. Works | [2.1 Files](tasks/2-1-files.md) | 1.2 |",
  "|  | [2.2 Save](tasks/2-2-save.md) | 2.1 |",
  "|  | [2.3 Pages](tasks/2-3-pages.md) | 2.2, 1.5 |",
  "|  | [3.1 Sign in](tasks/3-1-sign-in.md) | 9.9 |",
  "",
  "| Done | Task | Depends on |",
  "| --- | --- | --- |",
  "| Accepted by the project’s owner | [1.5 Verdict](tasks/1-5-verdict.md) | 1.4 |",
].join("\n");

describe("task", () => {
  test("reads every task row of the plan, with its dependencies", () => {
    const rows = parsePlan(plan);
    expect(rows.map((row) => row.id)).toEqual(["1.1", "1.2", "2.1", "2.2", "2.3", "3.1", "1.5"]);
    expect(rows.find((row) => row.id === "1.1")?.deps).toEqual([]);
    expect(rows.find((row) => row.id === "2.3")?.deps).toEqual(["2.2", "1.5"]);
    expect(rows.find((row) => row.id === "2.1")?.done).toBe("Built, 23 Dec 2026. Works");
  });

  test("picks the first open task whose dependencies are done; Built counts as done", () => {
    expect(nextTask(parsePlan(plan))?.id).toBe("2.2");
  });

  test("picks nothing when every open task waits on one that is not done", () => {
    const blocked = parsePlan("| | [3.1 Sign in](tasks/3-1-sign-in.md) | 9.9 |");
    expect(nextTask(blocked)).toBeUndefined();
  });

  test("sorts 4.10 after 4.9", () => {
    expect(["4.10", "4.9", "4.2"].sort(byNumber)).toEqual(["4.2", "4.9", "4.10"]);
  });

  test("lists a step's tasks in order, with what each waits for", () => {
    const rows = parsePlan(
      [
        "| 23 Dec 2026 | [2.3 Pages](tasks/2-3-pages.md) | 2.2 |",
        "|  | [4.10 Last](tasks/4-10-last.md) | 4.9 |",
        "|  | [4.2 Styles](tasks/4-2-styles.md) | 4.1 |",
        "|  | [4.1 Theme](tasks/4-1-theme.md) | 2.3, 2.4 |",
        "|  | [4.9 Ninth](tasks/4-9-ninth.md) | 4.8 |",
      ].join("\n"),
    );
    const names = stepNames("### Step 4. Styling and languages\n\n### Step 5. Store\n");
    expect(stepOverview("4", rows, names).split("\n").slice(0, 5)).toEqual([
      "Step 4. Styling and languages",
      "",
      "4.1  Theme  [waits for 2.4]  depends on: 2.3, 2.4",
      "4.2  Styles  [waits for 4.1]  depends on: 4.1",
      "4.9  Ninth  [waits for 4.8]  depends on: 4.8",
    ]);
  });

  test("reads the Read first files, relative to docs", () => {
    expect(readFirst("# T\n**Read first:** `context/styling.md`, `context/content-format.md`, `questions.md` (7)\n")).toEqual([
      "context/styling.md",
      "context/content-format.md",
      "questions.md",
    ]);
  });

  test("reads the checks, and marks the ones for a person", () => {
    const task = "## Checks\n\n- [ ] A thing\n- [x] **(person)** Done by hand\n\n## Not in this task\n- [ ] not a check\n";
    expect(checksOf(task)).toEqual([
      { ticked: false, person: false, text: "A thing" },
      { ticked: true, person: true, text: "(person) Done by hand" },
    ]);
  });

  test("reports status, dependencies, files and checks in one short block", () => {
    const rows = parsePlan(plan);
    const row = rows.find((candidate) => candidate.id === "2.3");
    const task = "**Read first:** `context/architecture.md`\n\n## Checks\n\n- [ ] Pages work\n";
    const text = report(row!, task, rows);
    expect(text).toContain("Depends on: 2.2 (NOT DONE), 1.5 (done)");
    expect(text).toContain("  docs/context/architecture.md");
    expect(text).toContain("Checks: 0 of 1 ticked");
  });
});

describe("check", () => {
  test("runs the quick gate, and the full one adds the browser tests and the build", () => {
    expect(QUICK).toEqual(["lint", "typecheck", "test:unit"]);
    expect(FULL).toEqual([...QUICK, "test", "build"]);
  });

  test("gives each step a clean NODE_ENV, as Vite leaves it set to development", () => {
    const env = stepEnv({ NODE_ENV: "development", PATH: "/bin", GOOGLE_CLIENT_ID: "x" });
    expect(env).toEqual({ PATH: "/bin", GOOGLE_CLIENT_ID: "x" });
  });

  test("keeps the lines that point at a failure", () => {
    const output = "ok one\nFAIL  src/a.test.ts > adds\nAssertionError: expected 1 to be 2\n   at src/a.test.ts:12:5\nok two\n";
    expect(failureLines(output)).toEqual([
      "FAIL  src/a.test.ts > adds",
      "AssertionError: expected 1 to be 2",
      "   at src/a.test.ts:12:5",
      "...",
      "ok one",
      "FAIL  src/a.test.ts > adds",
      "AssertionError: expected 1 to be 2",
      "   at src/a.test.ts:12:5",
      "ok two",
    ]);
  });

  test("shows the end of the output when no line looks like a failure", () => {
    const output = Array.from({ length: 50 }, (_, index) => `line ${index}`).join("\n");
    expect(failureLines(output)).toHaveLength(30);
    expect(failureLines(output).at(-1)).toBe("line 49");
  });
});

const page = {
  schemaVersion: 1,
  id: "home",
  modules: [
    {
      type: "Hero",
      props: {
        id: "hero-1",
        blocks: [
          { type: "Heading", props: { id: "h1", text: { en: "Hi" } } },
          { type: "Button", props: { id: "b1", label: { en: "Buy" } } },
        ],
      },
    },
    { type: "Footer", props: { id: "footer-1" } },
  ],
};

describe("content:get", () => {
  test("names a file the same way with or without its folder and extension", () => {
    expect(fileKey("content/pages/home.json")).toBe("pages/home");
    expect(fileKey("pages/home")).toBe("pages/home");
  });

  test("follows keys, numbers and #IDs", () => {
    expect(pick(page, ["modules", "#hero-1", "props", "blocks", "#h1", "props", "text", "en"])).toEqual({ ok: true, value: "Hi" });
    expect(pick(page, ["modules", "0", "type"])).toEqual({ ok: true, value: "Hero" });
  });

  test("says where a path stopped and what is there instead", () => {
    const missing = pick(page, ["modules", "#nope"]);
    expect(missing).toEqual({ ok: false, message: '"#nope" is not in modules. It has IDs hero-1, footer-1.' });
    const badKey = pick(page, ["modules", "0", "title"]);
    expect(badKey).toEqual({ ok: false, message: '"title" is not in modules.0. Keys there: type, props.' });
  });

  test("draws the item tree, indented under each parent", () => {
    expect(outline(page)).toEqual(["[modules]", "Hero hero-1", "  Heading h1 (blocks)", "  Button b1 (blocks)", "Footer footer-1"]);
  });

  test("lists the top-level keys with their sizes", () => {
    expect(keysOf(page)).toEqual(["schemaVersion: 1", "id: \"home\"", "modules: list of 2"]);
  });
});
