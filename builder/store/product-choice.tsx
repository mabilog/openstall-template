"use client";

import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from "react";
import { findVariant, type Variant } from "./products";

/** An option in the shopper's language. */
export type ShownOption = { id: string; name: string; lang?: string; values: { id: string; label: string; lang?: string }[] };
type Choice = Record<string, string>;

type ProductChoiceValue = {
  productId: string;
  options: ShownOption[];
  variants: Variant[];
  choice: Choice;
  /** null when no variant has this choice. */
  variant: Variant | null;
  choose: (optionId: string, valueId: string) => void;
  quantity: number;
  setQuantity: (quantity: number) => void;
};

const Context = createContext<ProductChoiceValue | null>(null);

/** What the shopper has picked on a product page. null outside one. */
export const useProductChoice = () => useContext(Context);

const onBack = (listener: () => void) => {
  window.addEventListener("popstate", listener);
  return () => window.removeEventListener("popstate", listener);
};

/**
 * Holds the choice for the blocks inside. `firstId` is the variant in the page as it arrives. The one in the address,
 * ?variant=, is read afterwards, so the page itself can be made in advance.
 */
export function ProductChoice({ productId, options, variants, firstId, children }: { productId: string; options: ShownOption[]; variants: Variant[]; firstId: string | undefined; children: ReactNode }) {
  const asked = useSyncExternalStore(onBack, () => new URLSearchParams(location.search).get("variant"), () => null);
  const [picked, setPicked] = useState<Choice | null>(null);
  const [quantity, setQuantity] = useState(1);
  const start = variants.find(({ id }) => id === asked) ?? variants.find(({ id }) => id === firstId) ?? variants[0];
  const choice = picked ?? start?.choice ?? {};
  const pick = (wanted: Choice) => findVariant({ options, variants }, wanted);
  const choose = (optionId: string, valueId: string) => {
    const next = { ...choice, [optionId]: valueId };
    setPicked(next);
    const variant = pick(next);
    if (!variant) return;
    const address = new URL(location.href);
    address.searchParams.set("variant", variant.id);
    history.replaceState(history.state, "", address);
  };
  return <Context value={{ productId, options, variants, choice, variant: pick(choice), choose, quantity, setQuantity }}>{children}</Context>;
}
