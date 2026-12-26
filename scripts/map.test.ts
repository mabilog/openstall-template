import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";

const map = readFileSync("docs/map.md", "utf8");
// New files count before they are committed, and deleted ones do not.
const list = (...options: string[]) => execFileSync("git", ["ls-files", "-z", ...options], { encoding: "utf8" }).split("\0").filter(Boolean);
const gone = new Set(list("--deleted"));
const files = [...new Set(list("--cached", "--others", "--exclude-standard"))].filter((file) => !gone.has(file));

/** Everything between backticks that names a file: "a/b.ts", and "c.ts" for one beside it. */
const named = [...map.matchAll(/`([^`\n]+)`/g)].map(([, text]) => text!).filter((text) => /^[^\s<>*]+\.(tsx?|mts|mjs|css|json|md|ya?ml)$/.test(text) && !text.startsWith("/"));

test("every file the map names exists", () => {
  expect(named.length).toBeGreaterThan(100);
  expect(named.filter((name) => !files.some((file) => file === name || file.endsWith(`/${name}`)))).toEqual([]);
});

test("the map names every file of the builder, the routes and the scripts", () => {
  // API routes are listed in architecture.md. A stylesheet stands beside its component.
  const code = files.filter((file) => /^(app\/\(|builder\/|scripts\/|[^/]+\.(ts|mts)$)/.test(file) && /\.(tsx?|mts|mjs)$/.test(file) && !/\.test\.tsx?$/.test(file));
  const names = new Set(named.map((name) => path.basename(name)));
  // Many routes are called page.tsx, so those need their whole path.
  expect(code.filter((file) => (file.startsWith("app/") ? !named.includes(file) : !names.has(path.basename(file))))).toEqual([]);
});

test("architecture.md lists every API route", () => {
  const routes = readFileSync("docs/context/architecture.md", "utf8");
  const addresses = files.filter((file) => /^app\/api\/.*route\.ts$/.test(file)).map((file) => file.replace(/^app|\/route\.ts$/g, ""));
  expect(addresses.filter((address) => !routes.includes(address))).toEqual([]);
});
