"use client";

import dynamic from "next/dynamic";
import { useEditorText } from "./messages/use-editor-text";

function Loading() {
  return <p style={{ padding: 24 }}>{useEditorText()("loading")}</p>;
}

/** The editor reads the draft from the browser, so it cannot render on the server. */
const screens = {
  editor: dynamic(() => import("./editor").then((module) => module.Editor), { ssr: false, loading: Loading }),
  preview: dynamic(() => import("./draft-preview").then((module) => module.DraftPreview), { ssr: false, loading: Loading }),
  styleGuide: dynamic(() => import("./screens/style-guide").then((module) => module.StyleGuide), { ssr: false, loading: Loading }),
};

export function EditorLoader({ screen }: { screen: keyof typeof screens }) {
  const Screen = screens[screen];
  return <Screen />;
}
