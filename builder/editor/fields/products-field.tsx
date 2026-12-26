"use client";

import { useState } from "react";
import { moved } from "@/builder/content/edit-products";
import type { ImageRef, ProductList } from "@/builder/content/schemas";
import { collectionPhoto, listedProducts } from "@/builder/store/collection";
import { imageUrl, localize } from "@/builder/store/store-data";
import { useEditorContext } from "../editor-context";
import { useEditorText } from "../messages/use-editor-text";
import { ChoiceField } from "./fields";
import styles from "./fields.module.css";
import { RowButtons } from "./list-fields";

/** A small photo beside a name, or its empty place. */
export function Thumb({ image }: { image: ImageRef | null | undefined }) {
  const { store } = useEditorContext();
  // eslint-disable-next-line @next/next/no-img-element -- a photo that is not saved has an address only this browser knows
  return <span className={styles.thumbnail}>{image ? <img src={imageUrl(store, image)} alt="" loading="lazy" /> : null}</span>;
}

type Entry = { id: string; name: string; photo: ImageRef | null | undefined; tag?: string };

/** Products or collections with their photo, found by name. */
function Picker({ label, entries, current, onPick }: { label: string; entries: Entry[]; current?: string; onPick: (id: string) => void }) {
  const t = useEditorText();
  const [search, setSearch] = useState("");
  const found = entries.filter(({ name }) => name.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <div className={styles.picker} role="group" aria-label={label}>
      <input type="search" aria-label={`${label}: ${t("link.search")}`} placeholder={t("link.search")} value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
      <ul>
        {found.map(({ id, name, photo, tag }) => (
          <li key={id}>
            <button type="button" aria-current={id === current || undefined} onClick={() => onPick(id)}>
              <Thumb image={photo} />
              {name}
              {tag ? ` (${tag})` : ""}
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className={styles.note}>
        {found.length === 0 ? t("add.none") : ""}
      </p>
    </div>
  );
}

/** A collection, or products chosen one by one. Only IDs are kept. */
export function ProductsField({ label, value, onChange }: { label: string; value: ProductList; onChange: (value: ProductList) => void }) {
  const t = useEditorText();
  const { content, store } = useEditorContext();
  const products: Entry[] = content.products.map(({ id, name, photos, status }) => ({ id, name: localize(store, name) || t("untitled"), photo: photos[0], tag: status === "draft" ? t("products.draft") : undefined }));
  const collections: Entry[] = content.collections.map((collection) => ({ id: collection.id, name: localize(store, collection.title) || t("untitled"), photo: collectionPhoto(content, collection) }));
  const chosen = value.from === "chosen" ? value.productIds : [];
  const set = (productIds: string[]) => onChange({ from: "chosen", productIds });
  const isGone = value.from === "collection" && !collections.some(({ id }) => id === value.collectionId);

  return (
    <div className={styles.stack}>
      <ChoiceField
        label={label}
        options={(["all", "collection", "chosen"] as const).map((from) => ({ label: t(`pick.${from}`), value: from }))}
        value={value.from}
        onChange={(from) => {
          if (from === value.from) return;
          // The products shown until now are a good start for a list of one's own.
          if (from === "chosen") set(listedProducts(store, value, 4).map(({ id }) => id));
          else if (from === "collection") onChange({ from, collectionId: collections[0]?.id ?? "none" });
          else onChange({ from: "all" });
        }}
      />
      {value.from === "collection" ? <Picker label={t("pick.collection")} entries={collections} current={value.collectionId} onPick={(collectionId) => onChange({ from: "collection", collectionId })} /> : null}
      {isGone ? <p className={styles.wrong}>{t("pick.collectionGone")}</p> : null}
      {value.from === "chosen" ? (
        <>
          <ul className={styles.chosen}>
            {chosen.map((id, index) => {
              const { name, photo, tag } = products.find((product) => product.id === id) ?? { name: t("collections.gone"), photo: null, tag: undefined };
              return (
                <li key={id}>
                  <Thumb image={photo} />
                  <span>
                    {name}
                    {tag ? ` (${tag})` : ""}
                  </span>
                  <RowButtons name={name} index={index} count={chosen.length} onMove={(step) => set(moved(chosen, index, step))} onRemove={() => set(chosen.filter((other) => other !== id))} />
                </li>
              );
            })}
          </ul>
          <Picker label={t("collections.addProduct")} entries={products.filter(({ id }) => !chosen.includes(id))} onPick={(id) => set([...chosen, id])} />
        </>
      ) : null}
      {listedProducts(store, value).length === 0 ? <p className={styles.wrong}>{t("pick.nothing")}</p> : null}
    </div>
  );
}
