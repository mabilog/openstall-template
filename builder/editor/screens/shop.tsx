"use client";

import { useState } from "react";
import { copyProduct, moved, newCollection, newProduct } from "@/builder/content/edit-products";
import type { Collection, Localized, Product } from "@/builder/content/schemas";
import { formatMoney, priceRange, type Currency } from "@/builder/store/products";
import { hasText, imageUrl, localize } from "@/builder/store/store-data";
import { useEditorContext } from "../editor-context";
import { RowButtons } from "../fields/list-fields";
import { useEditorText } from "../messages/use-editor-text";
import { changeCollections, changeProducts, forgetTyping, useLinkPlaces } from "../state/shop";
import { CollectionForm } from "./collection-form";
import { Dialog } from "./dialog";
import { ProductForm } from "./product-form";
import styles from "./screens.module.css";
import shop from "./shop.module.css";

/** Moves the keyboard to what has just been opened. One function for all draws, so it runs only when the element appears. */
export const focusWhenShown = (element: HTMLElement | null) => element?.focus();

/** Products or collections: a list, and a form for the one that is opened. */
export function ShopScreen({ kind, onClose }: { kind: "products" | "collections"; onClose: () => void }) {
  const t = useEditorText();
  const { content } = useEditorContext();
  const [openId, setOpenId] = useState<string | null>(null);
  const product = kind === "products" ? content.products.find(({ id }) => id === openId) : undefined;
  const collection = kind === "collections" ? content.collections.find(({ id }) => id === openId) : undefined;
  const isOpen = product || collection;

  return (
    <Dialog title={t(kind)} onClose={onClose} wide>
      <div className={shop.head}>
        {isOpen ? (
          <button type="button" ref={focusWhenShown} onClick={() => setOpenId(null)}>
            {t("shop.back")}
          </button>
        ) : null}
      </div>
      {product ? <ProductForm key={product.id} product={product} onGone={() => setOpenId(null)} /> : null}
      {collection ? <CollectionForm key={collection.id} collection={collection} /> : null}
      {!isOpen && kind === "products" ? <ProductList onOpen={setOpenId} /> : null}
      {!isOpen && kind === "collections" ? <CollectionList onOpen={setOpenId} /> : null}
    </Dialog>
  );
}

const find = (search: string, name: Localized) => Object.values(name).some((text) => text.toLowerCase().includes(search.trim().toLowerCase()));

function AddForm({ label, onAdd }: { label: string; onAdd: (name: string) => void }) {
  const t = useEditorText();
  const [name, setName] = useState("");
  return (
    <form
      className={styles.row}
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) onAdd(name.trim());
      }}
    >
      <input aria-label={label} placeholder={label} value={name} maxLength={100} onChange={(event) => setName(event.currentTarget.value)} />
      <button className={styles.primary} disabled={!name.trim()}>
        {t("add")}
      </button>
    </form>
  );
}

