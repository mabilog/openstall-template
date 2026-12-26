import { spawnSync } from "node:child_process";

/**
 * Runs the gate and prints only what matters when a step fails.
 * Usage: npm run check           lint, typecheck, unit tests
 *        npm run check -- --full  also Playwright and the production build
 * Stops at the first failing step.
 */

export const QUICK = ["lint", "typecheck", "test:unit"];
export const FULL = [...QUICK, "test", "build"];

/**
 * This runner starts through scripts/run.mjs, which starts Vite. Vite sets NODE_ENV to "development" for
 * the whole process, and `next build` refuses that. Each step gets the environment a normal shell would give.
 */
export function stepEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const { NODE_ENV: _development, ...clean } = env;
  // Next types NODE_ENV as required. Each step sets its own, so leaving it out is correct here.
  return clean as NodeJS.ProcessEnv;
}

/** The lines of failed output that point at the problem, or the end of the output when none do. */
export function failureLines(output: string, limit = 60): string[] {
  const lines = output.split("\n").map((line) => line.trimEnd()).filter((line) => line.trim() !== "");
  const hits = lines.filter((line) => /\bFAIL\b|Error|expected|✗|×|\.[cm]?tsx?:\d+/.test(line));
  if (hits.length === 0) return lines.slice(-30);
  return [...hits.slice(0, limit), "...", ...lines.slice(-5)];
}

export async function main(args: string[]): Promise<void> {
  const steps = args.includes("--full") ? FULL : QUICK;
  for (const step of steps) {
    const started = Date.now();
    const run = spawnSync("npm", ["run", step], { encoding: "utf8", maxBuffer: 1 << 28, env: stepEnv(process.env) });
    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    if (run.status === 0) {
      console.log(`PASS  ${step}  (${seconds}s)`);
      continue;
    }
    console.log(`FAIL  ${step}  (${seconds}s)`);
    for (const line of failureLines(`${run.stdout ?? ""}${run.stderr ?? ""}`)) console.log(`  ${line}`);
    throw new Error(`Stopped at ${step}. Fix it, then run this again. The full output is: npm run ${step}`);
  }
  console.log(`All checks passed: ${steps.join(", ")}.`);
}
