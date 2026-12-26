"use client";

import type { Country } from "@/builder/store/country";
import { useCountry } from "@/builder/store/use-country";
import { useReady } from "@/builder/store/use-ready";
import styles from "./styles.module.css";

export function CountrySelect({ label, options, defaultCountry }: { label: string; options: { value: Country; label: string }[]; defaultCountry: Country }) {
  const { country, setCountry } = useCountry(defaultCountry);
  // Until the browser knows the country, the menu would name the wrong one. Without JavaScript it could do nothing.
  const isReady = useReady();
  return (
    <select className={styles.select} data-part="menu" aria-label={label} data-ready={isReady || undefined} value={country} onChange={(event) => setCountry(event.currentTarget.value as Country)}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
