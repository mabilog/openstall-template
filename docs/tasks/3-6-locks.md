# 3.6 Locks

**Goal:** a developer can stop owners from changing chosen modules or settings.

**Depends on:** 3.1, 2.5, 3.4
**Read first:** `context/content-format.md`, `context/puck.md` (permissions), `questions.md` (6)

## What can be locked

| Lock | The owner cannot |
| --- | --- |
| Position | Move, delete, duplicate or hide the module, change its own custom CSS (which could hide it), or change its order among other locked modules |
| All settings | Change anything in the module or its blocks |
| Some settings | Change the listed settings |

Locks sit on modules and apply to the blocks inside. The required modules listed in `context/content-format.md` can never be deleted, by anyone.

## Steps

1. A Locks area at the bottom of the settings panel, for developers only.
2. For owners: a lock mark in the list, fields shown but switched off, and "Locked by the developer".
3. Editor side: `resolvePermissions` for moving, deleting, duplicating and editing. For "some settings", make only those fields read-only.
4. Server side: a pure function `findLockViolations(before, after)` with unit tests, called on save when the person is an owner. `before` is the content at the branch's latest commit, never something the browser sent. Refuse with 403 and `locked` if a locked part differs. Owners cannot add, change or remove locks.

## Watch for

- An owner could delete the whole page to remove a locked module. Treat that as moving a locked module and refuse it.
- "Position" means the order among the other locked modules and staying on the page. The owner may still add modules around it.
- Restoring an old version, pasting and importing go through the same server check.
- Required modules are checked for everyone, not only owners.
- Store-wide custom CSS can still hide a locked module. That is accepted; say so in the developer guide.
- Undo by an owner must not remove a lock.

## Checks

- [ ] Each lock works in the editor, for keyboard as well as mouse
- [ ] A hand-written request from an owner that changes a locked setting is refused
- [ ] An owner cannot remove a lock with a hand-written request
- [ ] A developer can do all of it
- [ ] Locks survive copy and paste, and restoring a version. Task 7.1 tests export and import
