import { expect, test } from "vitest";
import { localeOf, offLanguageTarget, storeLocales } from "./locales";

const site = (enabled: ("en" | "fr")[], defaultLocale: "en" | "fr") => ({ languages: { enabled, default: defaultLocale } });

test("with French on, both languages are shown and the default is kept", () => {
  expect(storeLocales(site(["en", "fr"], "fr"))).toEqual({ locales: ["en", "fr"], defaultLocale: "fr" });
});

test("a default that is switched off falls back to the first language on", () => {
  expect(storeLocales(site(["en"], "fr"))).toEqual({ locales: ["en"], defaultLocale: "en" });
});

test("an address names a language only when the store shows it", () => {
  expect(localeOf(site(["en"], "en"), "fr")).toBeNull();
  expect(localeOf(site(["en", "fr"], "en"), "fr")).toBe("fr");
  expect(localeOf(site(["en", "fr"], "en"), "de")).toBeNull();
});

test("an address in a language that is off goes to the default, keeping its path", () => {
  expect(offLanguageTarget("/fr/shipping", ["en"], "en")).toBe("/en/shipping");
  expect(offLanguageTarget("/fr", ["en"], "en")).toBe("/en");
  expect(offLanguageTarget("/fr/", ["en"], "en")).toBe("/en/");
  // A language that is on, and anything that is not a language, need no move.
  expect(offLanguageTarget("/fr/shipping", ["en", "fr"], "en")).toBeNull();
  expect(offLanguageTarget("/en/fr", ["en"], "en")).toBeNull();
  expect(offLanguageTarget("/shipping", ["en"], "en")).toBeNull();
  expect(offLanguageTarget("/", ["en"], "en")).toBeNull();
});
