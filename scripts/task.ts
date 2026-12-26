import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Prints one task from docs/plan.md: its status, dependencies, the files to read first, and its checks.
 * Usage: npm run task            the next task that can start
 *        npm run task -- 4.1     a named task, with its files and checks
 *        npm run task -- 4       an overview of every task in step 4, in order
 *        npm run task -- --list  every task with its status
 */

export type PlanRow = { id: string; name: string; file: string; done: string; deps: string[] };
export type Check = { ticked: boolean; person: boolean; text: string };

const ROW = /^\|\s*([^|]*?)\s*\|\s*\[(\d+\.\d+) ([^\]]+)\]\((tasks\/[^)]+)\)\s*\|\s*([^|]*?)\s*\|\s*$/;
const NUMBER = /\d+\.\d+/g;

/** The task rows of the plan. A "Done" cell that is not empty counts as done, including "Built". */
export function parsePlan(markdown: string): PlanRow[] {
  return markdown.split("\n").flatMap((line) => {
    const match = ROW.exec(line);
    if (!match) return [];
    const [, done = "", id = "", name = "", file = "", deps = ""] = match;
    return [{ id, name, file, done, deps: deps.match(NUMBER) ?? [] }];
  });
}

/** The step names from the plan's headings, by step number: "4" to "Styling and languages". */
export function stepNames(markdown: string): Map<string, string> {
  return new Map(
    [...markdown.matchAll(/^### Step (\d+)\. (.*)$/gm)].map((match) => [match[1] ?? "", (match[2] ?? "").trim()]),
  );
}

/**
 * One line per task in a step, in order, with what it waits for and whether it can start now.
 * The full checks stay with `npm run task -- <id>`, so this overview costs few tokens.
 */
export function stepOverview(step: string, rows: PlanRow[], names: Map<string, string>): string {
  const members = rows.filter((row) => row.id.split(".")[0] === step).sort((a, b) => byNumber(a.id, b.id));
  const done = new Set(rows.filter((row) => row.done !== "").map((row) => row.id));
  const lines = [`Step ${step}. ${names.get(step) ?? ""}`.trim(), ""];
  for (const row of members) {
    const waits = row.deps.filter((dep) => !done.has(dep));
    const status = row.done ? "done" : waits.length === 0 ? "can start now" : `waits for ${waits.join(", ")}`;
    lines.push(`${row.id}  ${row.name}  [${status}]  depends on: ${row.deps.join(", ") || "nothing"}`);
  }
  lines.push("", "Each task: npm run task -- <id>. Tasks with dependencies inside this step must come after them.");
  return lines.join("\n");
}

/** Sorts "4.10" after "4.9". */
export function byNumber(a: string, b: string): number {
  const [aMajor = 0, aMinor = 0] = a.split(".").map(Number);
  const [bMajor = 0, bMinor = 0] = b.split(".").map(Number);
  return aMajor - bMajor || aMinor - bMinor;
}

/** The lowest-numbered open task whose dependencies are all done. */
export function nextTask(rows: PlanRow[]): PlanRow | undefined {
  const done = new Set(rows.filter((row) => row.done !== "").map((row) => row.id));
  return [...rows].sort((a, b) => byNumber(a.id, b.id)).find((row) => row.done === "" && row.deps.every((dep) => done.has(dep)));
}

/** The paths on the "Read first" line, relative to docs/. */
export function readFirst(markdown: string): string[] {
  const line = markdown.split("\n").find((text) => text.startsWith("**Read first:**"));
  return line ? [...line.matchAll(/[\w-]+(?:\/[\w.-]+)*\.md/g)].map((match) => match[0]) : [];
}

/** The items of the "## Checks" section. */
export function checksOf(markdown: string): Check[] {
  const lines = markdown.split("\n");
  const start = lines.indexOf("## Checks");
  if (start < 0) return [];
  const checks: Check[] = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith("## ")) break;
    const match = /^- \[( |x|X)\] (.*)$/.exec(line);
    if (match) {
      const text = match[2] ?? "";
      checks.push({ ticked: (match[1] ?? "").toLowerCase() === "x", person: text.includes("**(person)**"), text: text.replace("**(person)**", "(person)") });
    }
  }
  return checks;
}

/** A short report for one task, in the order an agent reads it. */
export function report(row: PlanRow, task: string, rows: PlanRow[]): string {
  const done = new Set(rows.filter((other) => other.done !== "").map((other) => other.id));
  const deps = row.deps.map((dep) => `${dep} (${done.has(dep) ? "done" : "NOT DONE"})`);
  const checks = checksOf(task);
  const ticked = checks.filter((check) => check.ticked).length;
  return [
    `${row.id} ${row.name}`,
    `File: docs/${row.file}`,
    `Status: ${row.done ? `done (${row.done})` : "not done"}`,
    `Depends on: ${deps.join(", ") || "nothing"}`,
    "Read first:",
    ...readFirst(task).map((file) => `  docs/${file}`),
    `Checks: ${ticked} of ${checks.length} ticked`,
    ...checks.map((check) => `  [${check.ticked ? "x" : " "}] ${check.text}`),
  ].join("\n");
}

export async function main(args: string[]): Promise<void> {
  const markdown = await readFile(path.join(process.cwd(), "docs/plan.md"), "utf8");
  const rows = parsePlan(markdown);

  if (args[0] === "--list") {
    console.log([...rows].sort((a, b) => byNumber(a.id, b.id)).map((row) => `${row.id.padEnd(5)} ${row.done ? "done" : "open"}  ${row.name}`).join("\n"));
    return;
  }
  if (args[0] && /^\d+$/.test(args[0])) {
    if (!rows.some((row) => row.id.split(".")[0] === args[0])) throw new Error(`No step ${args[0]} in docs/plan.md. Try npm run task -- --list`);
    console.log(stepOverview(args[0], rows, stepNames(markdown)));
    return;
  }
  const row = args[0] ? rows.find((candidate) => candidate.id === args[0]) : nextTask(rows);
  if (!row) {
    throw new Error(args[0] ? `No task ${args[0]} in docs/plan.md. Try npm run task -- --list` : "No task can start now: every open task waits on one that is not done.");
  }
  const task = await readFile(path.join(process.cwd(), "docs", row.file), "utf8");
  console.log(report(row, task, rows));
}
