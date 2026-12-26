"use client";

import { createUsePuck, type ComponentConfig, type Config, type Fields, type Permissions } from "@puckeditor/core";
import { pagePath, templateOf } from "@/builder/content/files";
import type { ImageRef, LinkRef, Localized, Locks, PageFile, ProductList } from "@/builder/content/schemas";
import { moduleDefinitions, modulesFor } from "../store/definitions";
import type { ItemStyle, TextSize, Visibility } from "../store/item";
import { SHARED_STYLE, type AnyItemDefinition, type Setting } from "../store/item-definition";
import { storeConfig } from "../store/render-config";
import type { Video } from "../store/youtube";
import { CssField } from "./fields/css-field";
import { ChoiceField, ImageField, LocalizedField, LocksField, MenuField, RichTextField, SelectField, SeoField, SlugField } from "./fields/fields";
import { IconField } from "./fields/icon-field";
import { LinkField } from "./fields/link-field";
import { ProductsField } from "./fields/products-field";
import { SettingsTabs } from "./fields/settings-tabs";
import { StyleField } from "./fields/style-field";
import { TextSizeField } from "./fields/text-size-field";
import { VideoField } from "./fields/video-field";
import { VisibilityField } from "./fields/visibility-field";
import { useEditorText, type MessageKey } from "./messages/use-editor-text";

const usePuck = createUsePuck();

type FieldProps<Value> = { value: Value; onChange: (value: Value) => void };

const custom = <Value,>(render: (props: FieldProps<Value>) => React.ReactElement) => ({
  type: "custom" as const,
  render: ({ value, onChange }: FieldProps<Value>) => render({ value, onChange }),
});

/** Each item has its own picker, so an open one does not move along to the next. */
function ItemLink({ label, only, value, onChange }: { label: string; only?: "collection" | "url" } & FieldProps<LinkRef | null>) {
  const id = usePuck((state) => state.selectedItem?.props.id as string | undefined);
  return <LinkField key={id} label={label} only={only} value={value} onChange={onChange} onRemove={() => onChange(null)} />;
}

/** Each item has its own box, so a link that is not finished does not move along to the next. */
function ItemVideo(props: { label: string } & FieldProps<Video | null>) {
  const id = usePuck((state) => state.selectedItem?.props.id as string | undefined);
  return <VideoField key={id} {...props} />;
}

/** The form control for each kind of setting. `start` is what the item shows while the file does not have the setting yet. */
function control(setting: Setting<string>, start: unknown): unknown {
  const { label } = setting;
  switch (setting.type) {
    case "localizedText":
      return custom<Localized>((props) => <LocalizedField label={label} {...props} />);
    case "richText":
      return custom<Localized>((props) => <RichTextField label={label} {...props} />);
    case "link":
      return custom<LinkRef | null>((props) => <ItemLink label={label} only={setting.only} value={props.value ?? (start as LinkRef | undefined) ?? null} onChange={props.onChange} />);
    case "menu":
      return custom<string>((props) => <MenuField label={label} value={props.value ?? (start as string)} onChange={props.onChange} />);
    case "image":
      return custom<ImageRef | null>((props) => <ImageField label={label} {...props} />);
    case "radio":
      return custom<string | number>((props) => <ChoiceField label={label} options={setting.options} value={props.value ?? (start as string | number)} onChange={(value) => props.onChange(value!)} />);
    case "select":
      return custom<string | number>((props) => <SelectField label={label} options={setting.options} value={props.value ?? (start as string | number)} onChange={props.onChange} />);
    case "products":
      return custom<ProductList>((props) => <ProductsField label={label} value={props.value ?? (start as ProductList)} onChange={props.onChange} />);
    case "video":
      return custom<Video | null>((props) => <ItemVideo label={label} {...props} />);
    case "icon":
      return custom<string>((props) => <IconField label={label} value={props.value ?? (start as string)} onChange={props.onChange} />);
    default:
      return setting;
  }
}

/**
 * Puck's structure list shows an item's slots in the reverse of the order they
 * are declared in, so declare them backwards to read top to bottom.
 */
function slotsLast(fields: Record<string, unknown>): Fields {
  const isSlot = ([, field]: [string, unknown]) => (field as { type: string }).type === "slot";
  const entries = Object.entries(fields);
  return Object.fromEntries([...entries.filter((entry) => !isSlot(entry)), ...entries.filter(isSlot).reverse()]) as Fields;
}

/** The box for the selected item's own CSS. Each item has its own, so nothing typed moves along to the next. */
function ItemCss({ definition, value, onChange }: { definition: AnyItemDefinition<string> } & FieldProps<string | undefined>) {
  const t = useEditorText();
  const id = usePuck((state) => state.selectedItem?.props.id as string | undefined);
  if (!id) return <></>;
  const targets = Object.entries(definition.parts ?? {}).map(([part, label]) => ({ selector: `[data-part="${part}"]`, label }));
  return (
    <CssField key={id} scope="item" field={`css:${id}`} itemId={id} where={t("css.where", { name: definition.label })} value={value ?? ""} targets={targets} onChange={(css) => onChange(css.trim() ? css : undefined)} />
  );
}

