"use client";

import { useState } from "react";
import { lostVariants, moved, newId, parsePrice, restoreProduct, withOptions, withPhotos, withStatus } from "@/builder/content/edit-products";
import type { ImageRef, Localized, Product } from "@/builder/content/schemas";
import { localize } from "@/builder/store/store-data";
import type { Currency, Variant } from "@/builder/store/products";
import { useEditorContext } from "../editor-context";
import { PriceBox } from "../fields/checked-box";
import { AddressField, ChoiceField, LocalizedField, RichTextField, SeoField } from "../fields/fields";
import fields from "../fields/fields.module.css";
import { PhotosField, RowButtons } from "../fields/list-fields";
import { useEditorText } from "../messages/use-editor-text";
import { changeCollections, changeProducts, forgetTyping, savedProducts, typingKey } from "../state/shop";
import { editor } from "../state/store";
import styles from "./screens.module.css";
import shop from "./shop.module.css";

type Change = (next: (now: Product) => Product) => void;
type Option = Product["options"][number];
const CURRENCIES: Currency[] = ["CAD", "USD"];

export function ProductForm({ product, onGone }: { product: Product; onGone: () => void }) {
  const t = useEditorText();
  const { content, store, language } = useEditorContext();
  // Counts how often the product was put back, so that boxes with half-typed text start again.
  const [round, setRound] = useState(0);
  const change: Change = (next) => changeProducts((now) => now.map((entry) => (entry.id === product.id ? next(entry) : entry)));
  const set = (part: Partial<Product>) => change((now) => ({ ...now, ...part }));
  const saved = savedProducts();
  const isNew = !saved.some(({ id }) => id === product.id);
  const discard = () => {
    if (!window.confirm(t("discard.confirm", { name: localize(store, product.name) || t("untitled") }))) return;
    forgetTyping(product);
    changeProducts((now) => restoreProduct(saved, now, product.id));
    if (isNew) return onGone();
    setRound(round + 1);
  };

  return (
    <div className={shop.withPreview}>
    <div key={round} className={shop.form}>
      <div className={styles.row}>
        <button type="button" onClick={discard}>
          {t("products.discard")}
        </button>
      </div>
      <LocalizedField label={t("field.name")} value={product.name} onChange={(name) => set({ name })} />
      <LocalizedField label={t("field.summary")} value={product.summary} onChange={(summary) => set({ summary })} />
      <RichTextField label={t("field.description")} value={product.description} onChange={(description) => set({ description })} />
      <LocalizedField label={t("field.badge")} value={product.badge ?? {}} onChange={(badge) => set({ badge: Object.values(badge).some((text) => text.trim()) ? badge : null })} />
      <ChoiceField
        label={t("products.status")}
        options={[{ label: t("products.active"), value: "active" }, { label: t("products.draft"), value: "draft" }]}
        value={product.status}
        onChange={(status) => change((now) => withStatus(now, status as Product["status"]))}
      />

      <section className={shop.section} aria-label={t("products.photos")}>
        <h3>{t("products.photos")}</h3>
        <PhotosField value={product.photos} onChange={(next: (now: ImageRef[]) => ImageRef[]) => change((now) => withPhotos(now, next(now.photos)))} />
      </section>

      <Options product={product} change={change} />
      <Prices product={product} change={change} />

      <section className={shop.section} aria-label={t("products.details")}>
        <h3>{t("products.details")}</h3>
        <p className={styles.note}>{t("products.detailsHelp")}</p>
        {product.details.map((detail, index) => {
          const setDetail = (part: { title?: Localized; body?: Localized }) => change((now) => ({ ...now, details: now.details.map((entry) => (entry.id === detail.id ? { ...entry, ...part } : entry)) }));
          return (
            <div key={detail.id} className={fields.row}>
              <div className={fields.stack}>
                <LocalizedField label={t("field.title")} value={detail.title} onChange={(title) => setDetail({ title })} />
                <RichTextField label={t("field.body")} value={detail.body} onChange={(body) => setDetail({ body })} />
              </div>
              <RowButtons
                name={localize(store, detail.title) || t("untitled")}
                index={index}
                count={product.details.length}
                onMove={(step) => change((now) => ({ ...now, details: moved(now.details, index, step) }))}
                onRemove={() => change((now) => ({ ...now, details: now.details.filter(({ id }) => id !== detail.id) }))}
              />
            </div>
          );
        })}
        <div className={styles.row}>
          <button type="button" onClick={() => change((now) => ({ ...now, details: [...now.details, { id: newId("detail"), title: {}, body: {} }] }))}>
            {t("products.addDetail")}
          </button>
        </div>
      </section>

      <section className={shop.section} aria-label={t("collections")}>
        <h3>{t("collections")}</h3>
        {content.collections.length === 0 ? <p className={styles.note}>{t("collections.empty")}</p> : null}
        {content.collections.map((collection) => (
          <label key={collection.id}>
            <input
              type="checkbox"
              checked={collection.productIds.includes(product.id)}
              onChange={(event) => {
                const isIn = event.currentTarget.checked;
                changeCollections((now) =>
                  now.map((entry) => {
                    if (entry.id !== collection.id) return entry;
                    const others = entry.productIds.filter((id) => id !== product.id);
                    return { ...entry, productIds: isIn ? [...others, product.id] : others };
                  }),
                );
              }}
            />{" "}
            {localize(store, collection.title) || t("untitled")}
          </label>
        ))}
      </section>

      <section className={shop.section} aria-label={t("field.seo")}>
        <h3>{t("field.seo")}</h3>
        <AddressField folder="products" value={product.slug} others={content.products.filter(({ id }) => id !== product.id)} onChange={(slug) => set({ slug })} />
        <SeoField value={product.seo} onChange={(seo) => set({ seo })} />
      </section>
    </div>
    {/* The product's page with the draft in it, which follows what is typed. */}
    <iframe className={shop.preview} title={t("products.preview")} src={`/editor/preview?page=template:product&product=${product.id}&lang=${language}`} />
    </div>
  );
}

