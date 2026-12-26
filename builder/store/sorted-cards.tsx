"use client";

import { useId, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import type { Country } from "./country";
import { SORT_ORDERS, sortProducts, type SortOrder, type Variant } from "./products";
import { t, type ClientStore } from "./text";
import { useCountry } from "./use-country";
import { useReady } from "./use-ready";
import styles from "./sorted-cards.module.css";

export type Card = { id: string; publishedAt: string | null; variants: Variant[]; card: ReactNode };

type Props = {
  store: ClientStore;
  defaultCountry: Country;
  /** The collection's own address, which is that of its first page, or the address of the search results. */
  address: string;
  /** What was searched for. Then every page is on one address, after ?q=. */
  query?: string;
  page: number;
  perPage: number;
  /** The order the pages are built in. */
  order: SortOrder;
  hasMenu: boolean;
  /** Product IDs in the order of "Relevant". */
  owners: string[];
  /** All products of the collection, in `order`. */
  cards: Card[];
};

const MOVED = "openstall:list-moved";
const onMove = (listener: () => void) => {
  window.addEventListener("popstate", listener);
  window.addEventListener(MOVED, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(MOVED, listener);
  };
};

/** The address of the page, when it is `address` or belongs to it. null on the server, and in the editor, whose address is its own. */
export function useAddress(address: string): string | null {
  const here = useSyncExternalStore(onMove, () => location.pathname + location.search, () => null);
  return here?.startsWith(address) ? here : null;
}
/** Another address for the same page, without loading it again. */
export function moveTo(next: string) {
  history.pushState(null, "", next);
  window.dispatchEvent(new Event(MOVED));
}

/**
 * One page of the collection, or of the products that were found. In the first order every page has an address of its own, made in advance. After the
 * shopper picks another order, the browser sorts all products, and the address is ?sort=price-asc&page=2.
 */
export function SortedCards({ store, defaultCountry, address, query, page, perPage, order, hasMenu, owners, cards }: Props) {
  const id = useId();
  const isReady = useReady();
  const { currency } = useCountry(defaultCountry);
  const top = useRef<HTMLUListElement>(null);
  const [said, setSaid] = useState("");
  const here = useAddress(address);
  // In the editor the place is kept here.
  const [inside, setInside] = useState<string | null>(null);
  const shown = here ?? inside;

  const count = Math.max(1, Math.ceil(cards.length / perPage));
  const place = new URL(shown ?? address, "http://store");
  const wanted = SORT_ORDERS.find((known) => known === place.searchParams.get("sort"));
  const sort = hasMenu && wanted && wanted !== order ? wanted : null;
  const asked = Number(sort || query !== undefined ? (place.searchParams.get("page") ?? 1) : (/\/page\/(\d+)$/.exec(place.pathname)?.[1] ?? (shown === null ? page : 1)));
  const current = Number.isInteger(asked) ? Math.min(count, Math.max(1, asked)) : 1;

  const byOwner = owners.flatMap((own) => cards.find((card) => card.id === own) ?? []);
  const sorted = sort ? sortProducts(byOwner, sort, currency) : cards;
  const visible = sorted.slice((current - 1) * perPage, current * perPage);

  const addressOf = (number: number, by: SortOrder | null) => {
    if (query !== undefined) return `${address}?${new URLSearchParams({ q: query, ...(by && { sort: by }), ...(number > 1 && { page: String(number) }) })}`;
    if (!by) return number > 1 ? `${address}/page/${number}` : address;
    return `${address}?sort=${by}${number > 1 ? `&page=${number}` : ""}`;
  };
  const go = (next: string) => {
    if (here === null) return setInside(next);
    moveTo(next);
  };
  const turn = (event: MouseEvent, number: number) => {
    // A new tab or window is the browser's own business.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // In the first order, the pages are real ones.
    if (!sort && here !== null && query === undefined) return;
    event.preventDefault();
    go(addressOf(number, sort));
    setSaid(t(store, "collection.onPage", { number, count }));
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView();
  };

  return (
    <>
      {hasMenu ? (
        <div className={styles.sort} data-ready={isReady || undefined} data-part="sort">
          <label htmlFor={id}>{t(store, "collection.sort")}</label>
          <select
            id={id}
            value={sort ?? order}
            onChange={(event) => {
              const next = event.currentTarget.value as SortOrder;
              go(addressOf(1, next === order ? null : next));
              setSaid(t(store, "collection.sorted", { order: t(store, `collection.${next}`) }));
            }}
          >
            {SORT_ORDERS.map((known) => (
              <option key={known} value={known}>
                {t(store, `collection.${known}`)}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      <p role="status" className="visually-hidden">
        {said}
      </p>
      {cards.length === 0 ? <p>{t(store, "collection.empty")}</p> : null}
      <ul ref={top} tabIndex={-1} className={styles.cards} data-part="products">
        {visible.map(({ id: product, card }) => (
          <li key={product}>{card}</li>
        ))}
      </ul>
      {count > 1 ? (
        <nav aria-label={t(store, "collection.pages")} className={styles.pages} data-part="pages">
          {current > 1 ? (
            <a href={addressOf(current - 1, sort)} rel="prev" onClick={(event) => turn(event, current - 1)}>
              {t(store, "collection.previous")}
            </a>
          ) : null}
          {Array.from({ length: count }, (_, index) => index + 1).map((number) => (
            <a key={number} href={addressOf(number, sort)} aria-label={t(store, "collection.page", { number })} aria-current={number === current ? "page" : undefined} onClick={(event) => turn(event, number)}>
              {number}
            </a>
          ))}
          {current < count ? (
            <a href={addressOf(current + 1, sort)} rel="next" onClick={(event) => turn(event, current + 1)}>
              {t(store, "collection.next")}
            </a>
          ) : null}
        </nav>
      ) : null}
    </>
  );
}
