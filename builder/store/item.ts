import type { CSSProperties, Ref } from "react";
import type { Item } from "@/builder/content/schemas";

export const DEVICES = [
  { id: "desktop", label: "Desktop", previewWidth: 1280 },
  { id: "tablet", label: "Tablet", previewWidth: 768 },
  { id: "mobile", label: "Mobile", previewWidth: 360 },
] as const;

export type DeviceId = (typeof DEVICES)[number]["id"];

export type Visibility = Record<DeviceId, boolean>;

/** Sizes in pixels. "auto" scales down from the desktop size. */
export type TextSize = {
  desktop: number;
  tablet: number | "auto";
  mobile: number | "auto";
};

export const VISIBLE_EVERYWHERE: Visibility = {
  desktop: true,
  tablet: true,
  mobile: true,
};

/** Spread onto the outermost element of every module and block. */
export type ItemRootProps = {
  ref?: Ref<never>;
  style?: CSSProperties;
  /** The language of the item's own text, so screen readers pronounce it correctly. */
  lang?: string;
  "data-item": string;
} & Record<`data-${string}`, string | undefined>;

const AUTO_SCALE = { tablet: 0.85, mobile: 0.7 } as const;
const SMALLEST_SCALED_SIZE = 20;

export function resolveTextSize(size: TextSize): Record<DeviceId, number> {
  const scale = (device: "tablet" | "mobile") => {
    const own = size[device];
    if (own !== "auto") return own;
    // Body-sized text stays readable at its desktop size.
    if (size.desktop <= SMALLEST_SCALED_SIZE) return size.desktop;
    return Math.max(
      SMALLEST_SCALED_SIZE,
      Math.round(size.desktop * AUTO_SCALE[device]),
    );
  };
  return {
    desktop: size.desktop,
    tablet: scale("tablet"),
    mobile: scale("mobile"),
  };
}

export function isHiddenEverywhere(visibility: Visibility): boolean {
  return DEVICES.every((device) => !visibility[device.id]);
}

/** The style settings every item has. A missing one follows the theme or the module. */
export type ItemStyle = NonNullable<Item["props"]["style"]>;

/**
 * The shared style settings as attributes and variables; the rules are in the "settings" layer of store.css.
 * `scheme` and `align` are left to the items that declare them.
 */
function styleProps(style: ItemStyle, own: string[]): { names: string[]; variables: Record<string, string> } {
  const names: string[] = [];
  const variables: Record<string, string> = {};
  const add = (name: string, value?: string) => {
    names.push(name);
    if (value !== undefined) variables[`--item-${name}`] = value;
  };
  if (style.background) add("background", style.background);
  if (style.paddingTop !== undefined) add("padding-top", `${style.paddingTop}px`);
  if (style.paddingBottom !== undefined) add("padding-bottom", `${style.paddingBottom}px`);
  if (style.marginTop !== undefined) add("margin-top", `${style.marginTop}px`);
  if (style.radius !== undefined) add("radius", `${style.radius}px`);
  if (style.width) add(`width-${style.width}`);
  if (style.border !== undefined) add(style.border ? "border" : "no-border");
  // An item that draws its own alignment still needs its narrower box put on the right side.
  if (style.align) add(own.includes("align") ? `place-${style.align}` : `align-${style.align}`);
  return { names, variables };
}

/** "ImageWithText" becomes "image-with-text", the name owners use in custom CSS. */
export const kebabCase = (name: string) => name.replace(/(?!^)([A-Z])/g, "-$1").toLowerCase();

export function itemRootProps({
  id,
  name,
  kind,
  scheme,
  visibility,
  textSize,
  ref,
  lang,
  style = {},
  ownStyle = [],
}: {
  id: string;
  name: string;
  kind: "module" | "block";
  scheme?: string;
  visibility: Visibility;
  textSize?: TextSize;
  ref?: Ref<never>;
  lang?: string;
  style?: ItemStyle;
  /** The shared settings this item's own code already draws. */
  ownStyle?: string[];
}): ItemRootProps {
  const sizes = textSize && resolveTextSize(textSize);
  const { names, variables } = styleProps(style, ownStyle);
  return {
    ref,
    lang,
    "data-item": id,
    ...({ [`data-${kind}`]: kebabCase(name) } as Record<`data-${string}`, string>),
    "data-scheme": scheme,
    "data-hide-desktop": visibility.desktop ? undefined : "",
    "data-hide-tablet": visibility.tablet ? undefined : "",
    "data-hide-mobile": visibility.mobile ? undefined : "",
    "data-text-size": sizes ? "" : undefined,
    "data-style": names.length > 0 ? names.join(" ") : undefined,
    style:
      sizes || names.length > 0
        ? ({
            ...(sizes && {
              "--size-desktop": `${sizes.desktop}px`,
              "--size-tablet": `${sizes.tablet}px`,
              "--size-mobile": `${sizes.mobile}px`,
            }),
            ...variables,
          } as CSSProperties)
        : undefined,
  };
}
