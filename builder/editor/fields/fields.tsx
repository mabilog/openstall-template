"use client";

import { AutoField } from "@puckeditor/core";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { FIXED_PAGES, RESERVED_SLUGS } from "@/builder/content/files";
import { SLUG_PATTERN, type ImageRef, type Locale, type Localized, type Locks, type PageFile } from "@/builder/content/schemas";
import type { Setting } from "@/builder/store/item-definition";
import { hasText, imageUrl, localize, shownLanguage } from "@/builder/store/store-data";
import { useEditorContext } from "../editor-context";
import { useEditorText } from "../messages/use-editor-text";
import { PhotoError, preparePhoto } from "../photo";
import { PhotoLibrary } from "../screens/photo-library";
import { editor } from "../state/store";
import styles from "./fields.module.css";

type FieldProps<Value> = { label: string; value: Value; onChange: (value: Value) => void };

type LocalizedProps = { label: string; value: Localized | undefined; onChange: (value: Localized) => void };

/** Says when a language has no text yet, and which text shoppers see instead. */
function MissingHint({ value, language }: { value: Localized | undefined; language: Locale }) {
  const t = useEditorText();
  const { store } = useEditorContext();
  const inLanguage = { defaultLocale: store.defaultLocale, locale: language };
  if (hasText(value?.[language]) || !shownLanguage(inLanguage, value)) return null;
  const fallback = localize(inLanguage, value).replace(/<[^>]*>/g, " ").trim();
  return (
    <p className={styles.missing}>
      {t("translation.missing")}. {t("translation.default", { text: fallback })}
    </p>
  );
}

/** One control for each language that is on. `name` is the whole name, for screen readers; `short` is what stands above the box. */
function EachLanguage({ label, children }: { label: string; children: (language: Locale, name: string, short: string) => ReactNode }) {
  const t = useEditorText();
  const { languages } = useEditorContext();
  if (languages.length < 2) return <div className={styles.stack}>{children(languages[0]!, label, label)}</div>;
  return (
    <div className={styles.stack}>
      <span className={styles.boxLabel} aria-hidden>
        {label}
      </span>
      <div className={styles.languages}>
        {languages.map((language) => {
          const short = t(`language.${language}`);
          return <div key={language}>{children(language, t("field.inLanguage", { label, language: short }), short)}</div>;
        })}
      </div>
    </div>
  );
}

export function LocalizedField({ label, value, onChange }: LocalizedProps) {
  return (
    <EachLanguage label={label}>
      {(language, name, short) => (
        <>
          <label>
            {short}
            <input aria-label={name} lang={language} value={value?.[language] ?? ""} onChange={(event) => onChange({ ...value, [language]: event.currentTarget.value })} />
          </label>
          <MissingHint value={value} language={language} />
        </>
      )}
    </EachLanguage>
  );
}

/** Only what the content format allows. */
const richText = {
  type: "richtext" as const,
  options: {
    blockquote: false as const,
    code: false as const,
    codeBlock: false as const,
    heading: { levels: [3, 4] as (3 | 4)[] },
    horizontalRule: false as const,
    strike: false as const,
    textAlign: false as const,
    underline: false as const,
  },
};

export function RichTextField({ label, value, onChange }: LocalizedProps) {
  // The boxes share this, so that one never puts back an old text of the other.
  const latest = useRef({ value, onChange });
  useLayoutEffect(() => {
    latest.current = { value, onChange };
  });
  const change = useCallback((language: Locale, html: string) => {
    const next = { ...latest.current.value, [language]: html };
    latest.current.value = next;
    latest.current.onChange(next);
  }, []);
  return (
    <EachLanguage label={label}>
      {(language, name, short) => (
        <>
          <RichTextBox name={name} short={short} language={language} text={value?.[language] ?? ""} onChange={change} />
          <MissingHint value={value} language={language} />
        </>
      )}
    </EachLanguage>
  );
}

function RichTextBox({ name, short, language, text, onChange }: { name: string; short: string; language: Locale; text: string; onChange: (language: Locale, html: string) => void }) {
  // Puck sends the last typed text again whenever this function changes, so a new one on every draw can loop.
  const change = useCallback((html: string) => onChange(language, html), [language, onChange]);
  // Puck leaves the box it draws, a moment later, without a name for screen readers.
  const area = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const setName = () => area.current?.querySelectorAll('[role="textbox"]').forEach((element) => element.getAttribute("aria-label") !== name && element.setAttribute("aria-label", name));
    setName();
    const observer = new MutationObserver(setName);
    observer.observe(area.current!, { subtree: true, childList: true });
    return () => observer.disconnect();
  }, [name]);
  return (
    <div ref={area} className={styles.stack} lang={language}>
      {/* Puck draws no label for this kind of field. The box itself is named above. */}
      <span className={styles.boxLabel} aria-hidden>
        {short}
      </span>
      <AutoField field={{ ...richText, label: name }} value={text} onChange={change} />
    </div>
  );
}

