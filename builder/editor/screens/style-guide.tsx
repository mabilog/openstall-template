"use client";

import { Render, type Config } from "@puckeditor/core";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ICONS } from "@/blocks/icon/icons";
import { pageAt } from "@/builder/content/puck-data";
import { FONTS, type Content, type Item, type ThemeFile } from "@/builder/content/schemas";
import { moduleDefinitions } from "@/builder/store/definitions";
import { countryCss } from "@/builder/store/country";
import { FONT_FILES } from "@/builder/store/fonts";
import { resolveTextSize } from "@/builder/store/item";
import { pageFacts } from "@/builder/store/page-facts";
import { storeConfig } from "@/builder/store/render-config";
import { storeMetadata, type StoreData } from "@/builder/store/store-data";
import { fontFace, themeCss } from "@/builder/store/theme-css";
import { ContrastList } from "../fields/colour-field";
import { useDefinitions, useEditorLanguage, useEditorText, useLabel, type EditorText } from "../messages/use-editor-text";
import { useDraftContent } from "../state/content";
import { storeAt } from "../state/shown";
import { editor, useEditorState } from "../state/store";
import { guideModules, guidePage, SAMPLE_PHOTO, SAMPLE_PHOTO_URL } from "../state/style-guide";
import { ErrorNote } from "./dialog";
import styles from "./style-guide.module.css";

const SCHEMES = ["plain", "tint", "dark"] as const;
type Scheme = (typeof SCHEMES)[number];
const COLOURS = ["background", "text", "muted", "accent", "onAccent", "border"] as const;
const HEADINGS = [["h1", 60], ["h1", 48], ["h2", 40], ["h2", 32], ["h3", 22]] as const;
const TEXTS = [20, 18, 16, 14];
const WEIGHTS = [400, 500, 600, 700] as const;
const SPACES = [1, 2, 3, 4, 5, 6, 7, 8].map((number) => `--space-${number}`);
const PARTS = ["colours", "fonts", "sizes", "text", "shape", "icons", "modules"] as const;

/** The store's own modules and blocks, on their own: without the header, the footer and the page around them. */
const examplesConfig = {
  components: storeConfig.components,
  root: { fields: { items: { type: "slot" } }, defaultProps: { items: [] }, render: ({ items: Items }: { items: () => ReactNode }) => <Items /> },
} as unknown as Config;

const everywhere = { desktop: true, tablet: true, mobile: true };
const size = (desktop: number) => ({ desktop, tablet: "auto" as const, mobile: "auto" as const });
const block = (type: string, id: string, props: Record<string, unknown>): Item => ({ type, props: { id: `guide-${id}`, visibility: everywhere, ...props } });
/** The same words in each language, since they come from the editor's text and not from the store. */
const both = (text: string) => ({ en: text, fr: text });

function Examples({ items, store }: { items: Item[]; store: StoreData }) {
  const data = { content: [], root: { props: { items } } } as unknown as Parameters<typeof Render>[0]["data"];
  return <Render config={examplesConfig} data={data} metadata={storeMetadata({ ...store, ...pageFacts(items) })} />;
}

/** Every tag that formatted text may hold. The list is in builder/content/html.ts. */
const everyTag = (t: EditorText) =>
  `<h3>${t("guide.text.h3")}</h3><p>${t("guide.text.paragraph")} <strong>${t("guide.text.bold")}</strong>, <em>${t("guide.text.italic")}</em>, <a href="https://example.com">${t("guide.text.link")}</a>.<br>${t("guide.text.break")}</p>` +
  `<h4>${t("guide.text.h4")}</h4><ul><li>${t("guide.text.bullet")}</li><li>${t("guide.text.bullet")}<ul><li>${t("guide.text.inner")}</li></ul></li></ul><ol><li>${t("guide.text.number")}</li><li>${t("guide.text.number")}<ol><li>${t("guide.text.inner")}</li></ol></li></ol>`;

