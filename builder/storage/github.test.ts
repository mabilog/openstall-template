import { beforeEach, expect, test } from "vitest";
import type { User } from "@/builder/auth/users";
import { edit, HOME, starter, type Json } from "@/tests/helpers/content";
import { FakeGitHub } from "@/tests/helpers/fake-github";
import { PHOTO, review, reviewsFile } from "@/tests/helpers/reviews";
import { githubPublisher, githubStorage } from "./github";
import { goBack, publishSaved } from "./publish";
import { save } from "./save";
import type { Publisher, Storage } from "./types";

const ana: User = { email: "ana@x.test", name: "Ana\nEdited-by: Somebody else", role: "owner" };
const TERMS = "content/pages/terms.json";
let github: FakeGitHub;
let storage: Storage;
let publisher: Publisher;

beforeEach(async () => {
  github = new FakeGitHub();
  const { files, images } = await starter();
  const start = { ...files, ...Object.fromEntries(images.map((path) => [path, "<svg/>"])), "package.json": "{}", "app/page.tsx": "old code" };
  github.push("main", start, "Start");
  github.branches.qa = github.branches.main!;
  storage = githubStorage(github.repo, "qa");
  publisher = githubPublisher(github.repo, "qa", "main");
});

const change = (path: string, edits: (json: Json) => void) => ({ path, content: edit(github.files("qa"), path, edits)[path]! });
const rename = (title: string) => (json: Json) => (json.title = { en: title });
const saveAs = (changes: Parameters<typeof save>[2]["changes"], base = github.branches.qa!) => save(storage, ana, { base, changes });
const publish = async () => {
  const { saved, live } = await publisher.compare();
  return publishSaved(publisher, ana, { saved, live });
};

test("three files and two photos are one commit on qa, and nothing else changes", async () => {
  const [before, main, count] = [github.files("qa"), github.branches.main, github.commits.size];
  const photos = await Promise.all(["a", "b"].map(async (name) => ({ path: `public/images/${name}-0a1b2c3d4e.webp`, blob: (await storage.putImage(Buffer.from(name))).blob })));
  const changes = [change(HOME, rename("Start")), change(TERMS, rename("Rules")), change("content/site.json", (json) => (json.name = "Shop")), ...photos];
  const { revision } = await saveAs(changes);
  expect(github.commits.size).toBe(count + 1);
  expect(github.branches).toEqual({ main, qa: revision });
  const after = github.files("qa");
  const changed = Object.keys(after).filter((path) => after[path] !== before[path]);
  expect(changed.sort()).toEqual(changes.map(({ path }) => path).sort());
  expect(Object.keys(before).every((path) => path in after)).toBe(true);
  // One title line, one name, and no address
  expect(github.commits.get(revision)!.message).toBe("Content: Start, Rules, Menus and store settings, Photo: a-0a1b2c3d4e.webp, Photo: b-0a1b2c3d4e.webp\n\nEdited-by: Ana Edited-by: Somebody else");
  expect((await storage.history(HOME, 5))[0]).toMatchObject({ revision, author: "Ana Edited-by: Somebody else" });
});

test("a photo on qa and not on main can be read", async () => {
  const path = "public/images/new-0a1b2c3d4e.webp";
  await saveAs([{ path, blob: (await storage.putImage(Buffer.from("new"))).blob }]);
  expect(github.files("main")).not.toHaveProperty([path]);
  expect((await storage.readImage(path))?.toString()).toBe("new");
});

test("old content is a conflict that names the files; a code-only push is not", async () => {
  const base = github.branches.qa!;
  github.push("qa", { "app/page.tsx": "new code" });
  await saveAs([change(HOME, rename("One"))], base);
  expect(github.files("qa")["app/page.tsx"]).toBe("new code");
  await expect(saveAs([change(TERMS, rename("Two"))], base)).rejects.toMatchObject({ code: "content-changed", problems: [{ path: HOME, message: expect.stringMatching(/^Ana.*\|2026-/) }] });
});

