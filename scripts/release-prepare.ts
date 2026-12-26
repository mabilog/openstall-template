import { execFileSync } from "node:child_process";
import { prepare } from "./release";

export async function main(): Promise<void> {
  const branch = await prepare({ root: process.cwd() });
  try {
    console.log(execFileSync("gh", ["pr", "create", "--base", "main", "--head", branch, "--title", `Release ${branch.slice(8)}`, "--body", "Code from qa, with the content main already has."], { encoding: "utf8" }));
  } catch {
    console.log(`Pushed ${branch}. Open a pull request from it into main on GitHub.`);
  }
}
