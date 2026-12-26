import type { ItemRootProps } from "@/builder/store/item";
import type { StoreData } from "@/builder/store/store-data";
import { forClient } from "@/builder/store/text";
import { ChosenSku } from "./chosen-sku";

export type ProductSkuProps = { root: ItemRootProps; store: StoreData };

export function ProductSku({ root, store }: ProductSkuProps) {
  return (
    <div {...root}>
      <ChosenSku store={forClient(store, "product")} />
    </div>
  );
}
