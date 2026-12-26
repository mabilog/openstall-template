"use client";

import { useId } from "react";
import type { Locale, SiteFile } from "@/builder/content/schemas";
import { storeLocales } from "@/builder/store/locales";
import { useEditorContext } from "../editor-context";
import { useDefinitions, useEditorText } from "../messages/use-editor-text";
import { missingTranslations } from "../state/translations";
import { changeSite } from "../state/site";
import { Dialog } from "./dialog";
import styles from "./screens.module.css";

/** The site with French on or off. English stays on, and the default falls back to it when French is off. */
export function withFrench(site: SiteFile, french: boolean, defaultLocale: Locale): SiteFile {
  const enabled: Locale[] = french ? ["en", "fr"] : ["en"];
  return { ...site, languages: { enabled, default: enabled.includes(defaultLocale) ? defaultLocale : "en" } };
}

/** French on or off, and the default language. */
export function LanguageSettings() {
  const t = useEditorText();
  const { content } = useEditorContext();
  const defaultId = useId();
  const { locales, defaultLocale } = storeLocales(content.site);
  return (
    <>
      <label>
        <input type="checkbox" checked={locales.includes("fr")} onChange={(event) => { const french = event.currentTarget.checked; changeSite((now) => withFrench(now, french, defaultLocale)); }} /> {t("languages.french")}
      </label>
      <label htmlFor={defaultId}>{t("languages.default")}</label>
      <select id={defaultId} value={defaultLocale} onChange={(event) => { const next = event.currentTarget.value as Locale; changeSite((now) => ({ ...now, languages: { enabled: locales, default: next } })); }}>
        {locales.map((code) => (
          <option key={code} value={code}>
            {t(`language.${code}`)}
          </option>
        ))}
      </select>
    </>
  );
}

/** Turns French on or off, sets the default language, and lists what a shown language still lacks. */
export function LanguagesScreen({ onClose, onOpen }: { onClose: () => void; onOpen: (pageId: string) => void }) {
  const t = useEditorText();
  const { content } = useEditorContext();
  const { locales } = storeLocales(content.site);
  const missing = missingTranslations(content, locales, t, useDefinitions());

  return (
    <Dialog title={t("languages.title")} onClose={onClose}>
      <div className={styles.screen}>
        <p className={styles.note}>{t("languages.intro")}</p>
        <LanguageSettings />

        <h3>{t("languages.missing.title")}</h3>
        {missing.length === 0 ? <p className={styles.note}>{t("languages.missing.none")}</p> : null}
        <ul className={styles.list}>
          {missing.map((item, index) => (
            <li key={`${item.language}-${item.place}-${index}`}>
              <span>{t("languages.missing.line", { language: t(`language.${item.language}`), place: item.place })}</span>{" "}
              {item.pageId ? (
                <button type="button" onClick={() => onOpen(item.pageId!)}>
                  {t("languages.missing.open")}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  );
}
