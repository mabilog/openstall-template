"use client";

import { createUsePuck, useGetPuck, type Data } from "@puckeditor/core";
import { useEffect, useEffectEvent, useState } from "react";
import { pasteAfter, readCopied } from "@/builder/content/edit";
import { pagePath } from "@/builder/content/files";
import type { RootProps } from "@/builder/content/puck-data";
import type { Item } from "@/builder/content/schemas";
import { useEditorContext } from "./editor-context";
import { useDefinitions, useEditorText } from "./messages/use-editor-text";

const usePuck = createUsePuck();
const COPIED = "openstall:copied";

/** A click in the preview selects. Followed, a link would replace the page being edited with the store. */
const stayOnPage = (event: MouseEvent) => {
  if ((event.target as HTMLElement).closest?.("a")) event.preventDefault();
};

/** Copy, paste, duplicate, delete and move for the selected item, by button or keyboard. */
export function useItemActions() {
  const t = useEditorText();
  const definitions = useDefinitions();
  const getPuck = useGetPuck();
  const { pageId } = useEditorContext();
  const [message, setMessage] = useState("");
  const selected = usePuck((state) => state.selectedItem) as Item | null;

  const allowed = (item: Item) => getPuck().getPermissions({ item: item as never });
  const labelOf = (type: string) => definitions[type]?.label ?? type;

  const insert = (item: Item) => {
    const { appState, dispatch } = getPuck();
    const root = appState.data.root.props as unknown as RootProps;
    const result = pasteAfter(root, item, getPuck().selectedItem?.props.id ?? null, pagePath(pageId));
    if ("refused" in result) return setMessage(t(`paste.${result.refused}`, { name: labelOf(result.type), into: labelOf(result.into ?? "") }));
    dispatch({ type: "setData", data: (previous: Data) => ({ root: { ...previous.root, props: result.root as unknown as Data["root"]["props"] } }), recordHistory: true });
    setMessage("");
    select(result.id);
  };
  const select = (id: string) => {
    const itemSelector = getPuck().getSelectorForId(id);
    if (itemSelector) getPuck().dispatch({ type: "setUi", ui: { itemSelector } });
  };

  const actions = {
    copy() {
      const item = getPuck().selectedItem;
      if (!item) return;
      localStorage.setItem(COPIED, JSON.stringify(item));
      setMessage(t("copied", { name: labelOf(item.type) }));
    },
    paste() {
      const item = readCopied(localStorage.getItem(COPIED));
      if (item) insert(item);
      else setMessage(t("paste.empty"));
    },
    duplicate() {
      const item = getPuck().selectedItem as Item | null;
      if (item && allowed(item).duplicate) insert(item);
    },
    remove() {
      const item = getPuck().selectedItem as Item | null;
      const place = item && getPuck().getSelectorForId(item.props.id);
      if (!item || !place || !allowed(item).delete) return;
      getPuck().dispatch({ type: "remove", index: place.index, zone: place.zone });
      getPuck().dispatch({ type: "setUi", ui: { itemSelector: null } });
    },
    /** Nothing selected shows the page's own settings. */
    showPage() {
      getPuck().dispatch({ type: "setUi", ui: { itemSelector: null } });
    },
    empty(slots: string[]) {
      const item = getPuck().selectedItem;
      const place = item && getPuck().getSelectorForId(item.props.id);
      if (!item || !place) return;
      const props = { ...item.props, ...Object.fromEntries(slots.map((name) => [name, []])) };
      getPuck().dispatch({ type: "replace", destinationIndex: place.index, destinationZone: place.zone, data: { ...item, props } });
    },
    move(step: -1 | 1) {
      const item = getPuck().selectedItem as Item | null;
      const place = item && getPuck().getSelectorForId(item.props.id);
      if (!item || !place || !allowed(item).drag) return;
      const destinationIndex = place.index + step;
      getPuck().dispatch({ type: "reorder", sourceIndex: place.index, destinationIndex, destinationZone: place.zone });
      select(item.props.id);
    },
    insert,
  };

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const target = event.target as HTMLElement;
    // `closest` and not `instanceof`, because the preview is another window with its own classes.
    if (target.closest?.("input, textarea, select, dialog, [contenteditable='true']")) return;
    const isCommand = event.metaKey || event.ctrlKey;
    const key = event.key.toLowerCase();
    const hasTextSelected = Boolean(target.ownerDocument.getSelection()?.toString());
    const run =
      isCommand && key === "c" && !hasTextSelected ? actions.copy
      : isCommand && key === "v" ? actions.paste
      : isCommand && key === "d" ? actions.duplicate
      : !isCommand && (key === "delete" || key === "backspace") ? actions.remove
      : null;
    if (!run || (run !== actions.paste && !getPuck().selectedItem)) return;
    event.preventDefault();
    run();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    const frames = new Set<Document>([document]);
    document.addEventListener("keydown", listener);
    // The preview loads later, and again whenever the page changes.
    const find = setInterval(() => {
      const inner = document.querySelector<HTMLIFrameElement>("#preview-frame")?.contentDocument;
      if (!inner || frames.has(inner)) return;
      frames.add(inner);
      inner.addEventListener("keydown", listener);
      inner.addEventListener("click", stayOnPage, true);
    }, 500);
    return () => {
      clearInterval(find);
      frames.forEach((frame) => {
        frame.removeEventListener("keydown", listener);
        frame.removeEventListener("click", stayOnPage, true);
      });
    };
  }, []);

  return { selected, actions, message, setMessage };
}
