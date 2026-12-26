import type { ItemRootProps } from "@/builder/store/item";
import { hrefFor, type StoreData } from "@/builder/store/store-data";
import { forClient } from "@/builder/store/text";
import { CountedLink } from "./counted-link";

export type CartLinkProps = { root: ItemRootProps; store: StoreData; look: "icon" | "word" | "both" };

export function CartLink({ root, store, look }: CartLinkProps) {
  return (
    <div {...root}>
      <CountedLink store={forClient(store, "cart")} href={hrefFor(store, { kind: "cart" })!} look={look} isCurrent={store.current.path === "cart"} />
    </div>
  );
}
