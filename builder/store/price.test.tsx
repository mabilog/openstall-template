import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { linkSchema } from "@/builder/content/schemas";
import { countryCss } from "./country";
import { Price } from "./price";
import { linkProps } from "./store-data";

test("a price is drawn once for each currency it has", () => {
  const draw = (amounts: { CAD: number | null; USD: number | null }) => renderToStaticMarkup(<Price store={{ locale: "en" }} amounts={amounts} />);
  expect(draw({ CAD: 1800, USD: 1400 })).toBe('<span data-currency="CAD">$18.00</span><span data-currency="USD">$14.00</span>');
  expect(draw({ CAD: 0, USD: null })).toBe('<span data-currency="CAD">$0.00</span>');
});

test("one rule for each country, and the default covers a page without one", () => {
  const css = countryCss({ countries: { default: "US" } }).split("\n");
  expect(css).toHaveLength(2);
  expect(css.find((line) => line.includes(":not([data-country])"))).toContain('[data-currency]:not([data-currency="USD"])');
});

test("only safe addresses are links, and a new tab is the owner's choice", () => {
  for (const url of ["javascript:alert(1)", "JavaScript:alert(1)", " javascript:alert(1)", "http://x.test", "data:text/html,x", "//x.test"]) expect(linkSchema.safeParse({ kind: "url", url }).success, url).toBe(false);
  for (const url of ["https://x.test/a?b=1", "mailto:hello@x.test", "tel:+15550100"]) expect(linkSchema.safeParse({ kind: "url", url }).success, url).toBe(true);
  const store = { locale: "en" as const, pages: [], products: [], collections: [] };
  expect(linkProps(store, { kind: "url", url: "https://x.test" })).toEqual({ href: "https://x.test" });
  expect(linkProps(store, { kind: "url", url: "https://x.test", newTab: true })).toEqual({ href: "https://x.test", target: "_blank", rel: "noopener" });
  expect(linkProps(store, { kind: "page", pageId: "gone" })).toEqual({});
});
