import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { User } from "@/builder/auth/users";
import { parseContent, type Files } from "@/builder/content/parse";
import { ApiError } from "@/builder/storage/errors";
import { githubStorage } from "@/builder/storage/github";
import { save } from "@/builder/storage/save";
import type { Storage } from "@/builder/storage/types";
import { contentOf, edit, everywhere, HOME, starter, type Json } from "@/tests/helpers/content";
import { FakeGitHub } from "@/tests/helpers/fake-github";
import { review, reviewsFile } from "@/tests/helpers/reviews";
import type { Manifest } from "./bundle";
import { readBundle, writeBundle } from "./bundle";
import { restoreFiles } from "./content";
import { editor, getEditorState } from "./store";
import { applyPlan, asNewPage, movePhotos, planContent } from "./transfer";

const manifest = (kind: Manifest["kind"]): Manifest => ({ format: "openstall", formatVersion: 1, builderVersion: "0.1.0", createdAt: "2026-12-25T10:00:00.000Z", kind, itemTypes: [] });
const LAYOUT = "content/layout.json";
const REVIEWS = "content/reviews.json";
const stateOf = (files: Files, images: string[], role: "developer" | "owner" = "developer") => ({ saved: { revision: "a", files, images, user: { name: "Dev", role }, site: "qa" as const }, draft: {} });
const filesOf = (plan: { after: Files }) => plan.after;

test("a store from an older format gets the newest one", async () => {
  const { files, images } = await starter();
  const old = { ...files };
  old[LAYOUT] = JSON.stringify({ schemaVersion: 1, before: [{ type: "Header", props: { id: "H", visibility: everywhere, blocks: [] } }], after: [{ type: "Footer", props: { id: "F", visibility: everywhere, blocks: [] } }] });
  old["content/templates/cart.json"] = JSON.stringify({ schemaVersion: 1, id: "cart", modules: [] });
  const bundle = readBundle(writeBundle({ kind: "store", builderVersion: "0.0.1", files: old, photos: {} }));
  const content = contentOf(filesOf(planContent(bundle, stateOf(files, images), images)));
  expect(content.layout.schemaVersion).toBe(2);
  expect(content.layout.before[0]!.props.logo).toHaveLength(1);
  expect(content.templates.cart!.modules.map(({ type }) => type)).toEqual(["Cart"]);
});

test("a store replaces everything, keeps its locks and never changes a review that is here", async () => {
  const { files, images } = await starter();
  const locks = { position: true, settings: ["image"] };
  const theirs = { ...edit(files, HOME, (json: Json) => (json.modules[0].props.locks = locks)), [REVIEWS]: reviewsFile([review("r1", "ginger-snap", 1, { text: "Not what was written." }), review("r2", "ginger-snap", 5)]) };
  const page = { ...JSON.parse(files["content/pages/terms.json"]!), id: "extra", slug: "extra" };
  const ours = { ...files, "content/pages/extra.json": JSON.stringify(page), [REVIEWS]: reviewsFile([review("r1", "ginger-snap", 4), review("r3", "ginger-snap", 3)]) };
  const plan = planContent({ manifest: manifest("store"), files: theirs }, stateOf(ours, images), images);
  expect(plan.draft["content/pages/extra.json"]).toBeNull();
  const content = contentOf(filesOf(plan));
  expect(content.pages.home!.modules[0]!.props.locks).toEqual(locks);
  expect(content.reviews.map(({ id, rating }) => [id, rating])).toEqual([["r1", 4], ["r2", 5]]);
  expect(plan.lostReviews).toBe(1);
  expect(() => planContent({ manifest: manifest("store"), files: theirs }, stateOf(ours, images, "owner"), images)).toThrow(expect.objectContaining({ code: "bundle-developer" }));
  expect(() => planContent({ manifest: manifest("store"), files: theirs }, stateOf(ours, images), [])).toThrow(expect.objectContaining({ code: "invalid-content" }));
});

test("a page gets new IDs and a free address, and says what is missing here", async () => {
  const { files, images } = await starter();
  const unknown = { type: "Countdown", props: { id: "C", visibility: everywhere, until: "2027-01-01", inside: [{ type: "Heading", props: { id: "Inside", visibility: everywhere, text: { en: "Soon" }, level: "h2" } }] } };
  const theirs = edit(files, HOME, (json: Json) => {
    json.title = { en: "Terms" };
    json.modules[0].props.locks = { position: true };
    json.modules[0].props.blocks.find(({ type }: Json) => type === "Button").props.link = { kind: "page", pageId: "page-elsewhere" };
    json.modules.push(unknown);
  });
  const plan = planContent({ manifest: manifest("page"), files: { [HOME]: theirs[HOME]! } }, stateOf(files, images), images);
  expect(Object.keys(plan.draft)).toEqual([`content/pages/${plan.pageId}.json`]);
  const page = contentOf(filesOf(plan)).pages[plan.pageId!]!;
  expect(page.slug).toBe("terms-2");
  expect(page.modules[0]!.props.locks).toEqual({ position: true });
  expect(plan.missing).toEqual(["Countdown"]);
  expect(page.modules.at(-1)!.props).toMatchObject({ until: "2027-01-01", inside: [{ type: "Heading", props: { text: { en: "Soon" } } }] });
  expect(JSON.stringify(page)).not.toContain('"Inside"');
  expect(plan.brokenLinks.map(({ place }) => place)).toMatchObject([{ kind: "item", type: "Button" }]);
  // An owner cannot set locks, so the server would refuse them.
  expect(asNewPage(page, contentOf(files), "owner").modules[0]!.props.locks).toBeUndefined();
});