test("a branch that moves while saving is read again once", async () => {
  github.beforeMove = () => void github.push("qa", { "app/page.tsx": "pushed meanwhile" });
  await saveAs([change(HOME, rename("One"))]);
  expect(github.files("qa")["app/page.tsx"]).toBe("pushed meanwhile");
  expect(JSON.parse(github.files("qa")[HOME]!).title).toEqual({ en: "One" });
  github.beforeMove = () => void github.push("qa", { [TERMS]: edit(github.files("qa"), TERMS, rename("Theirs"))[TERMS]! });
  await expect(saveAs([change(HOME, rename("Two"))])).rejects.toMatchObject({ code: "content-changed", problems: [{ path: TERMS }] });
});

test("deleting something that is gone is no error, and a lost photo is asked for again", async () => {
  await expect(saveAs([{ path: "content/pages/gone.json", deleted: true }])).resolves.toEqual({ revision: github.branches.qa });
  await expect(saveAs([{ path: "public/images/lost-0a1b2c3d4e.webp", blob: "a".repeat(40) }])).rejects.toMatchObject({ code: "photo-missing" });
});

test.each([
  [{ status: 401, message: "Bad credentials" }, "github-token"],
  [{ status: 403, message: "API rate limit exceeded" }, "too-many"],
  [{ status: 503, message: "Unavailable" }, "github-unavailable"],
])("GitHub's failure %o has its own code", async (failure, code) => {
  github.failure = failure;
  await expect(storage.readAll()).rejects.toMatchObject({ code });
});

