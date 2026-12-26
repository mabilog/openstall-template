import { useSyncExternalStore } from "react";
import { normalizeFile, parseContent, type Files } from "@/builder/content/parse";
import type { FileChange } from "@/builder/content/prepare-save";
import { lostReviewPhotos, REVIEWS } from "@/builder/content/reviews";
import { ask, photoUrl, RequestError, send, type ContentAnswer, type SaveRequest } from "./api";
import { deletePhotos, readDraft, writeDraft, writePhoto, type DraftFiles, type DraftPhoto } from "./draft-db";
import { withRedirects } from "./redirects";

export type SaveState =
  | { state: "idle" }
  | { state: "saving"; photo?: number; photos?: number; isPaused?: boolean }
  | { state: "saved"; at: Date }
  | { state: "failed"; error: RequestError };

export type EditorState = {
  phase: "loading" | "ready" | "failed";
  error?: RequestError;
  /** What the server holds, as last read. */
  saved: ContentAnswer | null;
  /** The revision the draft started from. */
  base: string;
  draft: DraftFiles;
  photos: Record<string, DraftPhoto & { url: string }>;
  save: SaveState;
  /** False when the browser refused to keep the draft, such as when its storage is full. */
  kept: boolean;
  /** Another tab holds the editor. */
  elsewhere: boolean;
  /**
   * Text with an error in it, by the field it was typed in. It is kept out of the draft, so the page goes on
   * showing the last version that worked, and nothing is saved until it is corrected or removed.
   */
  unfinished: Record<string, { text: string; where: string; itemId?: string }>;
  /** Counts replacements of the draft from outside the page on screen, so the page is loaded again. */
  reloads: number;
};

const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("openstall:draft");
const LOCK = "openstall:editor";

let state: EditorState = {
  phase: "loading", saved: null, base: "", draft: {}, photos: {}, save: { state: "idle" }, kept: true, elsewhere: false, unfinished: {}, reloads: 0,
};
const listeners = new Set<() => void>();

function set(change: Partial<EditorState>) {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}

export const getEditorState = () => state;
export const useEditorState = () =>
  useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, getEditorState);

/** The content files with the draft on top. */
export function filesOf({ saved, draft }: Pick<EditorState, "saved" | "draft">): Files {
  const merged = { ...saved?.files, ...draft };
  return Object.fromEntries(Object.entries(merged).filter((entry): entry is [string, string] => entry[1] !== null));
}

/** Leaves out text that was typed for an item that is gone. */
export function openErrors(state: EditorState): { key: string; where: string }[] {
  const files = Object.values(filesOf(state));
  return Object.entries(state.unfinished).flatMap(([key, { where, itemId }]) => (!itemId || files.some((text) => text.includes(`"id": "${itemId}"`)) ? [{ key, where }] : []));
}

/** Every photo's address in the editor, by the address the store uses. */
export function imageUrlsOf({ saved, photos }: EditorState, revision?: string): Record<string, string> {
  const paths = [...(saved?.images ?? []).map((path) => [path, photoUrl(path, revision)]), ...Object.values(photos).map(({ path, url }) => [path, url])];
  return Object.fromEntries(paths.map(([path = "", url = ""]) => [path.slice("public".length), url]));
}

/** Drafts are written one after another, so the last edit always wins. */
let writing: Promise<unknown> = Promise.resolve();
function keep(write: () => Promise<void>) {
  if (state.elsewhere) return;
  writing = writing.then(write).then(
    () => {
      if (!state.kept) set({ kept: true });
      channel?.postMessage("changed");
    },
    () => set({ kept: false }),
  );
}
const keepDraft = () => {
  const { base, draft } = state;
  keep(() => writeDraft(Object.keys(draft).length > 0 ? { base, files: draft } : null));
};

const withUrls = (photos: DraftPhoto[]) => Object.fromEntries(photos.map((photo) => [photo.path, { ...photo, url: URL.createObjectURL(photo.file) }]));

/** Leaves out draft files that equal the saved ones. */
const onlyChanged = (saved: Files, draft: DraftFiles): DraftFiles =>
  Object.fromEntries(Object.entries(draft).filter(([path, text]) => text !== (saved[path] ?? null)));

/** `ignoreDraft` shows only what is saved. An earlier revision never has a draft. */
async function load(revision?: string, ignoreDraft = revision !== undefined) {
  try {
    const [saved, { draft, photos }] = await Promise.all([
      ask<ContentAnswer>(`content${revision ? `?revision=${revision}` : ""}`),
      ignoreDraft ? { draft: null, photos: [] } : readDraft().catch(() => ({ draft: null, photos: [] })),
    ]);
    const parsed = parseContent(saved.files);
    if (parsed.newer && !revision) throw new RequestError("release-in-progress", "Newer format");
    // Files, saved or drafted, may be older than this builder. Bring them to the newest format first.
    const fresh = (files: DraftFiles) =>
      Object.fromEntries(Object.entries(files).map(([path, text]) => [path, text === null ? null : normalizeFile(path, text).text]));
    saved.files = fresh(saved.files) as Files;
    const { content, problems } = parseContent(saved.files);
    if (!content) throw new RequestError("invalid-content", "The saved content has errors", problems);
    Object.values(state.photos).forEach(({ url }) => URL.revokeObjectURL(url));
    set({
      phase: "ready", error: undefined, saved, base: draft?.base ?? saved.revision,
      draft: onlyChanged(saved.files, fresh(draft?.files ?? {})), photos: withUrls(photos), reloads: state.reloads + 1,
    });
  } catch (error) {
    set({ phase: "failed", error: error instanceof RequestError ? error : new RequestError("unknown", String(error)) });
  }
}