function useVariantName(product: Product): (variant: Variant) => string {
  const t = useEditorText();
  const { store } = useEditorContext();
  return ({ choice }) =>
    product.options.map(({ id, values }) => localize(store, values.find((value) => value.id === choice[id])?.label) || t("untitled")).join(" / ") || t("products.oneVariant");
}

function Options({ product, change }: { product: Product; change: Change }) {
  const t = useEditorText();
  const { store } = useEditorContext();
  const variantName = useVariantName(product);
  /** Asks first when variants, and so their prices, would go. */
  const setOptions = (next: (now: Option[]) => Option[]) => {
    const lost = lostVariants(product, withOptions(product, next(product.options)));
    if (lost.length > 0 && !window.confirm([t("products.lostVariants"), ...lost.map((variant) => `• ${variantName(variant)}`)].join("\n"))) return;
    // What was typed wrongly for a variant that goes must not hold back Save.
    lost.forEach(({ id }) => ["CAD", "USD"].forEach((currency) => ["price", "compareAt"].forEach((kind) => editor.setUnfinished(typingKey(product, `${id} ${kind} ${currency}`), null))));
    change((now) => withOptions(now, next(now.options)));
  };
  const setOption = (id: string, next: (option: Option) => Option) => setOptions((now) => now.map((option) => (option.id === id ? next(option) : option)));
  const newValue = () => ({ id: newId("value"), label: {} });

  return (
    <section className={shop.section} aria-label={t("products.options")}>
      <h3>{t("products.options")}</h3>
      <p className={styles.note}>{t("products.optionsHelp")}</p>
      {product.options.map((option, index) => (
        <div key={option.id} className={fields.row}>
          <div className={fields.stack}>
            <LocalizedField label={t("products.optionName")} value={option.name} onChange={(name) => setOption(option.id, (now) => ({ ...now, name }))} />
            <div className={shop.values}>
              {option.values.map((value, at) => (
                <div key={value.id} className={fields.row}>
                  <LocalizedField
                    label={t("products.value", { number: at + 1 })}
                    value={value.label}
                    onChange={(label) => setOption(option.id, (now) => ({ ...now, values: now.values.map((entry) => (entry.id === value.id ? { ...entry, label } : entry)) }))}
                  />
                  <RowButtons
                    name={localize(store, value.label) || t("products.value", { number: at + 1 })}
                    index={at}
                    count={option.values.length}
                    onMove={(step) => setOption(option.id, (now) => ({ ...now, values: moved(now.values, at, step) }))}
                    // An option without values would leave nothing to buy; the option itself can go.
                    onRemove={option.values.length > 1 ? () => setOption(option.id, (now) => ({ ...now, values: now.values.filter(({ id }) => id !== value.id) })) : undefined}
                  />
                </div>
              ))}
              <span>
                <button type="button" onClick={() => setOption(option.id, (now) => ({ ...now, values: [...now.values, newValue()] }))}>
                  {t("products.addValue")}
                </button>
              </span>
            </div>
          </div>
          <RowButtons
            name={localize(store, option.name) || t("untitled")}
            index={index}
            count={product.options.length}
            onMove={(step) => setOptions((now) => moved(now, index, step))}
            onRemove={() => setOptions((now) => now.filter(({ id }) => id !== option.id))}
          />
        </div>
      ))}
      {product.options.length < 2 ? (
        <div className={styles.row}>
          <button type="button" onClick={() => { const option = { id: newId("option"), name: {}, values: [newValue()] }; setOptions((now) => [...now, option]); }}>
            {t("products.addOption")}
          </button>
        </div>
      ) : null}
    </section>
  );
}