test("a publish makes the content equal and moves no code", async () => {
  const about = { ...JSON.parse(github.files("qa")[TERMS]!), id: "about", slug: "about", modules: [] };
  await saveAs([{ path: "content/pages/about.json", content: JSON.stringify(about) }]);
  await publish();
  await saveAs([change(HOME, rename("Start")), { path: "content/pages/about.json", deleted: true }]);
  github.push("qa", { "app/page.tsx": "unreleased code", "new.ts": "x" });
  const { revision } = await publish();
  const [qa, main] = [github.files("qa"), github.files("main")];
  const content = (files: Record<string, string>) => Object.fromEntries(Object.entries(files).filter(([path]) => /^(content|public\/images)\//.test(path)));
  expect(content(main)).toEqual(content(qa));
  expect(main["app/page.tsx"]).toBe("old code");
  expect(main).not.toHaveProperty(["new.ts"]);
  expect(github.commits.get(revision)!.message).toMatch(/^Publish: .*Start\n\nEdited-by: Ana Edited-by: Somebody else\nPublished-from: [0-9a-f]{40}$/);
  // Nothing left: no commit
  expect(await publish()).toEqual({ revision });
});

test("a publish stops when either side moved after the list was opened", async () => {
  await saveAs([change(HOME, rename("One"))]);
  const seen = await publisher.compare();
  await saveAs([change(TERMS, rename("Two"))]);
  await expect(publishSaved(publisher, ana, seen)).rejects.toMatchObject({ code: "content-changed" });
  const both = await publisher.compare();
  await publishSaved(publisher, ana, both);
  await expect(publishSaved(publisher, ana, both)).rejects.toMatchObject({ code: "live-changed" });
  // Two people at the same moment: the branch moves during the second publish
  await saveAs([change(HOME, rename("Three"))]);
  github.beforeMove = () => void github.push("main", { "app/page.tsx": "released" });
  await expect(publish()).rejects.toMatchObject({ code: "live-changed" });
});

test("a module only qa has, or a failed QA build, stops a publish", async () => {
  await saveAs([change(HOME, (json) => json.modules.push({ type: "Countdown", props: { id: "c", visibility: { desktop: true, tablet: true, mobile: true } } }))]);
  await expect(publish()).rejects.toMatchObject({ code: "not-live-yet", problems: [{ path: HOME, message: "Countdown on Home" }] });
  const { revision } = await saveAs([change(HOME, (json) => json.modules.pop())]);
  await saveAs([change(HOME, rename("One"))]);
  github.builds.set(github.branches.qa!, "failure");
  await expect(publish()).rejects.toMatchObject({ code: "build-failed" });
  expect(revision).toBeTruthy();
});

test("going back restores the live content and leaves qa alone", async () => {
  await saveAs([change(HOME, rename("One"))]);
  await publish();
  await saveAs([change(HOME, rename("Two")), { path: "public/images/new-0a1b2c3d4e.webp", blob: github.blob("new") }]);
  await publish();
  const qa = github.branches.qa;
  const [, earlier] = await publisher.history(10);
  await goBack(publisher, ana, { to: earlier!.revision, live: github.branches.main! });
  expect(JSON.parse(github.files("main")[HOME]!).title).toEqual({ en: "One" });
  expect(github.files("main")).not.toHaveProperty(["public/images/new-0a1b2c3d4e.webp"]);
  expect(github.branches.qa).toBe(qa);
  expect((await publisher.compare()).changed).toEqual([HOME, "public/images/new-0a1b2c3d4e.webp"]);
  // A commit that was only ever on qa cannot be made live this way
  await expect(goBack(publisher, ana, { to: qa!, live: github.branches.main! })).rejects.toMatchObject({ code: "invalid-request" });
});

test("restoring the first of three versions makes a fourth entry", async () => {
  for (const title of ["One", "Two", "Three"]) await saveAs([change(HOME, rename(title))]);
  const history = await storage.history(HOME, 3);
  const first = (await storage.readAll(history[2]!.revision)).files[HOME]!;
  await saveAs([{ path: HOME, content: first }]);
  expect(github.files("qa")[HOME]).toBe(first);
  expect((await storage.history(HOME, 4)).map(({ message }) => message)).toEqual(["Content: One", "Content: Three", "Content: Two", "Content: One"]);
});

test("build results come from Vercel's report", async () => {
  const commit = github.branches.qa!;
  expect(await publisher.build(commit)).toBe("unknown");
  for (const [state, expected] of [["none", "building"], ["in_progress", "building"], ["success", "done"], ["failure", "failed"]]) {
    github.builds.set(commit, state!);
    expect(await publisher.build(commit)).toBe(expected);
  }
});

test("going back leaves the reviews and their photos as they are now", async () => {
  const photo = (name: string) => ({ ...PHOTO, src: `/images/${name}-0a1b2c3d4e.webp` });
  const image = (name: string) => ({ path: `public/images/${name}-0a1b2c3d4e.webp`, blob: github.blob(name) });
  const reviews = (...all: Parameters<typeof reviewsFile>[0]) => ({ path: "content/reviews.json", content: reviewsFile(all) });
  const removed = review("removed", "ginger-snap", 1, { photos: [photo("removed")] });
  const later = review("later", "ginger-snap", 5, { photos: [photo("later")] });
  await saveAs([change(HOME, rename("One")), reviews(removed), image("removed")]);
  await publish();
  await saveAs([change(HOME, rename("Two")), reviews(later), image("later"), { path: image("removed").path, deleted: true }]);
  await publish();
  const now = github.files("main")["content/reviews.json"];
  const [, earlier] = await publisher.history(10);
  await goBack(publisher, ana, { to: earlier!.revision, live: github.branches.main! });
  const live = github.files("main");
  expect(JSON.parse(live[HOME]!).title).toEqual({ en: "One" });
  expect(live["content/reviews.json"]).toBe(now);
  expect(live).toHaveProperty([image("later").path]);
  expect(live).not.toHaveProperty([image("removed").path]);
});

test("a save that changes the stars of a review is refused", async () => {
  const file = (rating: 1 | 5) => ({ path: "content/reviews.json", content: reviewsFile([review("a", "ginger-snap", rating)]) });
  await saveAs([file(1)]);
  await expect(saveAs([file(5)])).rejects.toMatchObject({ code: "invalid-content", problems: [{ path: "content/reviews.json" }] });
  await expect(save(storage, { ...ana, role: "developer" }, { base: github.branches.qa!, changes: [file(5)] })).rejects.toMatchObject({ code: "invalid-content" });
});
