import project from "@/package.json";
import { allLinks, checkContent, linkExists, type LinkPlace } from "@/builder/content/check";
import { copyItem, slugFrom } from "@/builder/content/edit";
import { imagePath, pagePath, photosIn, RESERVED_SLUGS, serialize } from "@/builder/content/files";
import { parseContent, type Files } from "@/builder/content/parse";
import { REVIEWS } from "@/builder/content/reviews";
import type { Content, ImageRef, PageFile, Review } from "@/builder/content/schemas";
import { definitions } from "@/builder/store/definitions";
import { MAX_SIDE, photoName, prepareDrawing, preparePhoto } from "../photo";
import { photoUrl, request, RequestError, type ContentAnswer } from "./api";
import { itemTypesIn, MAX_BYTES, readBundle, writeBundle, type Bundle, type Manifest, type PhotoBytes } from "./bundle";
import type { DraftFiles, DraftPhoto } from "./draft-db";
import { editor, filesOf, getEditorState, type EditorState } from "./store";

/** What an import would do. Nothing has changed yet. */
export type Plan = {
  manifest: Manifest;
  /** For the draft; null deletes. */
  draft: DraftFiles;
  photos: DraftPhoto[];
  before: Files;
  after: Files;
  /** The new page's ID, when one page is imported. */
  pageId?: string;
  /** Modules and blocks this project has no code for. */
  missing: string[];
  brokenLinks: { path: string; place: LinkPlace }[];
  /** Drawings that became photos, by their old name. */
  converted: string[];
  lostReviews: number;
};

type Moved = Map<string, Pick<ImageRef, "src" | "width" | "height">>;

const readPhoto = async (path: string, { revision }: ContentAnswer) => new Uint8Array(await (await request(photoUrl(path, revision))).arrayBuffer());

/** The last saved store, or one saved page, as a file to download. */
export async function exportBundle(pageId: string | null, onPhoto: (number: number, total: number) => void): Promise<Blob> {
  const saved = getEditorState().saved!;
  const files = pageId ? { [pagePath(pageId)]: saved.files[pagePath(pageId)]! } : saved.files;
  const paths = photosIn(Object.values(files).join("\n")).filter((path) => saved.images.includes(path));
  const photos: PhotoBytes = {};
  for (const [index, path] of paths.entries()) {
    onPhoto(index + 1, paths.length);
    photos[path] = await readPhoto(path, saved);
  }
  return new Blob([writeBundle({ kind: pageId ? "page" : "store", builderVersion: project.version, files, photos })], { type: "application/zip" });
}

/** Gives photos their new address everywhere: in photo settings, in custom CSS and in modules nobody knows. */
export function movePhotos(files: Files, moved: Moved): Files {
  const inText = (text: string) => text.replace(/\/images\/[a-z0-9-]+\.(?:webp|jpg|png|svg)/g, (src) => moved.get(src)?.src ?? src);
  const inside = (value: unknown): unknown => {
    if (typeof value === "string") return inText(value);
    if (Array.isArray(value)) return value.map(inside);
    if (!value || typeof value !== "object") return value;
    const next = Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, inside(inner)]));
    const photo = "src" in value && "width" in value ? moved.get(String(value.src)) : undefined;
    return photo ? { ...next, width: photo.width, height: photo.height } : next;
  };
  return Object.fromEntries(Object.entries(files).map(([path, text]) => [path, path.endsWith(".json") ? serialize(inside(JSON.parse(text))) : inText(text)]));
}

const isSame = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((byte, index) => byte === b[index]);
/** What a file really is, whatever its name says. */
const isKind = (bytes: Uint8Array, type: string) => {
  const text = String.fromCharCode(...bytes.subarray(0, 12));
  return type === "webp" ? /^RIFF[^]{4}WEBP/.test(text) : type === "jpg" && text.startsWith("\u00ff\u00d8\u00ff");
};
const MAX_UPLOAD = 4 * 1024 * 1024;

/** The photos the project lacks, as the server will take them. A drawing or a PNG becomes a photo, because the server accepts no other kind. */
async function preparePhotos(files: Files, photos: PhotoBytes, { saved, photos: drafted }: EditorState): Promise<{ added: DraftPhoto[]; moved: Moved; converted: string[] }> {
  const added: DraftPhoto[] = [];
  const moved: Moved = new Map();
  const converted: string[] = [];
  const broken: string[] = [];
  for (const path of photosIn(Object.values(files).join("\n"))) {
    const bytes = photos[path];
    if (!bytes) continue; // The project has it, or the check of the content says that it is missing.
    const src = path.slice("public".length);
    const [, name = "", kind = ""] = /^\/images\/(.*)\.(\w+)$/.exec(src)!;
    const file = new File([bytes], `${name}.${kind}`, { type: { webp: "image/webp", jpg: "image/jpeg", png: "image/png", svg: "image/svg+xml" }[kind] });
    const base = name.replace(/-[0-9a-f]{10}$/, "");
    const isHashed = (await photoName(base, file)) === src;
    const isSaved = saved!.images.includes(path);
    if (isSaved && (isHashed || isSame(bytes, await readPhoto(path, saved!)))) continue;
    try {
      if (isKind(bytes, kind) && bytes.length <= MAX_UPLOAD) {
        const bitmap = await createImageBitmap(file);
        const { width, height } = bitmap;
        bitmap.close();
        if (Math.max(width, height) <= MAX_SIDE) {
          const isTaken = !isHashed && (isSaved || path in drafted);
          const own = isTaken ? await photoName(base, file) : src;
          if (isTaken) moved.set(src, { src: own, width, height });
          added.push({ path: imagePath(own), file });
          continue;
        }
      }
      const { photo, image } = await (kind === "svg" ? prepareDrawing : preparePhoto)(file);
      added.push(photo);
      moved.set(src, image);
      if (kind === "svg") converted.push(file.name);
    } catch {
      broken.push(path);
    }
  }
  if (broken.length > 0) throw new RequestError("bundle-photo", "", broken.map((path) => ({ path, message: "" })));
  return { added, moved, converted };
}

