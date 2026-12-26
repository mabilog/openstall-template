"use client";

import { createContext, useContext } from "react";
import type { Content, Locale } from "@/builder/content/schemas";
import type { StoreData } from "@/builder/store/store-data";
import type { Picked } from "./state/shown";
import type { DeviceId } from "../store/item";

type EditorContextValue = {
  /** The device shown in the preview, so settings can point at the matching row. */
  device: DeviceId;
  role: "developer" | "owner";
  /** A page's ID, or a template such as "template:product". */
  pageId: string;
  /** Chooses what a template shows. */
  onPick: (picked: Picked) => void;
  /** All content with the draft in it. */
  content: Content;
  store: StoreData;
  /** The language the preview shows. Text fields have a box for each language that is on. */
  language: Locale;
  /** The languages that are on, in order. */
  languages: Locale[];
  onLanguage: (language: Locale) => void;
};

export const EditorContext = createContext<EditorContextValue | null>(null);

export function useEditorContext(): EditorContextValue {
  const value = useContext(EditorContext);
  if (!value) throw new Error("Used outside the editor");
  return value;
}