function Prices({ product, change }: { product: Product; change: Change }) {
  const t = useEditorText();
  const variantName = useVariantName(product);
  const [all, setAll] = useState({ CAD: "", USD: "" });
  // Counts the uses of "same price for all", so that every box shows its new price.
  const [round, setRound] = useState(0);
  const setVariant = (id: string, next: (now: Variant) => Variant) => change((now) => ({ ...now, variants: now.variants.map((variant) => (variant.id === id ? next(variant) : variant)) }));
  // A choice of photo per variant makes sense from two photos on.
  const hasPhotos = product.photos.length > 1 && product.variants.length > 1;
  const typed = CURRENCIES.map((currency) => ({ currency, cents: parsePrice(all[currency]) }));
  const isUsable = typed.every(({ cents }) => cents !== undefined) && typed.some(({ cents }) => cents !== null);
  const applyAll = () => {
    const price = Object.fromEntries(typed.flatMap(({ currency, cents }) => (typeof cents === "number" ? [[currency, cents]] : [])));
    for (const { id } of product.variants) for (const currency of Object.keys(price)) editor.setUnfinished(typingKey(product, `${id} price ${currency}`), null);
    change((now) => ({ ...now, variants: now.variants.map((variant) => ({ ...variant, price: { ...variant.price, ...price } })) }));
    setAll({ CAD: "", USD: "" });
    setRound(round + 1);
  };
  const warnings = (variant: Variant) => [
    ...(variant.price.CAD === null ? [t("products.notInCanada")] : []),
    ...(variant.price.USD === null ? [t("products.notInUsa")] : []),
    ...CURRENCIES.flatMap((currency) => {
      const [price, before] = [variant.price[currency], variant.compareAt[currency]];
      return price !== null && before !== null && before <= price ? [t("products.compareLow", { currency })] : [];
    }),
  ];

  return (
    <section className={shop.section} aria-label={t("products.prices")}>
      <h3>{t("products.prices")}</h3>
      {product.variants.length > 1 ? (
        <form
          className={styles.row}
          onSubmit={(event) => {
            event.preventDefault();
            if (isUsable) applyAll();
          }}
        >
          <span>{t("products.sameForAll")}</span>
          {typed.map(({ currency, cents }) => (
            <input
              key={currency}
              size={8}
              inputMode="decimal"
              aria-label={`${t("products.sameForAll")} ${currency}`}
              placeholder={currency}
              value={all[currency]}
              aria-invalid={cents === undefined}
              onChange={(event) => setAll({ ...all, [currency]: event.currentTarget.value })}
            />
          ))}
          <button disabled={!isUsable}>{t("products.apply")}</button>
        </form>
      ) : null}
      <div className={shop.scroll}>
        <table className={shop.table}>
          <thead>
            <tr>
              <th scope="col">{t("products.variant")}</th>
              {CURRENCIES.map((currency) => [
                <th key={currency} scope="col">{t("products.price", { currency })}</th>,
                <th key={`${currency} before`} scope="col">{t("products.compareAt", { currency })}</th>,
              ])}
              <th scope="col">{t("products.sku")}</th>
              {hasPhotos ? <th scope="col">{t("file.photo")}</th> : null}
              <th scope="col">{t("products.available")}</th>
            </tr>
          </thead>
          <tbody>
            {product.variants.map((variant) => {
              const name = variantName(variant);
              const price = (kind: "price" | "compareAt", currency: Currency) => (
                <PriceBox
                  key={`${round} ${kind} ${currency}`}
                  isLabelHidden
                  screen={t("products")}
                  label={t("products.cell", { variant: name, column: t(`products.${kind}`, { currency }) })}
                  field={typingKey(product, `${variant.id} ${kind} ${currency}`)}
                  itemId={variant.id}
                  value={variant[kind][currency]}
                  onChange={(cents) => setVariant(variant.id, (now) => ({ ...now, [kind]: { ...now[kind], [currency]: cents } }))}
                />
              );
              return (
                <tr key={variant.id}>
                  <th scope="row">
                    {name}
                    {warnings(variant).map((warning) => (
                      <p key={warning} className={styles.wrong}>
                        {warning}
                      </p>
                    ))}
                  </th>
                  {CURRENCIES.map((currency) => [<td key={currency}>{price("price", currency)}</td>, <td key={`${currency} before`}>{price("compareAt", currency)}</td>])}
                  <td>
                    <input aria-label={t("products.cell", { variant: name, column: t("products.sku") })} value={variant.sku} maxLength={60} onChange={(event) => { const sku = event.currentTarget.value; setVariant(variant.id, (now) => ({ ...now, sku })); }} />
                  </td>
                  {hasPhotos ? (
                    <td>
                      <select aria-label={t("products.cell", { variant: name, column: t("file.photo") })} value={product.photos.some(({ src }) => src === variant.photo) ? variant.photo : ""} onChange={(event) => { const photo = event.currentTarget.value || undefined; setVariant(variant.id, (now) => ({ ...now, photo })); }}>
                        <option value="">{t("products.anyPhoto")}</option>
                        {product.photos.map(({ src }, index) => (
                          <option key={src} value={src}>
                            {t("photos.one", { number: index + 1 })}
                          </option>
                        ))}
                      </select>
                    </td>
                  ) : null}
                  <td>
                    <input type="checkbox" aria-label={t("products.cell", { variant: name, column: t("products.available") })} checked={variant.available} onChange={(event) => { const available = event.currentTarget.checked; setVariant(variant.id, (now) => ({ ...now, available })); }} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
