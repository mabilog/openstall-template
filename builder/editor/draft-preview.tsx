"use client";

import { Render } from "@puckeditor/core";
import { useEffect } from "react";
import { onlyKnown, pageAt, toPuck } from "@/builder/content/puck-data";
import { definitions } from "../store/definitions";
import { storeConfig } from "../store/render-config";
import { buildStoreData, storeMetadata } from "../store/store-data";
import { useEditorText } from "./messages/use-editor-text";
import { ErrorNote } from "./screens/dialog";
import { useDraftContent } from "./state/content";
import { storeAt } from "./state/shown";
import { editor, imageUrlsOf, useEditorState } from "./state/store";

const isKnown = (type: string) => type in definitions;

/** The page as visitors would see it: this browser's draft, or an earlier version. */
export function DraftPreview() {
  const t = useEditorText();
  const state = useEditorState();
  const params = new URLSearchParams(location.search);
  const { content, language } = useDraftContent(params.get("lang"));
  const revision = params.get("revision") ?? undefined;

  const onlySaved = Boolean(revision) || params.has("saved");

  useEffect(() => {
    void editor.load(revision, onlySaved);
    return onlySaved ? undefined : editor.follow();
  }, [revision, onlySaved]);

  if (state.phase === "failed") return <ErrorNote error={state.error} />;
  const pageId = params.get("page") ?? "home";
  const page = content && pageAt(content, pageId);
  if (!content) return <p>{t("loading")}</p>;
  if (!page) return <p>{t("error.not-found")}</p>;
  const { layout } = content;
  const data = toPuck({ ...page, modules: onlyKnown(page.modules, isKnown) }, { ...layout, before: onlyKnown(layout.before, isKnown), after: onlyKnown(layout.after, isKnown) });
  const store = storeAt(buildStoreData(content, { locale: language ?? undefined, imageUrls: imageUrlsOf(state, revision) }), content, pageId, { product: params.get("product") ?? undefined, collection: params.get("collection") ?? undefined });
  return <Render config={storeConfig} data={data} metadata={storeMetadata(store)} />;
}
