"use client";

import { useSyncExternalStore } from "react";
import { COUNTRY_KEY, CURRENCY_OF, type Country } from "./country";

const CHANGED = "openstall:country-changed";
const root = () => document.documentElement;
const isCountry = (value: unknown): value is Country => typeof value === "string" && value in CURRENCY_OF;

/** Another tab changed the country, or Back brought this page as it was before the change. */
function readAgain() {
  try {
    const saved = localStorage.getItem(COUNTRY_KEY);
    if (isCountry(saved)) root().dataset.country = saved;
  } catch {
    // Storage is blocked: this page keeps the country it shows.
  }
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(listener: () => void) {
  const isOurs = (event: StorageEvent) => event.key === COUNTRY_KEY && readAgain();
  window.addEventListener(CHANGED, listener);
  window.addEventListener("storage", isOurs);
  window.addEventListener("pageshow", readAgain);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener("storage", isOurs);
    window.removeEventListener("pageshow", readAgain);
  };
}

function setCountry(country: Country) {
  root().dataset.country = country;
  try {
    localStorage.setItem(COUNTRY_KEY, country);
  } catch {
    // Storage is blocked: the choice lasts as long as this page.
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** The shopper's country. While the page is still being prepared, and on the server, it is the store's default. */
export function useCountry(defaultCountry: Country) {
  const country = useSyncExternalStore(
    subscribe,
    () => {
      const shown = root().dataset.country;
      return isCountry(shown) ? shown : defaultCountry;
    },
    () => defaultCountry,
  );
  return { country, currency: CURRENCY_OF[country], setCountry };
}
