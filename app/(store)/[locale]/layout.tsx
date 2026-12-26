import "@/builder/store/store.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { readContent } from "@/builder/content/read";
import { countryScript } from "@/builder/store/country";
import { localeOf } from "@/builder/store/locales";
import { siteUrl } from "@/builder/store/site-url";

/** Search engines need full addresses. The icon is the one in the browser's tab. */
export async function generateMetadata(): Promise<Metadata> {
  const { icon } = (await readContent()).theme.logo;
  return { metadataBase: new URL(siteUrl()), ...(icon && { icons: { icon: icon.src } }) };
}

/** The store's own root. The language on <html> is the one the address names. */
export default async function StoreRoot({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { site } = await readContent();
  const language = localeOf(site, locale);
  if (!language) notFound();
  return (
    // The script adds the shopper's country to <html> before React sees it.
    <html lang={language} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: countryScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
