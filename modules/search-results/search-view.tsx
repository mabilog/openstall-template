"use client";

import { useState, type ReactNode } from "react";
import type { Country } from "@/builder/store/country";
import type { FoundPlace } from "@/builder/store/search/places";
import { useSearch, type SearchSource } from "@/builder/store/search/use-search";
import { cleanQuery, LONGEST_QUERY, Marked } from "@/builder/store/search/words";
import { moveTo, SortedCards, useAddress, type Card } from "@/builder/store/sorted-cards";
import { t, type ClientStore } from "@/builder/store/text";
import { useReady } from "@/builder/store/use-ready";
import styles from "./styles.module.css";

const PER_PAGE = 24;

type Props = {
  store: ClientStore;
  defaultCountry: Country;
  address: string;
  source: SearchSource;
  /** In the editor: what is searched at first. */
  example?: string;
  products: Card[];
  places: FoundPlace[];
  /** Shown when nothing is found. */
  instead: ReactNode;
};

export function SearchView({ store, defaultCountry, address, source, example, products, places, instead }: Props) {
  const isReady = useReady();
  const here = useAddress(address);
  // In the editor the address is the editor's own, so what is typed there is kept here.
  const [inside, setInside] = useState<{ example?: string; query: string } | null>(null);
  const [typed, setTyped] = useState<string | null>(null);
  const local = inside && inside.example === example ? inside.query : (example ?? "");
  const query = cleanQuery(here ? (new URL(here, "http://store").searchParams.get("q") ?? "") : local);
  const { search, hasFailed, retry } = useSearch(source, query !== "");

  const found = query && search ? search(query) : [];
  const cards = found.flatMap(({ id }) => products.find((product) => `product:${product.id}` === id) ?? []);
  const others = found.flatMap(({ id, words }) => {
    const place = places.find((known) => known.id === id);
    return place ? [{ ...place, words }] : [];
  });
  const count = cards.length + others.length;
  const said = !query ? "" : hasFailed ? t(store, "search.failed") : !search ? t(store, "search.loading") : t(store, count > 0 ? "search.count" : "search.none", { query, count });

  return (
    <>
      <form
        action={address}
        role="search"
        className={styles.form}
        data-part="box"
        data-ready={isReady || undefined}
        onSubmit={(event) => {
          event.preventDefault();
          const next = cleanQuery(typed ?? query);
          setTyped(null);
          if (here === null) setInside({ example, query: next });
          else moveTo(`${address}?${new URLSearchParams({ q: next })}`);
        }}
      >
        <input name="q" type="text" inputMode="search" enterKeyHint="search" autoComplete="off" maxLength={LONGEST_QUERY} aria-label={t(store, "search.label")} value={typed ?? query} onChange={(event) => setTyped(event.currentTarget.value)} />
        <button type="submit">{t(store, "search.title")}</button>
      </form>
      <p role="status">{said}</p>
      {hasFailed ? (
        <button type="button" className={styles.retry} onClick={retry}>
          {t(store, "search.retry")}
        </button>
      ) : null}
      {cards.length > 0 ? (
        <SortedCards key={query} store={store} defaultCountry={defaultCountry} address={address} query={query} page={1} perPage={PER_PAGE} order="relevant" hasMenu={cards.length > 1} owners={cards.map(({ id }) => id)} cards={cards} />
      ) : null}
      {others.length > 0 ? (
        <div data-part="others" className={styles.others}>
          <h2>{t(store, "search.others")}</h2>
          <ul>
            {others.map(({ id, name, lang, href, words }) => (
              <li key={id}>
                <a href={href} lang={lang}>
                  <Marked text={name} words={words} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {query && search && count === 0 ? instead : null}
    </>
  );
}
