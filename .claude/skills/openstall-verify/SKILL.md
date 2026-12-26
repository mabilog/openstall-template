---
name: openstall-verify
description: Run the Openstall gate before saying any change, task or fix is done, passing, ready to commit or ready for review. Runs lint, typecheck, unit tests, Playwright and the production build on a clean checkout, plus content check and the browser matrix when needed, and reports each result with its evidence.
---

# Openstall: the gate

A task is done only when its own checks pass **and** the gate passes. Run the commands, read the output, then claim anything. Never say "should pass".

## Start with the gate runner

- `npm run check`: lint, typecheck and unit tests, stopping at the first failure. Prints only the failing lines.
- `npm run check -- --full`: the same, then `npm test` and `npm run build`.

Run the individual commands below only when you need a full log of one step. The runner's output is much shorter.

## Commands

| Command | What it proves |
| --- | --- |
| `npm run lint` | ESLint, including the import rules that keep editor code out of the store |
| `npm run typecheck` | TypeScript, strict. Runs `next typegen` first |
| `npm run test:unit` | Vitest, including the import-rule tests and route tests |
| `npm test` | Playwright in Chromium, starting its own dev server on port 3111 with `.test-store/` |
| `npm run build` | Production build. Runs `content:check` before, and `scripts/check-build.ts` after, which fails if a store route loads editor code |
| `npm run content:check` | Every file in `content/` against the schemas |
| `npm run test:browsers` | Editor tests in Firefox and WebKit too. Run it for drag, drop and editor flow changes |

Run `npm run content:check` on its own when content or the format changed.

## Order

1. `npm run lint`
2. `npm run typecheck`
3. `npm run test:unit`
4. `npm test`
5. `npm run build`
6. `npm run test:browsers`, when the change touches the editor's drag and drop or its layout

Stop at the first failure, fix it, and start again from the beginning. A passing run after a fix does not replace the earlier failures; report them.

## Rules

- Never weaken, skip or delete a check, a test or a lint rule to get green. If a check cannot pass, stop and report the exact output.
- Do not add `// eslint-disable`, `any` or `@ts-ignore` to code you write. The lint rules forbid `any` in code.
- `npm test` uses the port 3111 dev server with `.test-store/`. If it fails to start because `npm run dev` is running in the same folder, say so. Do not stop the person's dev server unless they asked.
- Never run the tests against the real `content/`.
- A browser test that fails in the full run and passes alone is not "flaky" until you know why. Look at what the test before it left behind. Do not open pages before a run to warm the server up: it hid a real failure once.
- A clean checkout means `git status` shows nothing you have not committed. Check it before the final run.
- Items marked **(person)** are not run by you. List them as waiting for a person.

## Report

For each command: the command, passed or failed, and the last few lines of output that prove it. Example:

> `npm run build`: passed. Last lines: "No editor code in 4 store routes".

If a command was not run, say so and why.
