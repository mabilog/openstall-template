import { COUNTRIES } from "@/builder/store/country";
import type { ItemRootProps } from "@/builder/store/item";
import { t, type StoreData } from "@/builder/store/store-data";
import { CountrySelect } from "./country-select";

export type CountrySwitcherProps = { root: ItemRootProps; store: StoreData };

/** The shopper's country, which decides the currency. It has nothing to do with the language. */
export function CountrySwitcher({ root, store }: CountrySwitcherProps) {
  return (
    <div {...root}>
      <CountrySelect label={t(store, "country.switch")} options={COUNTRIES.map((value) => ({ value, label: t(store, `country.${value}`) }))} defaultCountry={store.site.countries.default} />
    </div>
  );
}
