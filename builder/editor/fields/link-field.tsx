"use client";

import { useId, useRef, useState } from "react";
import { linkExists } from "@/builder/content/check";
import { LINK_URL_PATTERN, type LinkRef, type Localized } from "@/builder/content/schemas";
import { collectionPhoto } from "@/builder/store/collection";
import { localize } from "@/builder/store/store-data";
import { useEditorContext } from "../editor-context";
import { useEditorText, type MessageKey } from "../messages/use-editor-text";
import styles from "./fields.module.css";
import { Thumb } from "./products-field";

const KINDS: Record<LinkRef["kind"], MessageKey> = { page: "link.page", product: "link.product", collection: "link.collection", cart: "link.cart", url: "link.url" };

/** Where a link leads, in words: "Page: Shipping". */
export function useLinkName(): (link: LinkRef | null) => string {
  const t = useEditorText();
  const { content, store } = useEditorContext();
  return (link) => {
    if (!link) return t("link.none");
    if (!linkExists(content, link)) return t("link.gone");
    if (link.kind === "cart") return t("link.cart");
    const name =
      link.kind === "url" ? link.url
      : link.kind === "page" ? localize(store, content.pages[link.pageId]!.title)
      : link.kind === "product" ? localize(store, content.products.find(({ id }) => id === link.productId)!.name)
      : localize(store, content.collections.find(({ id }) => id === link.collectionId)!.title);
    return t("link.named", { kind: t(KINDS[link.kind]), name: name || t("untitled") });
  };
}

/** Picks where a link leads: something in the store, found by name, or a typed address. `onRemove` is left out when there must be one, and `only` when any kind will do. */
export function LinkField({ label, only, value, onChange, onRemove }: { label: string; only?: "collection" | "url"; value: LinkRef | null; onChange: (value: LinkRef) => void; onRemove?: () => void }) {
  const t = useEditorText();
  const nameOf = useLinkName();
  const { content } = useEditorContext();
  const helpId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [typed, setTyped] = useState<string | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const address = typed ?? (value?.kind === "url" ? value.url : "");
  const isWrong = address !== "" && !LINK_URL_PATTERN.test(address);
  const isGone = value !== null && !linkExists(content, value);

  const close = () => {
    setIsOpen(false);
    setSearch("");
    setTyped(null);
    opener.current?.focus();
  };
  const wanted = search.trim().toLowerCase();
  const found = (name: Localized) => Object.values(name).some((text) => text.toLowerCase().includes(wanted));
  const all: LinkRef[] = [
    ...Object.values(content.pages).filter(({ title }) => found(title)).map(({ id }) => ({ kind: "page" as const, pageId: id })),
    ...content.products.filter(({ name }) => found(name)).map(({ id }) => ({ kind: "product" as const, productId: id })),
    ...content.collections.filter(({ title }) => found(title)).map(({ id }) => ({ kind: "collection" as const, collectionId: id })),
    ...(t("link.cart").toLowerCase().includes(wanted) ? [{ kind: "cart" as const }] : []),
  ];
  const places = all.filter(({ kind }) => !only || kind === only);

  return (
    <fieldset
      className={styles.group}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !isOpen) return;
        // Closes this list, and not the window around it.
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
    >
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.stack}>
        <p className={isGone ? styles.wrong : styles.linkName}>{nameOf(value)}</p>
        <div className={styles.choices}>
          <button ref={opener} type="button" aria-expanded={isOpen} onClick={() => (isOpen ? close() : setIsOpen(true))}>
            {t("link.choose")}
          </button>
          {value && onRemove ? (
            <button type="button" onClick={onRemove}>
              {t("link.remove")}
            </button>
          ) : null}
        </div>
        {isOpen ? (
          <div className={styles.picker}>
            {only === "url" ? null : (
              <>
                <input type="search" autoFocus aria-label={t("link.search")} placeholder={t("link.search")} value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
                <ul>
                  {places.map((place) => (
                    <li key={JSON.stringify(place)}>
                      <button
                        type="button"
                        aria-current={JSON.stringify(place) === JSON.stringify(value) || undefined}
                        onClick={() => {
                          onChange(place);
                          close();
                        }}
                      >
                        {place.kind === "product" ? <Thumb image={content.products.find(({ id }) => id === place.productId)?.photos[0]} /> : null}
                        {place.kind === "collection" ? <Thumb image={collectionPhoto(content, content.collections.find(({ id }) => id === place.collectionId)!)} /> : null}
                        {nameOf(place)}
                      </button>
                    </li>
                  ))}
                </ul>
                <p role="status" className={styles.note}>
                  {places.length === 0 ? t("add.none") : ""}
                </p>
              </>
            )}
            {only === "collection" ? null : (
              <>
                <label>
                  {t(only === "url" ? "link.url" : "link.address")}
                  <input
                    autoFocus={only === "url"}
                    value={address}
                    aria-invalid={isWrong}
                    aria-describedby={helpId}
                    placeholder="https://"
                    onChange={(event) => {
                      const url = event.currentTarget.value.trim();
                      setTyped(url);
                      if (LINK_URL_PATTERN.test(url)) onChange({ kind: "url", url, ...(value?.kind === "url" && value.newTab && { newTab: true }) });
                    }}
                  />
                </label>
                <p id={helpId} role="status" className={isWrong ? styles.wrong : styles.note}>
                  {t(isWrong ? "link.addressWrong" : "link.addressHelp")}
                </p>
              </>
            )}
          </div>
        ) : null}
        {value?.kind === "url" && /^https:/i.test(value.url) ? (
          <label className={styles.check}>
            <input type="checkbox" checked={value.newTab ?? false} onChange={(event) => onChange({ kind: "url", url: value.url, ...(event.currentTarget.checked && { newTab: true }) })} />
            {t("link.newTab")}
          </label>
        ) : null}
      </div>
    </fieldset>
  );
}
