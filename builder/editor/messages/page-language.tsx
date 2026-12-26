"use client";

import { useEffect } from "react";
import { useEditorLanguage, useEditorText } from "./use-editor-text";

/**
 * The drag library adds its own words for screen readers, always in English, and Puck gives no way to set them.
 * shortcut: what it announces during a drag stays English; replace that when Puck passes the library's options on.
 */
export function DragTexts() {
  const t = useEditorText();
  useEffect(() => {
    const translate = () => {
      for (const element of document.querySelectorAll("[aria-roledescription]")) {
        if (element.getAttribute("aria-roledescription") !== t("drag.item")) element.setAttribute("aria-roledescription", t("drag.item"));
      }
      for (const element of document.querySelectorAll('[id^="dnd-kit-description"]')) {
        if (element.textContent !== t("drag.help")) element.textContent = t("drag.help");
      }
      document.querySelectorAll('[id^="dnd-kit-announcement"]').forEach((element) => element.setAttribute("lang", "en"));
    };
    translate();
    const observer = new MutationObserver(translate);
    observer.observe(document.body, { subtree: true, childList: true, attributeFilter: ["aria-roledescription"] });
    return () => observer.disconnect();
  }, [t]);
  return null;
}

/** The server does not know the language, which is kept in the browser. */
export function PageLanguage() {
  const t = useEditorText();
  const language = useEditorLanguage();
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  return <title>{t("title")}</title>;
}
