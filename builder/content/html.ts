import sanitizeHtml from "sanitize-html";
import { LINK_URL_PATTERN, type Localized } from "./schemas";

/** Formatted text may hold only these tags. Run on save, on import and before drawing. */
export function cleanHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ["p", "h3", "h4", "ul", "ol", "li", "strong", "em", "a", "br"],
    allowedAttributes: { a: ["href"] },
    transformTags: {
      a: (tagName, { href }) => {
        const attribs: Record<string, string> = href && LINK_URL_PATTERN.test(href) ? { href } : {};
        return { tagName, attribs };
      },
    },
  });
}

export function cleanLocalizedHtml(value: Localized): Localized {
  return Object.fromEntries(Object.entries(value).map(([locale, html]) => [locale, cleanHtml(html)]));
}
