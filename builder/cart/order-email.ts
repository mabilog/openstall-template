import { formatMoney, type Currency } from "@/builder/store/products";
import { t, type ClientStore } from "@/builder/store/text";
import type { CartTotals } from "./totals";

/** Some email apps cut off a longer link. */
const LONGEST_LINK = 1800;

export type OrderLine = { name: string; sku: string; quantity: number; total: number };

/**
 * The email a shopper sends to order, in their language. `order` is always the whole of it, for "Copy order". The link
 * leaves out the SKUs when it would be too long, and then the last lines. Needs the texts of "cart" and "order".
 */
export function orderEmail({ store, to, storeName, lines, totals, currency }: { store: ClientStore; to: string; storeName: string; lines: OrderLine[]; totals: Pick<CartTotals, "subtotal" | "shipping" | "total">; currency: Currency }) {
  const money = (cents: number) => formatMoney(cents, currency, store.locale);
  const row = (name: string, amount: string) => t(store, "order.row", { name, amount });
  const body = (hasSku: boolean, count: number) =>
    [
      ...lines.slice(0, count).map(({ name, sku, quantity, total }) => row(`${quantity} × ${name}${hasSku && sku ? ` (${sku})` : ""}`, money(total))),
      ...(count < lines.length ? [t(store, "order.more", { count: lines.length - count })] : []),
      "",
      row(t(store, "cart.subtotal"), money(totals.subtotal)),
      row(t(store, "cart.shipping"), totals.shipping === 0 ? t(store, "cart.free") : money(totals.shipping)),
      row(t(store, "cart.total", { currency }), money(totals.total)),
      "",
      ...["order.name", "order.deliverTo", "order.phone"].flatMap((key) => [t(store, key), ""]),
      ...(count < lines.length ? [t(store, "order.list"), ""] : []),
    ].join("\r\n");
  const address = encodeURIComponent(to).replace("%40", "@");
  const subject = encodeURIComponent(t(store, "order.subject", { store: storeName }));
  const link = (hasSku: boolean, count: number) => `mailto:${address}?subject=${subject}&body=${encodeURIComponent(body(hasSku, count))}`;

  let count = lines.length;
  let href = link(true, count);
  if (href.length > LONGEST_LINK) href = link(false, count);
  while (href.length > LONGEST_LINK && count > 0) href = link(false, --count);
  return { href, order: body(true, lines.length), isCut: count < lines.length };
}
