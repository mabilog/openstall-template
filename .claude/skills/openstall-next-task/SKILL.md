---
name: openstall-next-task
description: Start or continue a numbered Openstall task such as "do task 4.1" or "next task". Finds the task in docs/plan.md, checks dependencies, reads the task file and its Read-first list, lists the files to change, does only that task, and reports each check. Manual only, because it creates branches and commits.
disable-model-invocation: true
---

# Openstall: do one task

The rules are in `AGENTS.md` (loaded every session). This skill is the order of work. Follow the steps in order. Do not skip one.

## 1. Pick the task

- Run `npm run task` for the next task that can start, or `npm run task -- 4.1` for a named one. It prints the status, dependencies, the Read-first files and the checks in one short block. Do not open `docs/plan.md` to find this.
- If the named task has an unfinished dependency, the output says so ("NOT DONE"). Stop and say which one.
- Read `docs/status.md` "Next task" and the branch it names. If it disagrees with the tool's answer, say so before going on.

## 2. Branch

- If `docs/status.md` names a branch for the work, use it. Merge `origin/qa` into it first, as `status.md` says.
- Otherwise create a branch named after the task, such as `task-4-1-theme`.
- Never commit to `main`, `qa` or a live service unless the person asked for it.

## 3. Read

- Read `docs/tasks/<n>-<name>.md` fully, unless `npm run task` already showed everything you need.
- Read every file under its "Read first" heading. Do not read the other tasks.
- Read `docs/questions.md` answers that the task cites.

## 4. Plan in writing

- List each file you will add or change, and say why.
- If the task and the code disagree, stop and report the disagreement. Do not fix it by guessing.

## 5. Build

- Do only this task. Changes outside it need a reason you can state.
- Write tests with the code. For new non-trivial logic, add a unit test beside it or a Playwright test in `tests/`.
- Use the matching skill for the kind of change: `openstall-module`, `openstall-editor-api`, `openstall-content`, `openstall-editor-ui`, or `openstall-styling`.
- If another task relies on something you change, update the file in `docs/context/` in the same commit.

## 6. Check

- Run the checks listed in the task's "Checks" section, then the gate in `openstall-verify`.
- Items marked **(person)** stay open. Prepare them, say what the person must do, and leave them unticked.
- A check that cannot pass: stop and report the exact output. Never weaken, skip or delete a check or test.

## 7. Commit and close

- Commit in small steps.
- In the last commit, mark the task done in `docs/plan.md` with the date, in the form `23 Dec 2026`. If the task has **(person)** checks still open, use "Built, <date>" instead, as the plan does.
- When a step ends, update `docs/status.md`.

## 8. Report

Use the format from `AGENTS.md`:

> **Task:** <number and name>
> **Result:** done, or stopped at step <n>
> **Checks:** each one as passed, failed or waiting for a person, with how it was tested
> **Changed outside the task:** files and why, or "nothing"
> **Decisions I made:** anything the files did not settle
