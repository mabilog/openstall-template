import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageLanguage } from "@/builder/editor/messages/page-language";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** The sign-in check is in each page, because Next.js can load a page without running its layout again. */
export default function EditorLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PageLanguage />
      {children}
    </>
  );
}