/** Everything a page can be made of, in this store's own theme: for designers and developers. It follows the draft. */
export function StyleGuide() {
  const t = useEditorText();
  const state = useEditorState();
  const { content, store } = useDraftContent(new URLSearchParams(location.search).get("lang"));
  useEffect(() => {
    void editor.load(undefined, false);
    return editor.follow();
  }, []);
  if (state.phase === "failed") return <ErrorNote error={state.error} />;
  if (!content || !store) return <p>{t("loading")}</p>;
  return <Guide content={content} store={{ ...store, imageUrls: { ...store.imageUrls, [SAMPLE_PHOTO.src]: SAMPLE_PHOTO_URL } }} />;
}

function Guide({ content, store }: { content: Content; store: StoreData }) {
  const t = useEditorText();
  const label = useLabel();
  const { theme } = content;
  // Its own examples are in the language of the editor, whatever language the store is shown in.
  const words: StoreData = { ...store, locale: useEditorLanguage() === "fr" ? "fr" : "en" };
  return (
    <main className={styles.guide}>
      {/* As in the store: the schema and the content check have seen every value. */}
      <style dangerouslySetInnerHTML={{ __html: `${themeCss(theme)}\n${countryCss(content.site)}\n${FONTS.map(fontFace).join("\n")}\n${content.css}` }} />
      <header className={styles.part}>
        <h1>{t("guide.title")}</h1>
        <p>{t("guide.intro")}</p>
        <nav aria-label={t("guide.title")} className={`${styles.row} ${styles.links}`}>
          {PARTS.map((part) => <a key={part} href={`#${part}`}>{t(`guide.${part}`)}</a>)}
        </nav>
      </header>

      <Part id="colours">
        {SCHEMES.map((scheme) => (
          <section key={scheme}>
            <h3>{t(`theme.scheme.${scheme}`)}</h3>
            <ul className={styles.swatches}>
              {COLOURS.map((colour) => (
                <li key={colour}>
                  <span className={styles.swatch} style={{ background: theme.schemes[scheme][colour] }} />
                  {t(`theme.colour.${colour}`)} <code className={styles.code}>{theme.schemes[scheme][colour]}</code>
                </li>
              ))}
            </ul>
            <ContrastList colours={theme.schemes[scheme]} t={t} />
          </section>
        ))}
      </Part>

      <Part id="fonts">
        {FONTS.map((id) => {
          const uses = [theme.fonts.heading === id && t("theme.fonts.heading"), theme.fonts.body === id && t("theme.fonts.body")].filter(Boolean);
          return (
            <section key={id} style={{ fontFamily: `"${FONT_FILES[id].name}", ${FONT_FILES[id].fallback}` }}>
              <h3 className={styles.font}>{FONT_FILES[id].name}</h3>
              {uses.length > 0 ? <p className={styles.used}>{t("guide.fonts.used", { where: uses.join(", ") })}</p> : null}
              <p className={styles.sample}>{t("guide.fonts.sample")}</p>
              <p className={styles.row}>{WEIGHTS.map((weight) => <span key={weight} style={{ fontWeight: weight }}>{weight}</span>)}</p>
            </section>
          );
        })}
      </Part>

      <Part id="sizes">
        {HEADINGS.map(([level, pixels]) => (
          <Sized key={pixels} pixels={pixels} tag={level} store={words} item={block("Heading", `heading-${pixels}`, { level, text: both(t("guide.sizes.heading")), textSize: size(pixels) })} />
        ))}
        {TEXTS.map((pixels) => (
          <Sized key={pixels} pixels={pixels} tag="p" store={words} item={block("Text", `text-${pixels}`, { text: both(`<p>${t("guide.sizes.text")}</p>`), textSize: size(pixels) })} />
        ))}
      </Part>

      <Part id="text" wide>
        {SCHEMES.map((scheme) => (
          <Examples
            key={scheme}
            store={words}
            items={[block("RichText", `rich-${scheme}`, {
              style: { scheme, width: "narrow" },
              blocks: [
                block("Heading", `rich-title-${scheme}`, { level: "h2", text: both(t(`theme.scheme.${scheme}`)), textSize: size(32) }),
                block("Text", `rich-text-${scheme}`, { text: both(everyTag(t)), textSize: size(16) }),
                block("Divider", `rich-divider-${scheme}`, { thickness: 1 }),
                ...(["filled", "outline"] as const).map((look) => block("Button", `rich-${look}-${scheme}`, { look, label: both(t(`guide.button.${look}`)), link: { kind: "page", pageId: "home" }, textSize: size(15) })),
              ],
            })]}
          />
        ))}
      </Part>

      <Part id="shape">
        <ul className={styles.spaces}>
          {[...SPACES, "--gutter", "--module-padding"].map((name) => <li key={name}><code className={styles.code}>{name}</code><Measure name={name} /></li>)}
        </ul>
        <ul className={styles.swatches}>
          <Shape label={t("theme.shape.radius")} value={theme.shape.radius} style={{ borderRadius: "var(--radius)" }} />
          <Shape label={t("theme.shape.buttonRadius")} value={theme.shape.buttonRadius} style={{ borderRadius: "var(--radius-button)" }} />
          <Shape label={t("theme.shape.borderWidth")} value={theme.shape.borderWidth} style={{ borderWidth: "var(--border-width)" }} />
        </ul>
        <p>{t("theme.spacing.pageWidth")}: {theme.spacing.pageWidth}</p>
      </Part>

      <Part id="icons">
        <ul className={styles.icons}>
          {Object.entries(ICONS).map(([name, icon]) => (
            <li key={name}>
              <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon.shapes }} />
              {label(icon.label)} <code className={styles.code}>{name}</code>
            </li>
          ))}
        </ul>
      </Part>

      <Modules content={content} store={store} />
    </main>
  );
}

