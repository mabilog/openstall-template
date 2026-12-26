"use client";

import { useId } from "react";
import type { Country } from "@/builder/store/country";
import { useProductChoice } from "@/builder/store/product-choice";
import { findVariant, isBuyable } from "@/builder/store/products";
import { t, type ClientStore } from "@/builder/store/text";
import { useCountry } from "@/builder/store/use-country";
import styles from "./styles.module.css";

/** A group of buttons for each option. What cannot be bought is marked, and can still be picked to see why. */
export function Options({ store, defaultCountry }: { store: ClientStore; defaultCountry: Country }) {
  const id = useId();
  const product = useProductChoice();
  const { currency } = useCountry(defaultCountry);
  return product?.options.map((option) => (
    <fieldset key={option.id} className={styles.option} data-part="option">
      <legend lang={option.lang}>{option.name}</legend>
      {option.values.map((value) => {
        const variant = findVariant(product, { ...product.choice, [option.id]: value.id });
        const isGone = !variant || !isBuyable(variant, currency);
        return (
          <label key={value.id} data-gone={isGone || undefined}>
            <input type="radio" name={`${id} ${option.id}`} checked={product.choice[option.id] === value.id} onChange={() => product.choose(option.id, value.id)} />
            <span lang={value.lang}>{value.label}</span>
            {isGone ? <span className="visually-hidden"> ({t(store, "cart.unavailable")})</span> : null}
          </label>
        );
      })}
    </fieldset>
  ));
}
