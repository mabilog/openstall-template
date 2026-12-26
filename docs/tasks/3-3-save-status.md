# 3.3 Status, failed builds and conflicts

**Goal:** the person always knows where their change is: only in their browser, on QA, or live.

**Depends on:** 3.2
**Read first:** `context/architecture.md`, `questions.md` (1, 10, 11)

## Statuses

The top bar answers two questions side by side.

**Is my work saved?**

| Status | When | Shows |
| --- | --- | --- |
| No changes | The draft is the same as `qa` | Save is off |
| Unsaved changes | The draft differs from `qa` | Save is on |
| Saving | Photos and files are being sent | "Sending photo 2 of 5" |
| Saved | The commit is on `qa` | Time. For developers, whether the QA site has finished building |
| Could not save | Any error | The reason. The draft is kept |

**Is it live?** Task 3.7 adds the buttons; build the states here.

| Status | When | Shows |
| --- | --- | --- |
| Live site is up to date | `qa` and `main` have the same content | Link to the live site |
| Saved changes not published | They differ | Number of changed pages and products |
| Publishing | The commit is on `main` and the live site does not run it yet | Time since the publish |
| Live | The live site runs this commit or a newer one | Link to the page |
| Publish failed | GitHub reports a failed deployment | The old version is still up; what to do |
| Taking longer than usual | 10 minutes with no answer | Link for the developer |

## Steps

1. `GET /api/version`: the commit the running site was built from, from `VERCEL_GIT_COMMIT_SHA`.
2. `GET /api/editor/status?revision=...`: the deployment result that Vercel reports to GitHub for that commit, on either branch. For the live site, combine it with `/api/version`.
3. Ask every 5 seconds for the first minute, then every 15. Stop when the tab is hidden, and when finished.
4. Conflict screen for a 409: which files changed, by whom and when. Two choices: "Load the latest and drop my changes", or "Keep my draft and look at the latest in a new tab".
5. When the editor opens with a draft based on older content, say so before the person continues.

## Watch for

- Editing and saving continue during any build. The status follows the newest commit on each branch.
- "Live" also holds if a newer commit is live. Compare history, not only equality.
- The token in 3.2 has only the Contents permission, which does not cover deployment results. Vercel reports them as GitHub deployments and commit statuses, so ask the person to add read access to "Deployments" and "Commit statuses". Without it, use the 10-minute rule.
- The editor on the live site cannot read `/api/version` on QA, because Vercel's protection answers instead. For QA, use only the deployment result.
- Do not cache `/api/version`.

## Checks

- [ ] Every status has a test with a fake GitHub and a fake clock
- [x] **(person, once task 3.5 has made the QA site)** A save shows Saved, then the QA site shows the change and the live site does not
- [ ] **(person, once task 3.5 has made the QA site)** On QA, a commit that breaks the build is reported as failed while the old QA site still answers
- [ ] Closing and opening the editor during a build shows the right status
- [ ] Neither choice on the conflict screen can lose work without a confirmation