function Part({ id, wide, children }: { id: (typeof PARTS)[number]; wide?: boolean; children: ReactNode }) {
  const t = useEditorText();
  return (
    <section id={id} aria-label={t(`guide.${id}`)} className={wide ? styles.wide : styles.part}>
      <h2 className={wide ? `${styles.title} ${styles.inner}` : styles.title}>{t(`guide.${id}`)}</h2>
      {children}
    </section>
  );
}

function Sized({ item, pixels, tag, store }: { item: Item; pixels: number; tag: string; store: StoreData }) {
  const t = useEditorText();
  return (
    <section>
      <p className={styles.caption}><code className={styles.code}>{tag}</code> {t("guide.sizes.line", resolveTextSize(size(pixels)))}</p>
      <Examples items={[item]} store={store} />
    </section>
  );
}

const Shape = ({ label, value, style }: { label: string; value: ThemeFile["shape"]["radius"]; style: React.CSSProperties }) => (
  <li><span className={styles.shape} style={style} />{label}: {value}</li>
);

/** A bar as long as a variable of the store's CSS, and its value on this screen. */
function Measure({ name }: { name: string }) {
  const [value, setValue] = useState("");
  return (
    <>
      <span ref={(element) => { if (element) setValue(getComputedStyle(element).getPropertyValue(name).trim()); }} className={styles.bar} style={{ width: `var(${name})` }} />
      <code className={styles.code}>{value}</code>
    </>
  );
}

function Modules({ content, store }: { content: Content; store: StoreData }) {
  const t = useEditorText();
  const definitions = useDefinitions();
  const [scheme, setScheme] = useState<Scheme | "own">("own");
  const modules = useMemo(() => guideModules(content), [content]);
  return (
    <Part id="modules" wide>
      <div className={styles.inner}>
        <p>{t("guide.modules.intro")}</p>
        {content.products.length === 0 ? <p>{t("guide.modules.noProducts")}</p> : null}
        <label>
          {t("guide.modules.scheme")}{" "}
          <select value={scheme} onChange={(event) => setScheme(event.currentTarget.value as Scheme | "own")}>
            <option value="own">{t("guide.modules.own")}</option>
            {SCHEMES.map((one) => <option key={one} value={one}>{t(`theme.scheme.${one}`)}</option>)}
          </select>
        </label>
      </div>
      {modules.map((module) => {
        const page = guidePage(module.type);
        const shown = scheme === "own" ? module : { ...module, props: { ...module.props, style: { ...(moduleDefinitions[module.type]!.defaults.style as object), ...module.props.style, scheme } } };
        return (
          <article key={module.type} className={styles.module} data-guide-module={module.type} aria-label={definitions[module.type]!.label}>
            <h3 className={styles.name}>{definitions[module.type]!.label} <code className={styles.code}>{module.type}</code></h3>
            <Examples items={[shown]} store={storeAt(store, content, pageAt(content, page) ? page : "home", {})} />
          </article>
        );
      })}
    </Part>
  );
}
