import type { ItemRootProps } from "@/builder/store/item";
import { otherLanguageHref, t, type StoreData } from "@/builder/store/store-data";
import styles from "./styles.module.css";

export type LanguageSwitcherProps = { root: ItemRootProps; store: StoreData; look: "names" | "codes" };

/** Each shown language, linking to the same page in that language. Hidden while only one language is shown. */
export function LanguageSwitcher({ root, store, look }: LanguageSwitcherProps) {
  const languages = store.site.languages.enabled;
  return (
    <nav {...root} className={styles.switcher} aria-label={t(store, "language.switch")} hidden={languages.length < 2}>
      <ul>
        {languages.map((locale) => (
          <li key={locale}>
            <a href={otherLanguageHref(store, locale)} hrefLang={locale} lang={locale} aria-current={locale === store.locale ? "page" : undefined}>
              {look === "codes" ? (
                <>
                  {locale.toUpperCase()} <span className="visually-hidden">{t(store, `language.${locale}`)}</span>
                </>
              ) : (
                t(store, `language.${locale}`)
              )}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
