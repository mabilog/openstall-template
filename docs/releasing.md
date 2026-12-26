# Branches and releases

| | Local | QA | Live |
| --- | --- | --- | --- |
| Branch | any | `qa` | `main` |
| Save writes to | your disk | `qa` | `qa` |
| Publish | off | off | copies content from `qa` to `main` |

Owners work in the editor on the live site. Developers also use the one on QA, to test a new version of it.

Setting up GitHub, Vercel, Google and the storage for reviews, once: [going-live.md](going-live.md).

## Release code

`qa` may hold content nobody has published yet, so never merge `qa` into `main` yourself.

1. Merge the code into `qa`. If it changes a content format, commit the migrated files with it. Until the release is live, the live editor refuses to save.
2. Test on QA.
3. `npm run release:prepare` makes a release branch with the code from `qa` and the content from `main`, and pushes it. Open the pull request it names. You are now on the release branch: run `npm test` here, with no `npm run dev` running. GitHub tests this same mix, new code with the live content, and it can fail where `qa` passes.
4. Merge when the checks pass. If the release check ran a while ago, run it again just before you merge, because somebody may have published since. When it fails for that reason, start again at step 3.
5. `npm run release:finish` merges `main` back into `qa` and keeps the content of `qa`. Do this straight away: the next release needs it.

Both commands need a clean working folder, and change nothing when they stop.

## Test the release itself

Once, on a new store, break something on purpose: push a commit to `qa` that does not build. The editor must say that the QA build failed, and the old QA site must still answer. Then take the commit back.