type Role = "developer" | "owner";
const lockable: { name: string; key: MessageKey }[] = [
  { name: "textSize", key: "size.title" },
  { name: "visibility", key: "tab.visibility" },
  { name: "style", key: "tab.style" },
  { name: "css", key: "css.title" },
];

function LocksOf({ definition, value, onChange }: { definition: AnyItemDefinition<string> } & FieldProps<Locks | undefined>) {
  const t = useEditorText();
  const own = Object.entries({ ...definition.content, ...definition.style }).filter(([name]) => !SHARED_STYLE.includes(name));
  const names = [
    ...own.map(([name, { label }]) => ({ name, label })),
    ...lockable.filter(({ name }) => name !== "textSize" || definition.textSize).map(({ name, key }) => ({ name, label: t(key) })),
  ];
  return <LocksField names={names} value={value} onChange={onChange} />;
}

/** Adds the settings every item shares, so custom modules get them too. */
function withSettings(name: string, definition: AnyItemDefinition<string>, role: Role): ComponentConfig {
  const { content, style = {}, textSize } = definition;
  const own = Object.keys(style).filter((key) => !SHARED_STYLE.includes(key));
  const kind = name in moduleDefinitions ? "module" : "block";
  const hasLocks = role === "developer" && kind === "module";
  const fields = {
    ...Object.fromEntries(Object.entries({ ...content, ...style }).filter(([key]) => !SHARED_STYLE.includes(key)).map(([key, setting]) => [key, control(setting, definition.defaults[key])])),
    style: custom<ItemStyle | undefined>((props) => <StyleField definition={definition} kind={kind} {...props} />),
    css: custom<string | undefined>((props) => <ItemCss definition={definition} {...props} />),
    ...(textSize && { textSize: custom<TextSize>((props) => <TextSizeField {...props} value={props.value ?? textSize} />) }),
    visibility: custom<Visibility>((props) => <VisibilityField {...props} />),
    ...(hasLocks && { locks: custom<Locks | undefined>((props) => <LocksOf definition={definition} {...props} />) }),
  };
  const notes = Object.fromEntries(Object.entries({ ...content, ...style }).map(([key, setting]) => [key, "note" in setting ? setting.note : undefined]));
  const single: Partial<Permissions> = definition.required ? { delete: false, duplicate: false, insert: false } : {};

  return {
    ...(storeConfig.components[name] as ComponentConfig),
    label: definition.label,
    fields: slotsLast(fields),
    permissions: single,
    resolvePermissions: (data, { parent }) => {
      if (role === "developer") return single;
      const locks = data.props.locks as Locks | undefined;
      const parentLocks = parent?.props?.locks as Locks | undefined;
      const isFixed = locks?.position || parentLocks?.settings === true;
      return { ...single, ...(isFixed && { drag: false, delete: false, duplicate: false }) };
    },
    renderFields: ({ fields: drawn }) => (
      <SettingsTabs
        fields={drawn}
        contentNames={Object.keys(content)}
        styleNames={[...own, ...(textSize ? ["textSize"] : []), "style", "css"]}
        notes={notes}
        hasLocks={hasLocks}
      />
    ),
  };
}

function PageName(props: FieldProps<Localized>) {
  return <LocalizedField label={useEditorText()("page.name")} {...props} />;
}

function TemplateNote({ template }: { template: string }) {
  return <p>{useEditorText()(`template.note.${template as "product"}`)}</p>;
}

function Missing({ name }: { name: string }) {
  return <p style={{ border: "1px dashed", padding: 24, textAlign: "center" }}>{useEditorText()("missing.item", { name })}</p>;
}

/** Holds the place of an item this project has no code for, such as one from an imported page. Without it Puck stops working. */
const missingItem = (name: string): ComponentConfig => ({ label: name, fields: {}, render: () => <Missing name={name} /> });

const slot = (allow: string[]) => ({ type: "slot", allow });

/** `missing` names the items in the content that `definitions` does not have. */
export const makeEditorConfig = (role: Role, definitions: Record<string, AnyItemDefinition<string>>, pageId: string, missing: string[]): Config =>
  ({
    ...storeConfig,
    components: Object.fromEntries([...missing.map((name) => [name, missingItem(name)]), ...Object.entries(definitions).map(([name, definition]) => [name, withSettings(name, definition, role)])]),
    root: {
      ...storeConfig.root,
      fields: slotsLast({
        ...(templateOf(pageId)
          ? { note: custom<undefined>(() => <TemplateNote template={templateOf(pageId)!} />) }
          : {
              title: custom<Localized>((props) => <PageName {...props} />),
              slug: custom<string>((props) => <SlugField {...props} />),
              seo: custom<PageFile["seo"]>((props) => <SeoField {...props} />),
            }),
        before: slot(modulesFor("before")),
        modules: slot(modulesFor(undefined, pagePath(pageId))),
        after: slot(modulesFor("after")),
      }),
    },
  }) as unknown as Config;
