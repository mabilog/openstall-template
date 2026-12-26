import { expect, test } from "vitest";
import { defaultText } from "@/builder/store/default-text";
import { product, variant } from "@/tests/helpers/products";
import { orderEmail, type OrderLine } from "./order-email";
import { cartTotals, parseCart, withLine, type CartLine } from "./totals";

const line = (productId: string, quantity = 1, variantId = productId): CartLine => ({ productId, variantId, quantity });
const products = [
  product("close", [variant("close", 9999, 9999)]),
  product("round", [variant("round", 10000, 10000)]),
  product("canada", [variant("canada", 500, null)]),
  product("out", [variant("out", 500, 500, { available: false })]),
];
const shipping = { flat: 1000, freeFrom: 10000 as number | null };
const totals = (lines: CartLine[], more: Partial<Parameters<typeof cartTotals>[0]> = {}) => cartTotals({ lines, products, currency: "CAD", shipping, ...more });

test("shipping is free from the limit on, in both currencies", () => {
  for (const currency of ["CAD", "USD"] as const) {
    expect(totals([line("close")], { currency })).toMatchObject({ subtotal: 9999, shipping: 1000, untilFree: 1, total: 10999 });
    expect(totals([line("round")], { currency })).toMatchObject({ subtotal: 10000, shipping: 0, untilFree: null, total: 10000 });
  }
});

test("an empty cart costs nothing, a limit of zero is always free, and no limit is never free", () => {
  expect(totals([])).toEqual({ lines: [], problems: [], subtotal: 0, shipping: 0, untilFree: null, total: 0 });
  expect(totals([line("canada")], { shipping: { flat: 1000, freeFrom: 0 } })).toMatchObject({ shipping: 0, untilFree: null, total: 500 });
  expect(totals([line("round", 5)], { shipping: { flat: 1000, freeFrom: null } })).toMatchObject({ shipping: 1000, untilFree: null, total: 51000 });
});

test("a line with a problem is named with its reason and left out of the totals", () => {
  const lines = [line("gone"), line("round", 1, "other"), line("out"), line("canada", 2)];
  expect(totals(lines)).toMatchObject({ lines: [{ productId: "canada", quantity: 2, unit: 500, total: 1000 }], subtotal: 1000, total: 2000 });
  expect(totals(lines, { currency: "USD" })).toMatchObject({ lines: [], subtotal: 0, shipping: 0, total: 0 });
  expect(totals(lines, { currency: "USD" }).problems.map(({ reason }) => reason)).toEqual(["missing", "missing", "unavailable", "no-price"]);
});

test("the same variant raises the quantity, up to 99", () => {
  expect(withLine([line("a", 2)], line("a", 3))).toEqual([line("a", 5)]);
  expect(withLine([line("a", 98), line("b")], line("a", 3))).toEqual([line("a", 99), line("b")]);
  expect(withLine([line("a")], line("a", 1, "other"))).toHaveLength(2);
});

test("damaged lines are ignored and good ones kept", () => {
  const bad = [null, 7, "x", [], {}, line("a", 0), line("a", -1), line("a", 1.5), line("a", 100), { ...line("a"), quantity: "2" }, { ...line("a"), productId: 5 }];
  expect(parseCart(JSON.stringify({ version: 1, lines: [...bad, { ...line("b", 2), price: 1 }, line("b", 1)] }))).toEqual([line("b", 3)]);
  for (const text of ["", "{", "null", "[]", '"x"', '{"version":2,"lines":[]}', '{"version":1,"lines":{}}']) expect(parseCart(text)).toEqual([]);
});

const email = (lines: OrderLine[], locale: "en" | "fr" = "fr") =>
  orderEmail({ store: { locale, text: defaultText[locale] }, to: "orders+web@example.com", storeName: "Biscuits & Cie", lines, totals: { subtotal: 5000, shipping: 0, total: 5000 }, currency: "CAD" });
const read = (href: string) => Object.fromEntries(new URLSearchParams(href.slice(href.indexOf("?") + 1).replaceAll("+", "%2B")));

test("the email holds the items, totals and room for the address, with accents and & intact", () => {
  const { href, order, isCut } = email([{ name: "Érable & noix #1, Boîte de 6", sku: "E&N-6", quantity: 2, total: 5000 }]);
  expect(href.startsWith("mailto:orders%2Bweb@example.com?subject=")).toBe(true);
  const { subject, body } = read(href);
  expect(subject).toBe("Demande de commande : Biscuits & Cie");
  expect(body).toBe(order);
  expect(body!.split("\r\n")).toEqual([
    "2 × Érable & noix #1, Boîte de 6 (E&N-6) : 50,00\u00a0$", "", "Sous-total : 50,00\u00a0$", "Livraison : Gratuite", "Total (CAD) : 50,00\u00a0$", "", "Nom :", "", "Adresse de livraison :", "", "Téléphone :", "",
  ]);
  expect(isCut).toBe(false);
  expect(read(email([{ name: "Maple", sku: "", quantity: 1, total: 5000 }], "en").href).body).toMatch(/^1 × Maple: \$50\.00\r\n/);
});

test("a long order loses its SKUs first, then its last lines, and the copy keeps everything", () => {
  const lines = (count: number) => Array.from({ length: count }, (_, index) => ({ name: `Cookie number ${index + 1}, Box of 12`, sku: `COOKIE-AND-A-LONG-CODE-${index + 1}`, quantity: 1, total: 100 }));
  const some = email(lines(16), "en");
  expect(some.isCut).toBe(false);
  expect(read(some.href).body).toContain("Cookie number 16");
  expect(some.href).not.toContain("COOKIE-");
  const many = email(lines(30), "en");
  expect(many.isCut).toBe(true);
  expect(many.href.length).toBeLessThanOrEqual(1800);
  expect(read(many.href).body).toMatch(/And \d+ more items\. See the full list below\./);
  expect(many.order).toContain("Cookie number 30, Box of 12 (COOKIE-AND-A-LONG-CODE-30)");
});
