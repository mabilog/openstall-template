import type { ComponentConfig, Config, Fields } from "@puckeditor/core";
import type { ReactNode } from "react";
import { cleanHtml } from "@/builder/content/html";
import type { Locale, Localized } from "@/builder/content/schemas";
import { countryCss } from "./country";
import { blockDefinitions, definitions, moduleDefinitions, modulesFor } from "./definitions";
import { isHiddenEverywhere, itemRootProps, VISIBLE_EVERYWHERE, type ItemRootProps, type ItemStyle, type TextSize, type Visibility } from "./item";
import { englishLabel, type AnyItemDefinition } from "./item-definition";
import { localize, shownLanguage, storeMetadata, t, type StoreData } from "./store-data";
import { themeCss } from "./theme-css";

type SharedSettings = {
  visibility?: Visibility;
  textSize?: TextSize;
  style?: ItemStyle;
  css?: string;
  locks?: unknown;
};

/** The language an item's text is shown in. It differs from the page's when a text is not translated yet. */
export function textLanguage(definition: AnyItemDefinition, props: Record<string, unknown>, store: Pick<StoreData, "locale" | "defaultLocale">): Locale {
  const localized = Object.entries({ ...definition.content, ...definition.style }).filter(([, { type }]) => type === "localizedText" || type === "richText");
  const shown = localized.map(([name]) => shownLanguage(store, (props[name] ?? definition.defaults[name]) as Localized | undefined));
  return shown.find((language) => language && language !== store.locale) ?? store.locale;
}

/** Localized settings become plain text here, so components never see languages. */
export function plainSettings(definition: AnyItemDefinition, props: Record<string, unknown>, store: StoreData) {
  const settings = Object.entries({ ...definition.content, ...definition.style });
  return Object.fromEntries(
    settings.map(([name, { type }]) => {
      const value = props[name] ?? definition.defaults[name];
      if (type === "localizedText") return [name, localize(store, value as Localized)];
      if (type === "richText") return [name, cleanHtml(localize(store, value as Localized))];
      return [name, value];
    }),
  );
}

/** Puck needs to know the slots to draw an item. The editor adds the real forms. */
const slotFields = ({ content }: AnyItemDefinition) =>
  Object.fromEntries(Object.entries(content).filter(([, setting]) => setting.type === "slot"));

/** How an item is drawn, in the store and in the editor's preview. */
export function renderConfig(name: string, definition: AnyItemDefinition): ComponentConfig {
  const { label, component: Component, textSize, defaults } = definition;
  return {
    label: englishLabel(label),
    inline: true,
    fields: slotFields(definition) as unknown as Fields,
    defaultProps: { ...defaults, visibility: VISIBLE_EVERYWHERE, ...(textSize && { textSize }) },
    render: (props) => {
      const { id, puck, visibility = VISIBLE_EVERYWHERE, textSize: size, style, css } = props as typeof props & SharedSettings;
      if (!puck.isEditing && isHiddenEverywhere(visibility)) return <></>;
      const store = (puck.metadata as ReturnType<typeof storeMetadata>).getStore();
      const shared = { ...(defaults.style as SharedSettings["style"]), ...style };
      const root = itemRootProps({
        id,
        name,
        kind: name in moduleDefinitions ? "module" : "block",
        scheme: shared.scheme,
        visibility,
        textSize: size ?? textSize,
        ref: puck.dragRef as ItemRootProps["ref"],
        lang: textLanguage(definition, props, store),
        style: shared,
        ownStyle: Object.keys(definition.style ?? {}),
      });
      return (
        <>
          <OwnerCss css={css} store={store} item={id} />
          <Component {...plainSettings(definition, props, store)} align={shared.align ?? "inherit"} store={store} root={root} isEditing={puck.isEditing} />
        </>
      );
    },
  };
}

/**
 * CSS an owner typed. The content format has checked it: it is whole, cannot end the element early, and an item's
 * stays inside that item. It is in no layer, so it beats every module and setting.
 */
function OwnerCss({ css, store, item }: { css: string | undefined; store: StoreData; item?: string }) {
  if (!css?.trim()) return null;
  // In the editor, a photo that is not saved yet has another address.
  const shown = css.replace(/\/images\/[a-z0-9-]+\.[a-z]+/g, (src) => store.imageUrls[src] ?? src);
  return <style dangerouslySetInnerHTML={{ __html: item ? `[data-item="${item}"] {\n${shown}\n}` : shown }} />;
}

const slot = (allow: string[]) => ({ type: "slot", allow });

type RootSlots = Record<"before" | "modules" | "after", (props: { className?: string }) => ReactNode>;

/**
 * Used by store pages. It must not import anything from builder/editor, or
 * shoppers download the whole editor.
 */
export const storeConfig = {
  components: Object.fromEntries(
    Object.entries(definitions as Record<string, AnyItemDefinition>).map(([name, item]) => [name, renderConfig(name, item)]),
  ),
  root: {
    fields: { before: slot(modulesFor("before")), modules: slot(modulesFor()), after: slot(modulesFor("after")) },
    defaultProps: { before: [], modules: [], after: [] },
    render: ({ before: Before, modules: Modules, after: After, puck }: RootSlots & { puck: { metadata: unknown; isEditing: boolean } }) => (
      <>
        {/* The values are checked by the schema before they reach here, so writing them unescaped is safe. */}
        <style dangerouslySetInnerHTML={{ __html: themeCss((puck.metadata as ReturnType<typeof storeMetadata>).getStore().theme) }} />
        <style dangerouslySetInnerHTML={{ __html: countryCss((puck.metadata as ReturnType<typeof storeMetadata>).getStore().site) }} />
        <a href="#main" className="skip-link">
          {t((puck.metadata as ReturnType<typeof storeMetadata>).getStore(), "header.skip")}
        </a>
        {/* A header can only stay on screen when no box as low as itself is around it. The editor needs the box, to drop into. */}
        <Before className={puck.isEditing ? undefined : "store-before"} />
        <main id="main">
          <Modules />
        </main>
        <After />
        <OwnerCss css={(puck.metadata as ReturnType<typeof storeMetadata>).getStore().css} store={(puck.metadata as ReturnType<typeof storeMetadata>).getStore()} />
      </>
    ),
  },
} as unknown as Config;

export { blockDefinitions, moduleDefinitions };
