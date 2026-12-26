# 1.1 Project setup and store basics

**Goal:** an empty Next.js project that builds, with the shared attributes and base styles every item uses.

**Depends on:** nothing
**Read first:** `context/architecture.md`, `context/styling.md`

## Steps

1. The draft that started this is now at the root of the repository. Keep the pinned versions. Have every script in the `AGENTS.md` table except `content:check`, strict TypeScript, `noUncheckedIndexedAccess`, and the `@/*` path.
2. `builder/store/item.ts`: the device list, `Visibility`, `TextSize`, `resolveTextSize()`, `isHiddenEverywhere()` and `itemRootProps()`, as described in `styling.md`.
3. `builder/store/store.css`: the layer order, theme variables with starting values, three colour schemes, text size rules and hide rules.
4. A plain page at `/` that loads the base styles.
5. ESLint with the import rules from `architecture.md`. Put files that break each rule on purpose in a fixtures folder that `npm run lint` ignores, and add a unit test that runs ESLint on them and expects each rule to fire.
6. A GitHub Action that runs `lint`, `typecheck`, `test:unit`, `npm test` and `build` on every pull request.
7. In `next.config.ts`, keep `agentRules: false` and `experimental.agentUpgrade: false`. Otherwise `next dev` writes its own text into our `AGENTS.md`.
8. MIT `LICENSE`, a short `README.md`, `.env.example`, `.gitignore`.

## Watch for

- The draft uses `data-type`. Rename it to `data-module` and `data-block`.
- The installed Next.js has its own guides in `node_modules/next/dist/docs/`. Use those, not memory.
- `resolveTextSize` is easy to get wrong around 20 px. Unit test it.

## Checks

- [ ] `npm ci`, `typecheck` and `build` pass from a clean clone
- [ ] Unit tests: 56 px gives 48 and 39 on auto; 16 px stays 16 everywhere; 24 px gives 20 and 20; a typed mobile size is kept as typed
- [ ] The unit test shows that an import from `modules/` to Puck, and from a store page to `builder/editor/`, both break the lint rules
- [ ] Running `npm run dev` leaves `git status` clean
- [ ] `npm ls` shows no unmet or duplicate React
- [ ] The versions of the lint packages and `server-only` are written in `context/architecture.md`

## Not in this task

The editor, content files, fonts.
