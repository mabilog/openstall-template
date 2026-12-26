# Helper commands

Four commands answer the questions agents ask most. Each prints a few lines, so an agent does not have to open a long file or read a long log. Run them from the project folder.

| Command | Answers | Replaces |
| --- | --- | --- |
| `npm run task` | What is the next task, and what do I do for it? | Reading `plan.md` and the task file to work out the order |
| `npm run check` | Does the code pass the quick gate? | Running three commands and reading their full logs |
| `npm run content:get` | What is in this part of the owner's content? | Opening a 300-line page file to change one heading |
| `npm run task -- --list` | Which tasks are done? | Scanning the plan table |

## npm run task

Shows one task: its status, what it depends on, the files to read first, and its checks.

```text
$ npm run task
4.1 Theme screen
File: docs/tasks/4-1-theme.md
Status: not done
Depends on: 2.3 (done), 2.4 (done)
Read first:
  docs/context/styling.md
  docs/context/content-format.md
  docs/questions.md
Checks: 0 of 5 ticked
  [ ] One colour change updates every module that uses the scheme, in the preview and the store
  ...
```

- `npm run task` with no name picks the next task that can start: the lowest number that is open and whose dependencies are all done. "Built" counts as done.
- `npm run task -- 4.1` shows a named task. If it says `NOT DONE` next to a dependency, that task has to wait.
- `npm run task -- 4` shows a whole step: each task on one line, in order, with what it waits for and whether it can start now. It leaves out the checks to save space, so run `npm run task -- <id>` for each task when you reach it.
- `npm run task -- --list` shows every task as done or open.
- A checkbox marked **(person)** is for a person to check by hand. Leave it unticked.

## npm run check

Runs lint, typecheck and the unit tests, in that order. It stops at the first failure and prints only the lines that matter.

```text
$ npm run check
PASS  lint  (3.5s)
PASS  typecheck  (3.9s)
PASS  test:unit  (7.5s)
All checks passed: lint, typecheck, test:unit.
```

When a step fails:

```text
FAIL  test:unit  (7.6s)
  FAIL  scripts/zz-deliberate.test.ts > deliberate failure
  AssertionError: expected 2 to be 3
  ...
Stopped at test:unit. Fix it, then run this again.
```

- `npm run check -- --full` adds `npm test` (the browser tests) and `npm run build`. Use it before you say a task is done. It takes several minutes.
- To see the full log of one step, run that step on its own, such as `npm run test:unit`.

## npm run content:get

Prints one part of a content file. The file name can be `pages/home` or `content/pages/home.json`.

```text
$ npm run content:get -- pages/home --outline
# content/pages/home.json
[modules]
Hero Hero-home
  Heading Heading-hero (blocks)
  Text Text-hero (blocks)
  Button Button-hero (blocks)
Multicolumn Multicolumn-flavours
  Heading Heading-c1 (column1)
  ...
```

Three ways to use it:

| You want | Run |
| --- | --- |
| The items on a page, with their IDs | `npm run content:get -- pages/home --outline` |
| The top-level keys, and how big each is | `npm run content:get -- pages/home --keys` |
| One part of the file | `npm run content:get -- pages/home 'modules.#Hero-home.props.blocks'` |

In a path, a number picks an entry from a list, and `#` followed by an ID picks the entry with that ID. Put the path in single quotes: zsh treats a bare `#` as the start of a comment, and the command would silently stop short.

When a path is wrong, the message says where it stopped and what is there:

```text
"#nope" is not in modules. It has IDs Hero-home, Multicolumn-flavours.
```

## Tips for agents

1. Start with `npm run task`. Open only the files it lists.
2. Use `--outline` before you open a page file.
3. Run `npm run check` after each change, not only at the end. Fix the first failure before you read the next.
4. Use the full output of one step only when the short failure lines are not enough.

## Changing the tools

They are in `scripts/`: `task.ts`, `check.ts` and `content-get.ts`. Their tests are in `scripts/agent-tools.test.ts`, and they run with the unit tests. Any change to a tool needs a test change in the same commit. If the plan or task format changes, the `task` tests will fail, which is what they are for.
