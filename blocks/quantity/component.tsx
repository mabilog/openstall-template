import type { ItemRootProps } from "@/builder/store/item";
import type { StoreData } from "@/builder/store/store-data";
import { forClient } from "@/builder/store/text";
import { ChosenQuantity } from "./chosen-quantity";

export type QuantityProps = { root: ItemRootProps; store: StoreData };

export function Quantity({ root, store }: QuantityProps) {
  return (
    <div {...root}>
      <ChosenQuantity store={forClient(store, "product")} />
    </div>
  );
}
