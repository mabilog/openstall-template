"use client";

import { createUsePuck } from "@puckeditor/core";
import type { Item } from "@/builder/content/schemas";
import { definitions, moduleDefinitions } from "@/builder/store/definitions";
import type { ItemStyle } from "@/builder/store/item";
import { SHARED_STYLE, sharedStylesOf, type AnyItemDefinition, type Label, type Setting } from "@/builder/store/item-definition";
import { alignOptions, schemeOptions } from "@/builder/store/options";
import { useEditorContext } from "../editor-context";
import { useEditorText, useLabel } from "../messages/use-editor-text";
import { ColourField, ContrastList } from "./colour-field";
import { ChoiceField } from "./fields";
import styles from "./fields.module.css";
import { NumberBox } from "./text-size-field";

const usePuck = createUsePuck();
const WIDTHS = ["narrow", "normal", "full"] as const;
type SizeName = "paddingTop" | "paddingBottom" | "marginTop" | "radius";

/**
 * For developers: the sliders for space and corners, in pixels. Change these numbers to change the sliders.
 * Padding and corners cannot go below 0; a margin can, down to -1000. Nothing can go above 1000.
 */
const PADDING = { min: 0, max: 200, step: 4 };
const MARGIN = { min: 0, max: 200, step: 4 };
const RADIUS = { min: 0, max: 60, step: 1 };
const LIMITS = { paddingTop: PADDING, paddingBottom: PADDING, marginTop: MARGIN, radius: RADIUS };
const CSS_NAMES = { paddingTop: "padding-top", paddingBottom: "padding-bottom", marginTop: "margin-top", radius: "border-top-left-radius" };

/** What the item has in the preview now, as a desktop size, so that the slider starts there and nothing jumps. */
function sizeNow(id: string, name: SizeName): number {
  const { min, max } = LIMITS[name];
  const element = document.querySelector<HTMLIFrameElement>("#preview-frame")?.contentDocument?.querySelector(`[data-item="${id}"]`);
  const css = element?.ownerDocument.defaultView?.getComputedStyle(element);
  const scale = name === "radius" ? 1 : Number(css?.getPropertyValue("--vertical-scale")) || 1;
  const now = Math.round(parseFloat(css?.getPropertyValue(CSS_NAMES[name]) ?? "") / scale) || 0;
  return Math.min(max, Math.max(min, now));
}

/** A size in pixels, or none while the box says it follows the theme or the module. */
function SizeField({ name, label, follow, value, onChange }: { name: SizeName; label: string; follow: string; value: number | undefined; onChange: (value: number | undefined) => void }) {
  const t = useEditorText();
  const id = usePuck((state) => state.selectedItem?.props.id as string | undefined);
  const limits = LIMITS[name];
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.stack}>
        <label className={styles.check}>
          <input type="checkbox" checked={value === undefined} onChange={(event) => onChange(event.currentTarget.checked ? undefined : sizeNow(id!, name))} />
          {follow}
        </label>
      </div>
      {value === undefined ? null : (
        <>
          <div className={styles.pixels}>
            <input type="range" aria-label={label} {...limits} value={value} onChange={(event) => onChange(Number(event.currentTarget.value))} />
            <NumberBox label={t("style.pixels", { name: label })} {...limits} value={value} onChange={onChange} />
            <span aria-hidden>px</span>
          </div>
          {name === "radius" ? null : <p className={styles.note}>{t("style.phone")}</p>}
        </>
      )}
    </fieldset>
  );
}

/** The colours around the selected item: those of the module it is in. */
function useModuleColours() {
  const { content } = useEditorContext();
  const scheme = usePuck((state) => {
    let item = state.selectedItem as Item | null;
    while (item && !(item.type in moduleDefinitions)) item = (state.getParentById(item.props.id) as Item | undefined) ?? null;
    return item?.props.style?.scheme ?? (item && (definitions[item.type]?.defaults.style as ItemStyle | undefined)?.scheme) ?? "plain";
  });
  return content.theme.schemes[scheme];
}

/** Everything saved in the item's shared `style`. A setting that is not set is left out of the file. */
export function StyleField({ definition, kind, value, onChange }: {
  definition: AnyItemDefinition<string>;
  kind: "module" | "block";
  value: ItemStyle | undefined;
  onChange: (value: ItemStyle | undefined) => void;
}) {
  const t = useEditorText();
  const labelOf = useLabel();
  const colours = useModuleColours();
  const defaults = definition.defaults.style as ItemStyle | undefined;
  const follow = t(kind === "module" ? "style.followTheme" : "style.follow");
  const set = <K extends keyof ItemStyle>(name: K, next: ItemStyle[K] | undefined) => {
    const { [name]: _old, ...rest } = value ?? {};
    const all = next === undefined ? rest : { ...rest, [name]: next };
    onChange(Object.keys(all).length > 0 ? all : undefined);
  };
  const own = Object.entries(definition.style ?? {}).filter((entry): entry is ["scheme" | "align", Extract<Setting<string>, { type: "radio" }>] => SHARED_STYLE.includes(entry[0]));

  const size = (name: SizeName) => (
    <SizeField key={name} name={name} label={t(`style.${name}`)} follow={follow} value={value?.[name]} onChange={(next) => set(name, next)} />
  );
  const choice = <K extends "scheme" | "align" | "width">(name: K, options: { label: Label; value: string | number }[]) => (
    <ChoiceField key={name} label={t(`style.${name}`)} options={options.map((option) => ({ ...option, label: labelOf(option.label) }))} value={value?.[name] ?? defaults?.[name]} follow={defaults?.[name] ? undefined : follow} onChange={(next) => set(name, next as ItemStyle[K])} />
  );

  const controls: Record<keyof ItemStyle, () => React.ReactNode> = {
    scheme: () => choice("scheme", schemeOptions),
    align: () => choice("align", alignOptions),
    width: () => choice("width", WIDTHS.map((width) => ({ label: t(`style.width.${width}`), value: width }))),
    border: () => (
      <ChoiceField
        key="border"
        label={t("style.border")}
        options={[{ label: t("style.border.on"), value: "on" }, { label: t("style.border.off"), value: "off" }]}
        value={value?.border === undefined ? undefined : value.border ? "on" : "off"}
        follow={follow}
        onChange={(next) => set("border", next === undefined ? undefined : next === "on")}
      />
    ),
    background: () => (
      <div key="background" className={styles.stack}>
        <ColourField label={t("style.background")} value={value?.background ?? colours.background} t={t} onChange={(next) => set("background", next)} />
        {value?.background ? (
          <>
            <ContrastList colours={{ ...colours, background: value.background }} only={["text", "muted", "accent"]} t={t} />
            <button type="button" onClick={() => set("background", undefined)}>
              {t("style.background.reset")}
            </button>
          </>
        ) : (
          <p className={styles.note}>{t("style.background.follows")}</p>
        )}
      </div>
    ),
    paddingTop: () => size("paddingTop"),
    paddingBottom: () => size("paddingBottom"),
    marginTop: () => size("marginTop"),
    radius: () => size("radius"),
  };

  return (
    <div className={styles.stack}>
      {own.map(([name, { label, options }]) => (
        <ChoiceField
          key={name}
          label={label}
          options={options}
          value={value?.[name] ?? defaults?.[name]}
          follow={defaults?.[name] ? undefined : follow}
          onChange={(next) => set(name, next as ItemStyle[typeof name])}
        />
      ))}
      {sharedStylesOf(definition, kind).map((name) => controls[name]())}
    </div>
  );
}
