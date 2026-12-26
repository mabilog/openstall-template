"use client";

import { useMemo, useRef } from "react";
import { describeFile, FILE_NAMES } from "@/builder/content/describe";
import { normalizeFile, parseContent, type Files } from "@/builder/content/parse";
import { REVIEWS } from "@/builder/content/reviews";
import type { Content, Locale } from "@/builder/content/schemas";
import { isUploadPath, photosIn } from "@/builder/content/files";
import { localeOf, storeLocales } from "@/builder/store/locales";
import { buildStoreData, type StoreData } from "@/builder/store/store-data";
import { useEditorText } from "../messages/use-editor-text";
import { ask, photoUrl, type ContentAnswer } from "./api";
import { editor, filesOf, getEditorState, imageUrlsOf, useEditorState } from "./store";

/**
 * The content with the draft in it, shown in one language. `wanted` is any text;
 * a language that is not on falls back to the default. While an edit is briefly invalid, the last valid one.
 */
export function useDraftContent(wanted: string | null): { content: Content | null; store: StoreData | null; language: Locale | null } {
  const state = useEditorState();
  const last = useRef<Content | null>(null);
  const { saved, draft, photos } = state;
  return useMemo(() => {
    if (!saved) return { content: null, store: null, language: null };
    // eslint-disable-next-line react-hooks/refs -- a fallback only, never the source of what is drawn
    const content = parseContent(filesOf({ saved, draft })).content ?? last.current;
    // eslint-disable-next-line react-hooks/refs
    last.current = content;
    // eslint-disable-next-line react-hooks/refs -- the same fallback as above
    if (!content) return { content, store: null, language: null };
    const language = localeOf(content.site, wanted ?? "") ?? storeLocales(content.site).defaultLocale;
    return { content, language, store: buildStoreData(content, { locale: language, imageUrls: imageUrlsOf({ ...getEditorState(), saved, photos }) }) };
  }, [saved, draft, photos, wanted]);
}

/** Names files for people, in the editor's language. */
export function useFileName(): (path: string, files: Files) => string {
  const t = useEditorText();
  return (path, files) => {
    const names = Object.fromEntries(Object.keys(FILE_NAMES).map((key) => [key, t(`file.${key as keyof typeof FILE_NAMES}`)]));
    return describeFile(path, files, names as typeof FILE_NAMES);
  };
}

/** Puts files of an earlier commit in the draft, with the photos they use. Returns photos that are lost. */
export async function restoreFiles(revision: string, only?: string[]): Promise<string[]> {
  const old = await ask<ContentAnswer>(`content?revision=${revision}`);
  const { saved } = getEditorState();
  if (!saved) return [];
  // The reviews stay as they are. One that was deleted, perhaps because its writer asked, must not come back.
  const paths = only ?? [...new Set([...Object.keys(old.files), ...Object.keys(saved.files)])].filter((path) => path !== REVIEWS);
  const files = Object.fromEntries(
    paths.map((path) => [path, old.files[path] === undefined ? null : normalizeFile(path, old.files[path]).text]),
  );
  const text = Object.values(files).join("\n");
  const lost: string[] = [];
  for (const path of photosIn(text).filter((image) => !saved.images.includes(image))) {
    const response = isUploadPath(path) ? await fetch(photoUrl(path, revision)) : null;
    if (response?.ok) editor.addPhoto({ path, file: await response.blob() });
    else lost.push(path);
  }
  editor.setFiles(files, { reload: true });
  return lost;
}