type Choice = Extract<Setting<string>, { type: "radio" | "select" }>;

/** `follow` names the choice that goes back to "not set". */
export function ChoiceField({ label, options, value, onChange, follow }: FieldProps<string | number | undefined> & Pick<Choice, "options"> & { follow?: string }) {
  const all = [...(follow ? [{ label: follow, value: undefined }] : []), ...options];
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.stack}>
        <div className={styles.choices}>
          {all.map((option) => (
            <label key={option.label}>
              <input type="radio" checked={value === option.value} onChange={() => onChange(option.value)} />
              {option.label}
            </label>
          ))}
        </div>
      </div>
    </fieldset>
  );
}

/** One choice out of many. The values may be numbers, which a <select> would turn into text. */
export function SelectField({ label, options, value, onChange }: FieldProps<string | number> & Pick<Choice, "options">) {
  return (
    <div className={styles.stack}>
      <label>
        {label}
        <select value={options.findIndex((option) => option.value === value)} onChange={(event) => onChange(options[Number(event.currentTarget.value)]!.value)}>
          {options.map((option, index) => (
            <option key={option.value} value={index}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

/** One of the menus made in the Menus screen. */
export function MenuField({ label, value, onChange }: FieldProps<string>) {
  const t = useEditorText();
  const { menus } = useEditorContext().content.site;
  return (
    <div className={styles.stack}>
      <label>
        {label}
        <select value={value} onChange={(event) => onChange(event.currentTarget.value)}>
          {menus.some(({ id }) => id === value) ? null : <option value={value}>{t("menus.gone")}</option>}
          {menus.map(({ id, name }) => (
            <option key={id} value={id}>
              {name || t("untitled")}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export function ImageField({ label, value, onChange }: FieldProps<ImageRef | null>) {
  const t = useEditorText();
  const { store } = useEditorContext();
  const [state, setState] = useState<"idle" | "working" | PhotoError["reason"]>("idle");
  const [isOver, setIsOver] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  // Preparing a photo takes a while. What was edited meanwhile must not be undone by an old copy.
  const latest = useRef({ value, onChange });
  useLayoutEffect(() => {
    latest.current = { value, onChange };
  });

  const add = async (file: File | undefined) => {
    if (!file) return;
    setState("working");
    try {
      const { photo, image } = await preparePhoto(file);
      editor.addPhoto(photo);
      const { value: now, onChange: change } = latest.current;
      change({ ...image, alt: now?.alt ?? {}, decorative: now?.decorative ?? false });
      setState("idle");
    } catch (error) {
      setState(error instanceof PhotoError ? error.reason : "broken");
    }
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setIsOver(false);
    void add(event.dataTransfer.files[0]);
  };
  const isDescribed = value && (value.decorative || value.alt.en?.trim() || value.alt.fr?.trim());

  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.stack}>
        <div
          className={styles.drop}
          data-over={isOver || undefined}
          onDragOver={(event) => {
            event.preventDefault();
            setIsOver(true);
          }}
          onDragLeave={() => setIsOver(false)}
          onDrop={drop}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- the editor's own thumbnail */}
          {value ? <img className={styles.thumb} src={imageUrl(store, value)} alt="" /> : null}
          <label>
            {t(value ? "photo.replace" : "photo.choose")}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                void add(event.currentTarget.files?.[0]);
                event.currentTarget.value = "";
              }}
            />
          </label>
          <span className={styles.note}>{t("photo.drop")}</span>
          <div className={styles.choices}>
            <button type="button" onClick={() => setIsLibraryOpen(true)}>
              {t("photo.library")}
            </button>
            {value ? (
              <button type="button" onClick={() => onChange(null)}>
                {t("photo.remove")}
              </button>
            ) : null}
          </div>
        </div>
        <p role="status" className={state === "idle" || state === "working" ? styles.note : styles.wrong}>
          {state === "idle" ? "" : t(`photo.${state}`)}
        </p>
        {value ? (
          <>
            {(["en", "fr"] as const).map((locale) => (
              <label key={locale}>
                {t(locale === "en" ? "photo.altEn" : "photo.altFr")}
                <input
                  value={value.alt[locale] ?? ""}
                  disabled={value.decorative}
                  onChange={(event) => onChange({ ...value, alt: { ...value.alt, [locale]: event.currentTarget.value } })}
                />
              </label>
            ))}
            <label className={styles.check}>
              <input type="checkbox" checked={value.decorative} onChange={(event) => onChange({ ...value, decorative: event.currentTarget.checked })} />
              {t("photo.decorative")}
            </label>
            {isDescribed ? null : <p className={styles.wrong}>{t("photo.altMissing")}</p>}
          </>
        ) : null}
      </div>
      {isLibraryOpen ? (
        <PhotoLibrary
          onClose={() => setIsLibraryOpen(false)}
          onUse={(image) => {
            onChange({ ...image, alt: image.alt.en || image.alt.fr ? image.alt : (value?.alt ?? {}) });
            setIsLibraryOpen(false);
          }}
        />
      ) : null}
    </fieldset>
  );
}

/** Keeps a wrong address to itself, and stores it only once it can be used. */
export function SlugField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const t = useEditorText();
  const { content, pageId } = useEditorContext();
  const [typed, setTyped] = useState(value);
  if (pageId === "home") return <p className={styles.note}>{t("page.addressHome")}</p>;
  const problem = slugProblem(typed, Object.values(content.pages), pageId);
  return (
    <div className={styles.stack}>
      <label>
        {t("page.address")}
        <input
          value={typed}
          aria-invalid={Boolean(problem)}
          onChange={(event) => {
            const slug = event.currentTarget.value;
            setTyped(slug);
            if (!slugProblem(slug, Object.values(content.pages), pageId)) onChange(slug);
          }}
        />
        <span className={problem ? styles.wrong : styles.note}>{t(problem ?? "page.addressHelp")}</span>
      </label>
    </div>
  );
}

/** The address of a product or collection, which stands in a folder of its own. */
export function AddressField({ folder, value, others, onChange }: { folder: "products" | "collections"; value: string; others: { slug: string }[]; onChange: (value: string) => void }) {
  const t = useEditorText();
  const id = useId();
  const [typed, setTyped] = useState(value);
  const problemOf = (slug: string) => (!SLUG_PATTERN.test(slug) ? ("page.addressWrong" as const) : others.some((other) => other.slug === slug) ? ("shop.addressTaken" as const) : null);
  const problem = problemOf(typed);
  return (
    <div className={styles.stack}>
      <label>
        {t("page.address")}
        <input
          value={typed}
          aria-invalid={Boolean(problem)}
          aria-describedby={id}
          onChange={(event) => {
            const slug = event.currentTarget.value;
            setTyped(slug);
            if (!problemOf(slug)) onChange(slug);
          }}
        />
      </label>
      <p id={id} role="status" className={problem ? styles.wrong : styles.note}>
        {problem ? t(problem) : t("shop.addressHelp", { address: `/${folder}/${value}` })}
      </p>
    </div>
  );
}

export function slugProblem(slug: string, pages: Pick<PageFile, "id" | "slug">[], ownId?: string) {
  if (!SLUG_PATTERN.test(slug)) return "page.addressWrong" as const;
  if (RESERVED_SLUGS.includes(slug)) return "page.addressReserved" as const;
  return pages.some((page) => page.slug === slug && page.id !== ownId) ? ("page.addressTaken" as const) : null;
}

export const isFixedPage = (id: string) => FIXED_PAGES.includes(id);

export function SeoField({ value, onChange }: { value: PageFile["seo"]; onChange: (value: PageFile["seo"]) => void }) {
  const t = useEditorText();
  return (
    <div className={styles.stack}>
      <LocalizedField label={t("page.searchTitle")} value={value.title} onChange={(title) => onChange({ ...value, title })} />
      <LocalizedField label={t("page.searchDescription")} value={value.description} onChange={(description) => onChange({ ...value, description })} />
      <ImageField label={t("page.socialImage")} value={value.image} onChange={(image) => onChange({ ...value, image })} />
    </div>
  );
}

/** For developers: what owners cannot change in this module. */
export function LocksField({ names, value = {}, onChange }: { names: { name: string; label: string }[]; value?: Locks; onChange: (value: Locks | undefined) => void }) {
  const t = useEditorText();
  const set = (locks: Locks) => {
    const isEmpty = !locks.position && !(locks.settings === true || locks.settings?.length);
    onChange(isEmpty ? undefined : { ...(locks.position && { position: true }), ...(locks.settings && locks.settings !== true && locks.settings.length === 0 ? {} : locks.settings && { settings: locks.settings }) });
  };
  const some = Array.isArray(value.settings) ? value.settings : [];
  return (
    <div className={styles.stack}>
      <label className={styles.check}>
        <input type="checkbox" checked={value.position ?? false} onChange={(event) => set({ ...value, position: event.currentTarget.checked || undefined })} />
        {t("locks.position")}
      </label>
      <label className={styles.check}>
        <input type="checkbox" checked={value.settings === true} onChange={(event) => set({ ...value, settings: event.currentTarget.checked || undefined })} />
        {t("locks.all")}
      </label>
      {value.settings === true ? null : (
        <fieldset className={styles.group}>
          <legend className={styles.legend}>{t("locks.some")}</legend>
          {names.map(({ name, label }) => (
            <label key={name} className={styles.check}>
              <input
                type="checkbox"
                checked={some.includes(name)}
                onChange={(event) => set({ ...value, settings: event.currentTarget.checked ? [...some, name] : some.filter((other) => other !== name) })}
              />
              {label}
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}