/** GitHub takes about 80 photos a minute. When it asks for a pause, wait and send the same photo again. */
async function sendPhoto(file: Blob, onPause: (isPaused: boolean) => void): Promise<{ blob: string }> {
  for (let pauses = 0; ; pauses++) {
    try {
      return await ask<{ blob: string }>("images", { method: "POST", body: file });
    } catch (error) {
      if (!(error instanceof RequestError) || error.code !== "too-many" || pauses === 5) throw error;
      onPause(true);
      await new Promise((resolve) => setTimeout(resolve, 30_000));
      onPause(false);
    }
  }
}

let started = false;

export const editor = {
  load,

  /** Once per tab. React runs effects twice in development, and a tab must not lock itself out. */
  start(): void {
    if (started) return;
    started = true;
    void load();
    editor.hold();
  },

  /** Only one tab may change the draft. A second one is told, and can take over. */
  hold(takeOver = false): void {
    if (!navigator.locks) return;
    const held = (lock: Lock | null) => {
      if (!lock) return set({ elsewhere: true });
      const wasElsewhere = state.elsewhere;
      set({ elsewhere: false });
      if (wasElsewhere) void load();
      return new Promise<void>(() => {}); // held until the tab closes
    };
    navigator.locks.request(LOCK, takeOver ? { steal: true } : { ifAvailable: true }, held).catch(() => set({ elsewhere: true }));
  },

  /** Follows the draft of the tab that edits. For the preview. */
  follow(): () => void {
    // Every key press in the other tab arrives here. Only a save needs the content from the server again.
    const listener = async () => {
      const kept = await readDraft().catch(() => null);
      if (!state.saved || !kept?.draft || kept.draft.base !== state.base) return void load();
      const photos = kept.photos.filter(({ path }) => !state.photos[path]);
      set({ draft: onlyChanged(state.saved.files, kept.draft.files), photos: { ...state.photos, ...withUrls(photos) } });
    };
    channel?.addEventListener("message", listener);
    return () => channel?.removeEventListener("message", listener);
  },

  /** Puts files in the draft. null deletes. `reload` when the page on screen must be drawn again. */
  setFiles(files: DraftFiles, { reload = false } = {}): void {
    if (state.elsewhere || !state.saved) return;
    // A replaced file takes along what was being typed in it.
    const replaced = reload ? Object.keys(files) : [];
    const isReplaced = (key: string, itemId?: string) => replaced.some((path) => key.startsWith(path) || Boolean(itemId && filesOf(state)[path]?.includes(`"id": "${itemId}"`)));
    const unfinished = Object.fromEntries(Object.entries(state.unfinished).filter(([key, { itemId }]) => !isReplaced(key, itemId)));
    const draft = onlyChanged(state.saved.files, { ...state.draft, ...files });
    // With nothing left to save, the draft no longer rests on an old version.
    const base = Object.keys(draft).length === 0 && state.base !== state.saved.revision ? state.saved.revision : state.base;
    set({ draft, base, unfinished, save: state.save.state === "saving" ? state.save : { state: "idle" }, ...(reload && { reloads: state.reloads + 1 }) });
    keepDraft();
  },

  /** Keeps text that cannot be used yet. null once it can, or once it is removed. */
  setUnfinished(key: string, entry: EditorState["unfinished"][string] | null): void {
    const { [key]: old, ...rest } = state.unfinished;
    if (!old && !entry) return;
    const isOld = state.save.state === "failed" && state.save.error.code === "unfinished";
    set({ unfinished: entry ? { ...rest, [key]: entry } : rest, ...(isOld && { save: { state: "idle" } }) });
  },

  addPhoto(photo: DraftPhoto): void {
    editor.addPhotos([photo]);
  },

  /** Many at once, so that the preview is drawn again only once. */
  addPhotos(photos: DraftPhoto[]): void {
    const added = photos.filter(({ path }) => !state.photos[path] && !state.saved?.images.includes(path));
    if (added.length === 0) return;
    set({ photos: { ...state.photos, ...withUrls(added) } });
    keep(async () => {
      for (const photo of added) await writePhoto(photo);
    });
  },

  /** Drops the draft of one file, or everything. */
  discard(path?: string): void {
    if (path) return editor.setFiles({ [path]: state.saved?.files[path] ?? null }, { reload: true });
    Object.values(state.photos).forEach(({ url }) => URL.revokeObjectURL(url));
    const photos = Object.keys(state.photos);
    set({ draft: {}, photos: {}, unfinished: {}, base: state.saved?.revision ?? "", save: { state: "idle" }, reloads: state.reloads + 1 });
    keep(() => deletePhotos(photos));
    keepDraft();
  },

  async loadLatest(): Promise<void> {
    editor.discard();
    await writing;
    await load();
  },

  /** Deletes unused photos at once: no page shows them, so there is nothing to preview. */
  async deletePhoto(path: string): Promise<void> {
    if (state.photos[path]) {
      URL.revokeObjectURL(state.photos[path].url);
      const { [path]: _gone, ...photos } = state.photos;
      set({ photos });
      keep(() => deletePhotos([path]));
      return;
    }
    const { saved } = state;
    if (!saved) return;
    const { revision } = await send<{ revision: string }>("save", { base: saved.revision, changes: [{ path, deleted: true }] } satisfies SaveRequest);
    const base = state.base === saved.revision ? revision : state.base;
    set({ base, saved: { ...saved, revision, images: saved.images.filter((image) => image !== path) } });
    keepDraft();
  },

  async save(): Promise<boolean> {
    const { saved, base, draft, save } = state;
    if (!saved || state.elsewhere || save.state === "saving") return false;
    const errors = openErrors(state);
    if (errors.length > 0) {
      set({ save: { state: "failed", error: new RequestError("unfinished", "", errors.map(({ where }) => ({ path: where, message: "" }))) } });
      return false;
    }
    set({ save: { state: "saving" } });
    try {
      const files = withRedirects(saved.files, filesOf(state));
      const sent: DraftFiles = Object.fromEntries(
        Object.entries(onlyChanged(saved.files, { ...draft, ...files })).map(([path, text]) => [path, text === null ? null : normalizeFile(path, text).text]),
      );
      const everything = Object.values(sent).join("\n");
      const photos = Object.values(state.photos).filter(({ path }) => everything.includes(path.slice("public".length)));
      const changes: FileChange[] = Object.entries(sent).map(([path, content]) => (content === null ? { path, deleted: true } : { path, content }));
      const now = filesOf({ saved, draft: sent });
      // The photos of a deleted review go with it, at the same moment.
      const [before, after] = REVIEWS in sent ? [parseContent(saved.files).content, parseContent(now).content] : [];
      const lost = before && after ? lostReviewPhotos(before.reviews, after).filter((path) => saved.images.includes(path)) : [];
      changes.push(...lost.map((path) => ({ path, deleted: true as const })));

      const write = async (isRetry: boolean): Promise<{ revision: string }> => {
        const blobs: FileChange[] = [];
        for (const [index, { path }] of photos.entries()) {
          const progress = { state: "saving" as const, photo: index + 1, photos: photos.length };
          set({ save: progress });
          const photo = state.photos[path]!;
          // A photo that already arrived is not sent again when a later one fails.
          if (!photo.blob || isRetry) {
            const { blob } = await sendPhoto(photo.file, (isPaused) => set({ save: { ...progress, isPaused } }));
            const arrived = { path, file: photo.file, blob };
            set({ photos: { ...state.photos, [path]: { ...photo, blob } } });
            keep(() => writePhoto(arrived));
          }
          blobs.push({ path, blob: state.photos[path]!.blob! });
        }
        try {
          return await send<{ revision: string }>("save", { base, changes: [...changes, ...blobs] } satisfies SaveRequest);
        } catch (error) {
          if (!isRetry && error instanceof RequestError && error.code === "photo-missing") return write(true);
          throw error;
        }
      };
      const { revision } = await write(false);

      const newSaved = { ...saved, revision, files: now, images: [...new Set([...saved.images, ...photos.map(({ path }) => path)])].filter((path) => !lost.includes(path)) };
      const savedPaths = new Set(photos.map(({ path }) => path));
      const kept = Object.fromEntries(Object.entries(state.photos).filter(([path]) => !savedPaths.has(path)));
      photos.forEach(({ path }) => {
        const url = state.photos[path]?.url;
        // The page on screen may still draw the old address for a moment.
        if (url) setTimeout(() => URL.revokeObjectURL(url), 10_000);
      });
      // Edits made while the save ran are still in the draft, and stay unsaved.
      const later = Object.fromEntries(Object.entries(state.draft).map(([path, text]) => [path, text === draft[path] ? (sent[path] ?? now[path] ?? null) : text]));
      set({ saved: newSaved, base: revision, draft: onlyChanged(now, later), photos: kept, save: { state: "saved", at: new Date() } });
      keep(() => deletePhotos([...savedPaths]));
      keepDraft();
      // Next's development server learns about new addresses only after a request, and answers that one from its old list.
      if (saved.site === "local") void fetch("/", { cache: "no-store" }).catch(() => {});
      return true;
    } catch (error) {
      set({ save: { state: "failed", error: error instanceof RequestError ? error : new RequestError("unknown", String(error)) } });
      return false;
    }
  },
};
