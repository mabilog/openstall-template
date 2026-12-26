import "@/builder/store/store.css";
import type { ReactNode } from "react";

/** The editor's own root: PageLanguage sets the language each person picked. */
export default function EditorRoot({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
