"use client";

import { serialize } from "@/builder/content/files";
import type { SiteFile } from "@/builder/content/schemas";
import { editor, filesOf, getEditorState } from "./store";

const SITE = "content/site.json";

/** Changes the store settings and menus in the draft. `change` gets the newest ones. */
export function changeSite(change: (now: SiteFile) => SiteFile): void {
  editor.setFiles({ [SITE]: serialize(change(JSON.parse(filesOf(getEditorState())[SITE]!) as SiteFile)) });
}