/** The page as a new one: IDs and an address that nothing here has. Only a developer may bring locks along. */
export function asNewPage(page: PageFile, { pages, site }: Content, role: "developer" | "owner"): PageFile {
  const taken = new Set([...Object.values(pages).map(({ slug }) => slug), ...site.redirects.map(({ from }) => from), ...RESERVED_SLUGS]);
  const wanted = page.slug || slugFrom(page.title.en || page.title.fr || "") || "page";
  let slug = wanted;
  for (let number = 2; taken.has(slug); number++) slug = `${wanted}-${number}`;
  const modules = page.modules.map((module) => {
    const { locks } = module.props;
    const copy = copyItem(module);
    return locks && role === "developer" ? { ...copy, props: { ...copy.props, locks } } : copy;
  });
  return { ...page, id: `page-${crypto.randomUUID().slice(0, 8)}`, slug, modules };
}

const reviewsOf = (files: Files) => (files[REVIEWS] ? (JSON.parse(files[REVIEWS]) as { reviews: Review[] }).reviews : []);

/** What the draft becomes with the content of a bundle in it. Its photos have their final addresses. */
export function planContent({ manifest, files }: Pick<Bundle, "manifest" | "files">, state: Pick<EditorState, "saved" | "draft">, images: string[]): Omit<Plan, "photos" | "converted"> {
  const saved = state.saved!;
  const { role } = saved.user;
  const current = filesOf(state);
  let draft: DraftFiles;
  let pageId: string | undefined;
  if (manifest.kind === "page") {
    const { content, problems } = parseContent(current);
    if (!content) throw new RequestError("invalid-content", "", problems);
    const page = asNewPage(JSON.parse(Object.values(files)[0]!) as PageFile, content, role);
    pageId = page.id;
    draft = { [pagePath(page.id)]: serialize(page) };
  } else {
    // The server cannot tell an import from other edits. It still refuses an owner who changes a locked part.
    if (role !== "developer") throw new RequestError("bundle-developer", "");
    draft = { ...Object.fromEntries(Object.keys(current).map((path) => [path, null])), ...files };
    // Nobody may change a review, so one that is here already stays as it is here.
    const known = new Map(reviewsOf(saved.files).map((review) => [review.id, review]));
    if (files[REVIEWS]) draft[REVIEWS] = serialize({ schemaVersion: 1, reviews: reviewsOf(files).map((review) => known.get(review.id) ?? review) });
  }
  const after = filesOf({ saved: { ...saved, files: current }, draft });
  const { content, problems } = parseContent(after);
  const errors = content ? checkContent(content, images).filter(({ level }) => level === "error") : problems;
  if (!content || errors.length > 0) throw new RequestError("invalid-content", "", errors);

  const isNew = (path: string) => !pageId || path === pagePath(pageId);
  const kept = new Set(content.reviews.map(({ id }) => id));
  return {
    manifest,
    draft,
    pageId,
    before: pageId ? current : saved.files,
    after,
    missing: itemTypesIn(files).filter((type) => !definitions[type]),
    brokenLinks: allLinks(content).filter(({ path, link }) => isNew(path) && !linkExists(content, link)),
    lostReviews: reviewsOf(saved.files).filter(({ id }) => !kept.has(id)).length,
  };
}

/** Opens and checks a file in the browser. Nothing is sent and nothing changes. */
export async function planImport(file: File): Promise<Plan> {
  if (file.size > MAX_BYTES) throw new RequestError("bundle-too-large", "");
  const bundle = readBundle(new Uint8Array(await file.arrayBuffer()));
  const state = getEditorState();
  const { added, moved, converted } = await preparePhotos(bundle.files, bundle.photos, state);
  const images = [...state.saved!.images, ...Object.keys(state.photos), ...added.map(({ path }) => path)];
  return { ...planContent({ manifest: bundle.manifest, files: movePhotos(bundle.files, moved) }, state, images), photos: added, converted };
}

/** Puts it in the draft, where the preview shows it and Save sends it like any other edit. */
export function applyPlan({ photos, draft }: Plan): void {
  editor.addPhotos(photos);
  editor.setFiles(draft, { reload: true });
}
