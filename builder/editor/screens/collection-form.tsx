"use client";

import { moved } from "@/builder/content/edit-products";
import type { Collection } from "@/builder/content/schemas";
import { localize } from "@/builder/store/store-data";
import { useEditorContext } from "../editor-context";
import { AddressField, ImageField, LocalizedField, RichTextField, SeoField } from "../fields/fields";
import { RowButtons } from "../fields/list-fields";
import { useEditorText } from "../messages/use-editor-text";
import { changeCollections } from "../state/shop";
import styles from "./screens.module.css";
import shop from "./shop.module.css";

export function CollectionForm({ collection }: { collection: Collection }) {
  const t = useEditorText();
  const { content, store } = useEditorContext();
  const change = (next: (now: Collection) => Collection) => changeCollections((now) => now.map((entry) => (entry.id === collection.id ? next(entry) : entry)));
  const set = (part: Partial<Collection>) => change((now) => ({ ...now, ...part }));
  const nameOf = (id: string) => {
    const product = content.products.find((entry) => entry.id === id);
    return product ? localize(store, product.name) || t("untitled") : t("collections.gone");
  };
  const others = content.products.filter(({ id }) => !collection.productIds.includes(id));

  return (
    <div className={shop.form}>
      <LocalizedField label={t("field.title")} value={collection.title} onChange={(title) => set({ title })} />
      <RichTextField label={t("field.description")} value={collection.description} onChange={(description) => set({ description })} />
      <ImageField label={t("file.photo")} value={collection.image} onChange={(image) => set({ image })} />
      <section className={shop.section} aria-label={t("products")}>
        <h3>{t("products")}</h3>
        <p className={styles.note}>{t("collections.order")}</p>
        <ul className={styles.list}>
          {collection.productIds.map((id, index) => (
            <li key={id}>
              <span className={styles.grow}>{nameOf(id)}</span>
              {content.products.find((entry) => entry.id === id)?.status === "draft" ? <span className={styles.tag}>{t("products.draft")}</span> : null}
              <RowButtons
                name={nameOf(id)}
                index={index}
                count={collection.productIds.length}
                onMove={(step) => change((now) => ({ ...now, productIds: moved(now.productIds, index, step) }))}
                onRemove={() => change((now) => ({ ...now, productIds: now.productIds.filter((other) => other !== id) }))}
              />
            </li>
          ))}
        </ul>
        {others.length > 0 ? (
          <label className={styles.field}>
            {t("collections.addProduct")}
            <select value="" onChange={(event) => set({ productIds: [...collection.productIds, event.currentTarget.value] })}>
              <option value="">{t("collections.choose")}</option>
              {others.map(({ id }) => (
                <option key={id} value={id}>
                  {nameOf(id)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </section>
      <section className={shop.section} aria-label={t("field.seo")}>
        <h3>{t("field.seo")}</h3>
        <AddressField folder="collections" value={collection.slug} others={content.collections.filter(({ id }) => id !== collection.id)} onChange={(slug) => set({ slug })} />
        <SeoField value={collection.seo} onChange={(seo) => set({ seo })} />
      </section>
    </div>
  );
}
