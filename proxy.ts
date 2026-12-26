import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import type { SiteFile } from "@/builder/content/schemas";
import { offLanguageTarget, storeLocales } from "@/builder/store/locales";
import builtSite from "@/content/site.json";

/**
 * In production the settings are part of this function's own code: it runs apart from the pages, without
 * the content folder. In development and tests the file is read again on each request.
 */
async function siteLanguages(): Promise<Pick<SiteFile, "languages">> {
  if (process.env.NODE_ENV === "production") return builtSite as Pick<SiteFile, "languages">;
  const { readSite } = await import("@/builder/content/read");
  return readSite();
}

/**
 * Every store address carries its language: "/" goes to the default language and "/faq" to "/en/faq".
 * An address with a language that is switched off goes to the default. The editor and the API are not
 * matched, so they are never redirected.
 */
export async function proxy(request: NextRequest) {
  const { locales, defaultLocale } = storeLocales(await siteLanguages());
  const target = offLanguageTarget(request.nextUrl.pathname, locales, defaultLocale);
  if (target) return NextResponse.redirect(new URL(target + request.nextUrl.search, request.url));
  // The pages list their own translations, and leave out a language they have no title in.
  return createMiddleware({ locales, defaultLocale, localePrefix: "always", localeDetection: false, alternateLinks: false })(request);
}

export const config = {
  // Files are left alone. Any other address with a dot, such as "/old.html", is a wrong one, and gets the store's own page for that.
  matcher: ["/((?!editor(?:/|$)|api(?:/|$)|_next(?:/|$)|fonts/|images/|(?:sitemap\\.xml|robots\\.txt|favicon\\.ico)$).*)"],
};