test("a photo with a new address is found in settings, variants and CSS", () => {
  const image = { src: "/images/a.svg", alt: {}, decorative: false, width: 4, height: 2 };
  const moved = new Map([["/images/a.svg", { src: "/images/a-0123456789.webp", width: 2400, height: 1200 }]]);
  const after = movePhotos({ "content/x.json": JSON.stringify({ image, variant: { photo: "/images/a.svg" }, css: "& { background: url(/images/a.svg) }", other: "/images/ba.svg" }), "content/custom.css": 'p { background: url("/images/a.svg") }' }, moved);
  expect(JSON.parse(after["content/x.json"]!)).toEqual({ image: { ...image, ...moved.get(image.src) }, variant: { photo: "/images/a-0123456789.webp" }, css: "& { background: url(/images/a-0123456789.webp) }", other: "/images/ba.svg" });
  expect(after["content/custom.css"]).toContain("/images/a-0123456789.webp");
});

/** The editor's own state, talking to the real saving code and a GitHub in memory. */
const developer: User = { email: "dev@x.test", name: "Dev", role: "developer" };
let github: FakeGitHub;
let storage: Storage;
let photosSent = 0;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  photosSent = 0;
  github = new FakeGitHub();
  const { files, images } = await starter();
  github.push("qa", { ...files, ...Object.fromEntries(images.map((path) => [path, "<svg/>"])) });
  storage = githubStorage(github.repo, "qa");
  vi.stubGlobal("fetch", async (address: string, init?: RequestInit) => {
    const url = new URL(address, "http://store.test");
    const revision = url.searchParams.get("revision") ?? undefined;
    try {
      if (url.pathname.endsWith("/content")) return Response.json({ ...(await storage.readAll(revision)), user: developer, site: "qa" });
      if (url.pathname.endsWith("/save")) return Response.json(await save(storage, developer, JSON.parse(String(init!.body))));
      if (init?.method === "POST") {
        const answer = await storage.putImage(new Uint8Array(await (init.body as Blob).arrayBuffer()));
        photosSent += 1;
        if (photosSent === 120) github.failure = { status: 503, message: "Down" };
        return Response.json(answer);
      }
      return new Response(new Uint8Array((await storage.readImage(`public/images/${url.pathname.split("/").pop()}`, revision))!));
    } catch (error) {
      if (error instanceof ApiError) return error.toResponse();
      throw error;
    }
  });
  await editor.load();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const finish = async (saving: Promise<boolean>) => {
  let result: boolean | undefined;
  void saving.then((value) => (result = value));
  while (result === undefined) await vi.advanceTimersByTimeAsync(1000);
  return result;
};

test("a store of 200 photos is saved within GitHub's limit, continues after a failure, and can be undone", async () => {
  expect(getEditorState().phase).toBe("ready");
  github.photosPerMinute = 80;
  const before = github.files("qa");
  const start = github.branches.qa!;
  const names = Array.from({ length: 200 }, (_, index) => `/images/photo-${index}-0123456789.webp`);
  const { files, images } = await starter();
  const theirs = edit(files, HOME, (json: Json) => {
    json.title = { en: "Imported" };
    json.modules.push({ type: "Gallery", props: { id: "G", visibility: everywhere, images: names.map((src, index) => ({ type: "Image", props: { id: `P${index}`, visibility: everywhere, image: { src, alt: {}, decorative: true, width: 1, height: 1 } } })) } });
  });
  const photos = names.map((src) => ({ path: `public${src}`, file: new Blob([src]) }));
  const plan = planContent({ manifest: manifest("store"), files: theirs }, getEditorState(), [...images, ...photos.map(({ path }) => path)]);
  applyPlan({ ...plan, photos, converted: [] });

  expect(await finish(editor.save())).toBe(false);
  expect(getEditorState().save).toMatchObject({ state: "failed", error: { code: "github-unavailable" } });
  expect(github.branches.qa).toBe(start); // nothing is half saved
  github.failure = null;
  expect(await finish(editor.save())).toBe(true);
  expect(photosSent).toBe(200); // none was sent twice
  expect(github.commits.get(github.branches.qa!)!.parents).toEqual([start]);
  const imported = github.files("qa");
  expect(names.every((src) => imported[`public${src}`] === src)).toBe(true);
  expect(parseContent(Object.fromEntries(Object.entries(imported).filter(([path]) => path.startsWith("content/")))).content!.pages.home!.title.en).toBe("Imported");

  expect(await restoreFiles(start)).toEqual([]);
  expect(await finish(editor.save())).toBe(true);
  const after = github.files("qa");
  expect(Object.fromEntries(Object.entries(after).filter(([path]) => path in before))).toEqual(before);
  expect(Object.keys(after).filter((path) => path.startsWith("content/"))).toEqual(Object.keys(before).filter((path) => path.startsWith("content/")));
}, 60_000);
