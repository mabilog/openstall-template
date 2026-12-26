import type { ComponentType } from "react";
import type { ItemRootProps, ItemStyle, TextSize } from "./item";

/** What the editor calls something. A plain string is fine for a module that one team uses in one language. */
export type Label = string | { en: string; [language: string]: string };
/** For messages that are always in English, such as those of the content check. */
export const englishLabel = (label: Label): string => (typeof label === "string" ? label : label.en);

type Choice<L> = { label: L; value: string | number };

/** One setting, described as data. The editor decides which control to show. */
export type Setting<L = Label> =
  | { type: "text"; label: L }
  | { type: "localizedText"; label: L }
  | { type: "richText"; label: L }
  /** `only` leaves out the other kinds of link. A module still has to look at the kind, since files can be edited by hand. */
  | { type: "link"; label: L; only?: "collection" | "url" }
  /** One of the store's menus, by ID. */
  | { type: "menu"; label: L }
  | { type: "image"; label: L; note?: L }
  /** Products from a collection, or chosen one by one. Read it with listedProducts(). */
  | { type: "products"; label: L }
  /** A video on YouTube. See youtube.ts. */
  | { type: "video"; label: L; note?: L }
  /** One of the drawings in blocks/icon/icons.ts, by name. */
  | { type: "icon"; label: L }
  | { type: "radio" | "select"; label: L; options: Choice<L>[]; note?: L }
  /** `shownFrom` names a number setting, and the lowest value at which the module draws this slot. */
  | { type: "slot"; label: L; allow: string[]; shownFrom?: { setting: string; value: number } };

export const localizedText = (setting: { label: Label }): Setting => ({ type: "localizedText", ...setting });
export const localizedRichText = (setting: { label: Label }): Setting => ({ type: "richText", ...setting });
export const linkTo = (setting: { label: Label; only?: "collection" | "url" }): Setting => ({ type: "link", ...setting });
export const image = (setting: { label: Label; note?: Label }): Setting => ({ type: "image", ...setting });

/**
 * A block that a new module starts with. It gets its ID when the module is added. Settings left out are those the
 * block itself starts with.
 */
export const starter = (type: string, settings: Record<string, unknown> = {}, desktop?: number) => ({
  type,
  props: { visibility: { desktop: true, tablet: true, mobile: true }, ...(desktop && { textSize: { desktop, tablet: "auto", mobile: "auto" } }), ...settings },
});

type Details<L> = {
  label: L;
  /** Starting size. Adds the "text size per device" setting. */
  textSize?: TextSize;
  /** Modules only. Where it may stand; a page's own modules when left out. */
  area?: "before" | "after";
  /** Modules only. There is always exactly one, and nobody can delete it. */
  required?: true;
  /** Modules only. The one template file it belongs to. */
  template?: string;
  /** It draws photos from the catalogue, so it may hold the first photo of a page. */
  showsPhotos?: true;
  /** It draws the page's main title (H1) itself, so the page needs no other. */
  drawsTitle?: true;
  /** Shared style settings that make no sense for this item, such as `{ width: false }`. */
  sharedStyles?: Partial<Record<keyof ItemStyle, false>>;
  /** Inner parts marked with data-part, and what an owner calls them. Listed beside the item's custom CSS. */
  parts?: Record<string, L>;
  defaults: Record<string, unknown>;
};

/**
 * What a module or block's settings.ts describes. `scheme` and `align` under
 * `style` are saved in the item's shared `style`; other settings are its own.
 */
export type ItemDefinition<Props extends { root: ItemRootProps }> = Details<Label> & {
  component: ComponentType<Props>;
  content: Partial<Record<keyof Props, Setting>>;
  style?: Partial<Record<keyof Props, Setting>>;
};

/** Any definition, once its own prop types no longer matter. */
export type AnyItemDefinition<L = Label> = Details<L> & {
  component: ComponentType<Record<string, unknown>>;
  content: Record<string, Setting<L>>;
  style?: Record<string, Setting<L>>;
};

/** Shared settings an item may describe itself, to choose their options and draw them its own way. */
export const SHARED_STYLE = ["scheme", "align"];

const MODULE_STYLE: (keyof ItemStyle)[] = ["scheme", "background", "align", "paddingTop", "paddingBottom", "width", "radius", "border"];
const BLOCK_STYLE: (keyof ItemStyle)[] = ["background", "align", "marginTop", "width", "radius", "border"];

/** The shared style settings the editor adds to an item, besides those it describes itself. */
export const sharedStylesOf = (definition: AnyItemDefinition<unknown>, kind: "module" | "block") =>
  (kind === "module" ? MODULE_STYLE : BLOCK_STYLE).filter((name) => definition.sharedStyles?.[name] !== false && !definition.style?.[name]);
