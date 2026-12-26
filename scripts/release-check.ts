import { check } from "./release";

export async function main(): Promise<void> {
  const problems = check({ root: process.cwd() });
  if (problems.length > 0) {
    throw new Error(`These files are not the content main has now. If somebody published meanwhile, run release:prepare again.\n${problems.join("\n")}`);
  }
  console.log("The release leaves the published content alone.");
}
