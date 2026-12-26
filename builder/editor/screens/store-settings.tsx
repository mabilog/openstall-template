"use client";

import { useState } from "react";
import { redirectProblem } from "@/builder/content/check";
import { schemas, type SiteFile } from "@/builder/content/schemas";
import { COUNTRIES, CURRENCY_OF, type Country } from "@/builder/store/country";
import type { Currency } from "@/builder/store/products";
import { useEditorContext } from "../editor-context";
import { CheckedBox, PriceBox } from "../fields/checked-box";
import { ChoiceField } from "../fields/fields";
import fields from "../fields/fields.module.css";
import { LinkField } from "../fields/link-field";
import { useEditorText } from "../messages/use-editor-text";
import { changeSite } from "../state/site";
import { Dialog } from "./dialog";
import { LanguageSettings } from "./languages";
import styles from "./screens.module.css";
import shop from "./shop.module.css";

const { name: nameSchema, email: emailSchema } = schemas.site.shape;
const CURRENCIES: Currency[] = ["CAD", "USD"];

export function StoreSettingsScreen({ onClose }: { onClose: () => void }) {
  const t = useEditorText();
  const { site } = useEditorContext().content;
  const set = (part: Partial<SiteFile>) => changeSite((now) => ({ ...now, ...part }));
  const setShipping = (currency: Currency, part: Partial<SiteFile["shipping"]["CAD"]>) =>
    changeSite((now) => ({ ...now, shipping: { ...now.shipping, [currency]: { ...now.shipping[currency], ...part } } }));
  const screen = t("site");

  return (
    <Dialog title={screen} onClose={onClose} wide>
      <div className={shop.form}>
        <CheckedBox label={t("site.name")} field="site name" screen={screen} wrong={t("site.nameWrong")} text={site.name} read={(text) => nameSchema.safeParse(text.trim()).data} onChange={(name) => set({ name })} />
        <CheckedBox label={t("site.email")} field="site email" screen={screen} inputMode="email" help={t("site.emailHelp")} wrong={t("site.emailWrong")} text={site.email} read={(text) => emailSchema.safeParse(text.trim()).data} onChange={(email) => set({ email })} />

        <section className={shop.section} aria-label={t("languages.title")}>
          <h3>{t("languages.title")}</h3>
          <LanguageSettings />
        </section>

        <section className={shop.section} aria-label={t("site.country")}>
          <h3>{t("site.country")}</h3>
          <ChoiceField
            label={t("site.countryDefault")}
            options={COUNTRIES.map((value) => ({ value, label: t("site.countryName", { country: t(`country.${value}`), currency: CURRENCY_OF[value] }) }))}
            value={site.countries.default}
            onChange={(value) => set({ countries: { default: value as Country } })}
          />
          <p className={styles.note}>{t("site.countryHelp")}</p>
        </section>

        <section className={shop.section} aria-label={t("site.shipping")}>
          <h3>{t("site.shipping")}</h3>
          <div className={styles.columns}>
            {CURRENCIES.map((currency) => {
              const { flat, freeFrom } = site.shipping[currency];
              return (
                <div key={currency} className={shop.form}>
                  <PriceBox label={t("site.flat", { currency })} field={`site flat ${currency}`} screen={screen} help={t("site.flatHelp")} value={flat} onChange={(cents) => setShipping(currency, { flat: cents ?? 0 })} />
                  <PriceBox label={t("site.freeFrom", { currency })} field={`site free ${currency}`} screen={screen} help={t("site.freeHelp")} value={freeFrom} onChange={(cents) => setShipping(currency, { freeFrom: cents })} />
                </div>
              );
            })}
          </div>
        </section>

        <Redirects redirects={site.redirects} />
      </div>
    </Dialog>
  );
}

function Redirects({ redirects }: { redirects: SiteFile["redirects"] }) {
  const t = useEditorText();
  const { content } = useEditorContext();
  const [typed, setTyped] = useState("");
  // People paste whole addresses, or leave the first slash.
  const from = typed.trim().replace(/^\/+/, "");
  const problem = from ? redirectProblem(content, from) : null;
  const change = (next: (now: SiteFile["redirects"]) => SiteFile["redirects"]) => changeSite((now) => ({ ...now, redirects: next(now.redirects) }));

  return (
    <section className={shop.section} aria-label={t("site.redirects")}>
      <h3>{t("site.redirects")}</h3>
      <p className={styles.note}>{t("site.redirectsHelp")}</p>
      {redirects.map((redirect) => (
        <div key={redirect.from} className={fields.row}>
          <LinkField label={t("site.redirectFrom", { address: `/${redirect.from}` })} value={redirect.to} onChange={(to) => change((now) => now.map((entry) => (entry.from === redirect.from ? { ...entry, to } : entry)))} />
          <button type="button" aria-label={t("row.remove", { name: `/${redirect.from}` })} onClick={() => change((now) => now.filter((entry) => entry.from !== redirect.from))}>
            {t("photo.remove")}
          </button>
        </div>
      ))}
      <form
        className={styles.row}
        onSubmit={(event) => {
          event.preventDefault();
          if (!from || problem) return;
          change((now) => [...now, { from, to: { kind: "page", pageId: "home" } }]);
          setTyped("");
        }}
      >
        <input aria-label={t("site.oldAddress")} placeholder={t("site.oldAddress")} value={typed} aria-invalid={Boolean(problem)} onChange={(event) => setTyped(event.currentTarget.value)} />
        <button disabled={!from || Boolean(problem)}>{t("site.addRedirect")}</button>
      </form>
      <p role="status" className={styles.wrong}>
        {problem ? t(({ wrong: "page.addressWrong", reserved: "page.addressReserved", page: "page.addressTaken", twice: "site.redirectTaken" } as const)[problem]) : ""}
      </p>
    </section>
  );
}
