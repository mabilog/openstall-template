"use client";

import { useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { SalePrice } from "@/builder/store/price";
import type { Currency, Sale } from "@/builder/store/products";
import type { FoundPlace } from "@/builder/store/search/places";
import { useSearch, type SearchSource } from "@/builder/store/search/use-search";
import { cleanQuery, LONGEST_QUERY, Marked } from "@/builder/store/search/words";
import { t, type ClientStore } from "@/builder/store/text";
import styles from "./styles.module.css";

export type FoundProduct = FoundPlace & { photo: ReactNode; sales: Record<Currency, Sale | null> };

type Props = {
  store: ClientStore;
  look: "icon" | "box";
  /** Of the results page, where the button leads without JavaScript. */
  address: string;
  source: SearchSource;
  products: FoundProduct[];
  places: FoundPlace[];
};

const MOST_PRODUCTS = 5;
const MOST_PLACES = 3;

export function SearchPanel({ store, look, address, source, products, places }: Props) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [active, setActive] = useState(-1);
  const { search, hasFailed, retry } = useSearch(source, isOpen);

  const query = cleanQuery(typed);
  const found = query && search ? search(query) : [];
  const among = <T extends { id: string }>(known: T[], most: number) =>
    found.flatMap(({ id: wanted, words }) => {
      const match = known.find((entry) => entry.id === wanted);
      return match ? [{ ...match, words }] : [];
    }).slice(0, most);
  const shownProducts = among(products, MOST_PRODUCTS);
  const shownPlaces = among(places, MOST_PLACES);
  const count = shownProducts.length + shownPlaces.length;
  const optionId = (index: number) => `${id}-${index}`;

  const open = (event: MouseEvent) => {
    // A new tab or window is the browser's own business.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setIsOpen(true);
    dialog.current?.showModal();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && count > 0) {
      event.preventDefault();
      // -1 is the box itself, so the arrows go round through it.
      const next = active + (event.key === "ArrowDown" ? 1 : -1);
      const now = next >= count ? -1 : next < -1 ? count - 1 : next;
      setActive(now);
      document.getElementById(optionId(now))?.scrollIntoView({ block: "nearest" });
    }
    if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      document.getElementById(optionId(active))?.click();
    }
  };
  const option = (index: number, { name, lang, href, words }: FoundPlace & { words: string[] }, before?: ReactNode, after?: ReactNode) => (
    <a key={index} id={optionId(index)} role="option" aria-selected={active === index} tabIndex={-1} href={href} className={styles.option}>
      {before}
      <span lang={lang} className={styles.name}>
        <Marked text={name} words={words} />
      </span>
      {after}
    </a>
  );

  const said = !query ? "" : hasFailed ? t(store, "search.failed") : !search ? t(store, "search.loading") : t(store, count > 0 ? "search.count" : "search.none", { query, count: found.length });
  return (
    <>
      <a href={address} className={styles.open} data-part="button" data-look={look} aria-label={t(store, "search.label")} aria-haspopup="dialog" onClick={open}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m15.5 15.5 5 5" />
        </svg>
        {look === "box" ? <span>{t(store, "search.title")}</span> : null}
      </a>
      <dialog
        ref={dialog}
        className={styles.panel}
        data-part="panel"
        aria-label={t(store, "search.label")}
        onClose={() => {
          setIsOpen(false);
          setTyped("");
          setActive(-1);
        }}
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      >
        <form action={address} role="search" className={styles.inside}>
          <div className={styles.row}>
            <input
              name="q"
              type="text"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              autoFocus
              maxLength={LONGEST_QUERY}
              role="combobox"
              aria-label={t(store, "search.label")}
              aria-autocomplete="list"
              aria-expanded={count > 0}
              aria-controls={`${id}-list`}
              aria-activedescendant={active >= 0 ? optionId(active) : undefined}
              value={typed}
              onChange={(event) => {
                setTyped(event.currentTarget.value);
                setActive(-1);
              }}
              onKeyDown={onKeyDown}
            />
            <button type="button" aria-label={t(store, "search.close")} onClick={() => dialog.current?.close()}>
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <p role="status">{said}</p>
          {hasFailed ? (
            <button type="button" className={styles.text} onClick={retry}>
              {t(store, "search.retry")}
            </button>
          ) : null}
          <div id={`${id}-list`} role="listbox" aria-label={t(store, "search.title")} hidden={count === 0}>
            {shownProducts.length > 0 ? (
              <div role="group" aria-label={t(store, "search.products")}>
                {shownProducts.map(({ photo, sales, ...product }, index) =>
                  option(index, product, <span className={styles.photo}>{photo}</span>, <span className={styles.price}><SalePrice store={store} sales={sales} /></span>),
                )}
              </div>
            ) : null}
            {shownPlaces.length > 0 ? (
              <div role="group" aria-label={t(store, "search.others")}>
                {shownPlaces.map((place, index) => option(shownProducts.length + index, place))}
              </div>
            ) : null}
          </div>
          {found.length > 0 ? (
            <button type="submit" className={styles.text}>
              {t(store, "search.all")}
            </button>
          ) : null}
        </form>
      </dialog>
    </>
  );
}