function ProductList({ onOpen }: { onOpen: (id: string) => void }) {
  const t = useEditorText();
  const placesOf = useLinkPlaces();
  const { content, store, language } = useEditorContext();
  const [search, setSearch] = useState("");
  const { products, collections } = content;
  const nameOf = (product: Product) => localize(store, product.name) || t("untitled");
  const price = (product: Product, currency: Currency) => {
    const range = priceRange(product, currency);
    if (!range) return `${currency} –`;
    const [min, max] = [range.min, range.max].map((cents) => formatMoney(cents, currency, language));
    return `${currency} ${min === max ? min : `${min} – ${max}`}`;
  };
  const add = (product: Product) => {
    changeProducts((now) => [...now, product]);
    onOpen(product.id);
  };
  const copy = (product: Product) => {
    const name = Object.fromEntries(Object.entries(product.name).map(([code, text]) => [code, hasText(text) ? t("products.copyName", { name: text }) : text]));
    add(copyProduct(product, name, products));
  };
  const remove = (product: Product) => {
    const places = [
      ...collections.filter(({ productIds }) => productIds.includes(product.id)).map(({ title }) => t("products.inCollection", { name: localize(store, title) || t("untitled") })),
      ...placesOf(content, (link) => link.kind === "product" && link.productId === product.id),
    ];
    const question = [t("products.deleteConfirm", { name: nameOf(product) }), ...(places.length > 0 ? ["", t("shop.shownIn"), ...places.map((place) => `• ${place}`)] : [])].join("\n");
    if (!window.confirm(question)) return;
    forgetTyping(product);
    changeProducts((now) => now.filter(({ id }) => id !== product.id));
    if (collections.some(({ productIds }) => productIds.includes(product.id))) {
      changeCollections((now) => now.map((collection) => ({ ...collection, productIds: collection.productIds.filter((id) => id !== product.id) })));
    }
  };
  const shown = products.filter(({ name }) => find(search, name));

  return (
    <>
      <div className={shop.head}>
        <input type="search" aria-label={t("products.search")} placeholder={t("products.search")} value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
        <AddForm label={t("products.newName")} onAdd={(name) => add(newProduct(name, language, products))} />
      </div>
      {shown.length === 0 ? <p>{t(products.length === 0 ? "products.empty" : "add.none")}</p> : null}
      <ul className={styles.list}>
        {shown.map((product) => (
          <li key={product.id}>
            {/* eslint-disable-next-line @next/next/no-img-element -- the editor's own thumbnail */}
            {product.photos[0] ? <img className={shop.thumb} src={imageUrl(store, product.photos[0])} alt="" /> : <span className={shop.thumb} aria-hidden />}
            <span className={styles.grow}>
              <button type="button" aria-label={t("shop.edit", { name: nameOf(product) })} onClick={() => onOpen(product.id)}>
                {nameOf(product)}
              </button>
              <br />
              <span className={styles.note}>
                {price(product, "CAD")} · {price(product, "USD")}
              </span>
              <br />
              <span className={styles.note}>{collections.filter(({ productIds }) => productIds.includes(product.id)).map(({ title }) => localize(store, title)).join(", ")}</span>
            </span>
            <span className={styles.tag}>{t(`products.${product.status}`)}</span>
            {search.trim() ? null : <RowButtons name={nameOf(product)} index={products.indexOf(product)} count={products.length} onMove={(step) => changeProducts((now) => moved(now, products.indexOf(product), step))} />}
            <button type="button" aria-label={t("products.duplicateLabel", { name: nameOf(product) })} onClick={() => copy(product)}>
              {t("duplicate")}
            </button>
            <button type="button" aria-label={t("library.delete", { name: nameOf(product) })} onClick={() => remove(product)}>
              {t("delete")}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function CollectionList({ onOpen }: { onOpen: (id: string) => void }) {
  const t = useEditorText();
  const placesOf = useLinkPlaces();
  const { content, store, language } = useEditorContext();
  const { collections } = content;
  const nameOf = (collection: Collection) => localize(store, collection.title) || t("untitled");
  const remove = (collection: Collection) => {
    const places = placesOf(content, (link) => link.kind === "collection" && link.collectionId === collection.id);
    const question = [t("collections.deleteConfirm", { name: nameOf(collection) }), ...(places.length > 0 ? ["", t("shop.shownIn"), ...places.map((place) => `• ${place}`)] : [])].join("\n");
    if (window.confirm(question)) changeCollections((now) => now.filter(({ id }) => id !== collection.id));
  };
  return (
    <>
      <AddForm
        label={t("collections.newName")}
        onAdd={(title) => {
          const collection = newCollection(title, language, collections);
          changeCollections((now) => [...now, collection]);
          onOpen(collection.id);
        }}
      />
      {collections.length === 0 ? <p>{t("collections.empty")}</p> : null}
      <ul className={styles.list}>
        {collections.map((collection, index) => (
          <li key={collection.id}>
            <span className={styles.grow}>
              <button type="button" aria-label={t("shop.edit", { name: nameOf(collection) })} onClick={() => onOpen(collection.id)}>
                {nameOf(collection)}
              </button>
            </span>
            <span className={styles.note}>{t("collections.count", { count: collection.productIds.length })}</span>
            <RowButtons name={nameOf(collection)} index={index} count={collections.length} onMove={(step) => changeCollections((now) => moved(now, index, step))} />
            <button type="button" aria-label={t("library.delete", { name: nameOf(collection) })} onClick={() => remove(collection)}>
              {t("delete")}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
