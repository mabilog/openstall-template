"use client";

import { useId, type ReactNode } from "react";
import { FONTS, type FontId, type ThemeFile } from "@/builder/content/schemas";
import { serialize } from "@/builder/content/files";
import { moduleDefinitions } from "@/builder/store/definitions";
import { kebabCase } from "@/builder/store/item";
import { defaultTheme } from "@/builder/store/default-theme";
import { FONT_FILES } from "@/builder/store/fonts";
import { useEditorContext } from "../editor-context";
import { CssField } from "../fields/css-field";
import { ColourField, ContrastList } from "../fields/colour-field";
import { ImageField } from "../fields/fields";
import { useDefinitions, useEditorText, type EditorText } from "../messages/use-editor-text";
import { editor } from "../state/store";
import { Dialog } from "./dialog";
import styles from "./screens.module.css";
import themeStyles from "./theme.module.css";

type Group = "logo" | "schemes" | "fonts" | "shape" | "spacing" | "cards";
type Scheme = keyof ThemeFile["schemes"];
type Colour = keyof ThemeFile["schemes"]["plain"];

const SCHEMES: Scheme[] = ["plain", "tint", "dark"];
const COLOURS: Colour[] = ["background", "text", "muted", "accent", "onAccent", "border"];
const WEIGHTS = [400, 500, 600, 700] as const;
const CARD_SHAPES = ["square", "portrait", "landscape"] as const;
const MODULE_SPACES = ["compact", "normal", "roomy"] as const;

/** Replaces one group of the theme and keeps the rest. */
function withGroup<K extends keyof ThemeFile>(theme: ThemeFile, group: K, value: ThemeFile[K]): ThemeFile {
  return { ...theme, [group]: value };
}

/**
 * The Theme screen. Every change goes into the draft, so the preview shows it at once.
 * The server checks the saved file again, against the same schema.
 */
export function ThemeScreen({ onClose }: { onClose: () => void }) {
  const t = useEditorText();
  const definitions = useDefinitions();
  const { content } = useEditorContext();
  const theme = content.theme;
  const set = (next: ThemeFile) => editor.setFiles({ "content/theme.json": serialize(next) });
  const cards = theme.cards ?? { stars: false };
  const setCards = (part: Partial<typeof cards>) => set(withGroup(theme, "cards", { ...cards, ...part }));
  const back = (group: Group) => set(withGroup(theme, group, defaultTheme[group]));
  const backLabel = (group: Group) => t("theme.reset.group", { group: t(`theme.group.${group}`) });

  return (
    <Dialog title={t("theme.title")} onClose={onClose} wide>
      <div className={themeStyles.screen}>
        <p className={styles.note}>{t("theme.intro")}</p>
        <p>
          <a href="/editor/style-guide" target="_blank" rel="noopener">{t("theme.guide")}</a>
        </p>
        <button type="button" className={themeStyles.resetAll} onClick={() => set(defaultTheme)}>
          {t("theme.reset.all")}
        </button>

        <Section title={t("theme.logo.title")} back={backLabel("logo")} onBack={() => back("logo")}>
          <ImageField label={t("theme.logo.image")} value={theme.logo.image} onChange={(image) => set(withGroup(theme, "logo", { ...theme.logo, image }))} />
          <ImageField label={t("theme.logo.icon")} value={theme.logo.icon} onChange={(icon) => set(withGroup(theme, "logo", { ...theme.logo, icon }))} />
          <NumberField label={t("theme.logo.widthDesktop")} value={theme.logo.widthDesktop} whole min={20} max={600} t={t} onChange={(widthDesktop) => set(withGroup(theme, "logo", { ...theme.logo, widthDesktop }))} />
          <NumberField label={t("theme.logo.widthMobile")} value={theme.logo.widthMobile} whole min={20} max={600} t={t} onChange={(widthMobile) => set(withGroup(theme, "logo", { ...theme.logo, widthMobile }))} />
        </Section>

        <Section title={t("theme.colours.title")} back={backLabel("schemes")} onBack={() => back("schemes")}>
          {SCHEMES.map((scheme) => {
            const colours = theme.schemes[scheme];
            return (
              <fieldset key={scheme} className={themeStyles.scheme}>
                <legend>{t(`theme.scheme.${scheme}`)}</legend>
                {COLOURS.map((colour) => (
                  <ColourField
                    key={colour}
                    label={t(`theme.colour.${colour}`)}
                    value={colours[colour]}
                    t={t}
                    onChange={(value) => set(withGroup(theme, "schemes", { ...theme.schemes, [scheme]: { ...colours, [colour]: value } }))}
                  />
                ))}
                <ContrastList colours={colours} t={t} />
              </fieldset>
            );
          })}
        </Section>

        <Section title={t("theme.fonts.title")} back={backLabel("fonts")} onBack={() => back("fonts")}>
          <FontSelect label={t("theme.fonts.heading")} value={theme.fonts.heading} onChange={(heading) => set(withGroup(theme, "fonts", { ...theme.fonts, heading }))} />
          <FontSelect label={t("theme.fonts.body")} value={theme.fonts.body} onChange={(body) => set(withGroup(theme, "fonts", { ...theme.fonts, body }))} />
          <label className={themeStyles.field}>
            {t("theme.fonts.weight")}
            <select
              value={theme.fonts.headingWeight}
              onChange={(event) => set(withGroup(theme, "fonts", { ...theme.fonts, headingWeight: Number(event.currentTarget.value) as ThemeFile["fonts"]["headingWeight"] }))}
            >
              {WEIGHTS.map((weight) => (
                <option key={weight} value={weight}>
                  {weight}
                </option>
              ))}
            </select>
          </label>
          <NumberField
            label={t("theme.fonts.scale")}
            value={Math.round(theme.fonts.scale * 100)}
            min={90}
            max={120}
            t={t}
            onChange={(percent) => set(withGroup(theme, "fonts", { ...theme.fonts, scale: percent / 100 }))}
          />
        </Section>

        <Section title={t("theme.shape.title")} back={backLabel("shape")} onBack={() => back("shape")}>
          <NumberField label={t("theme.shape.radius")} value={theme.shape.radius} min={0} max={40} t={t} onChange={(radius) => set(withGroup(theme, "shape", { ...theme.shape, radius }))} />
          <NumberField label={t("theme.shape.buttonRadius")} value={theme.shape.buttonRadius} min={0} max={40} t={t} onChange={(buttonRadius) => set(withGroup(theme, "shape", { ...theme.shape, buttonRadius }))} />
          <NumberField label={t("theme.shape.borderWidth")} value={theme.shape.borderWidth} min={0} max={8} t={t} onChange={(borderWidth) => set(withGroup(theme, "shape", { ...theme.shape, borderWidth }))} />
        </Section>

        <Section title={t("theme.spacing.title")} back={backLabel("spacing")} onBack={() => back("spacing")}>
          <NumberField label={t("theme.spacing.pageWidth")} value={theme.spacing.pageWidth} whole min={320} max={2000} t={t} onChange={(pageWidth) => set(withGroup(theme, "spacing", { ...theme.spacing, pageWidth }))} />
          <label className={themeStyles.field}>
            {t("theme.spacing.modules")}
            <select
              value={theme.spacing.modules}
              onChange={(event) => set(withGroup(theme, "spacing", { ...theme.spacing, modules: event.currentTarget.value as ThemeFile["spacing"]["modules"] }))}
            >
              {MODULE_SPACES.map((option) => (
                <option key={option} value={option}>
                  {t(`theme.spacing.${option}`)}
                </option>
              ))}
            </select>
          </label>
        </Section>

        <Section title={t("theme.cards.title")} back={backLabel("cards")} onBack={() => back("cards")}>
          <label className={themeStyles.check}>
            <input type="checkbox" checked={cards.stars} onChange={(event) => setCards({ stars: event.currentTarget.checked })} />
            {t("theme.cards.stars")}
          </label>
          <p className={styles.note}>{t("theme.cards.starsHelp")}</p>
          <label className={themeStyles.check}>
            <input type="checkbox" checked={cards.badge ?? true} onChange={(event) => setCards({ badge: event.currentTarget.checked })} />
            {t("theme.cards.badge")}
          </label>
          <label className={themeStyles.check}>
            <input type="checkbox" checked={cards.summary ?? false} onChange={(event) => setCards({ summary: event.currentTarget.checked })} />
            {t("theme.cards.summary")}
          </label>
          <label className={themeStyles.check}>
            <input type="checkbox" checked={cards.secondPhoto ?? false} onChange={(event) => setCards({ secondPhoto: event.currentTarget.checked })} />
            {t("theme.cards.secondPhoto")}
          </label>
          <label className={themeStyles.field}>
            {t("theme.cards.shape")}
            <select value={cards.shape ?? "square"} onChange={(event) => setCards({ shape: event.currentTarget.value as (typeof CARD_SHAPES)[number] })}>
              {CARD_SHAPES.map((shape) => (
                <option key={shape} value={shape}>
                  {t(`theme.cards.shape.${shape}`)}
                </option>
              ))}
            </select>
          </label>
        </Section>

        <section className={themeStyles.section} aria-label={t("css.title")}>
          <CssField
            scope="store"
            field="content/custom.css"
            where={t("file.css")}
            value={content.css}
            targets={Object.entries(definitions).map(([name, definition]) => ({ selector: `[data-${name in moduleDefinitions ? "module" : "block"}="${kebabCase(name)}"]`, label: definition.label }))}
            onChange={(css) => editor.setFiles({ "content/custom.css": css })}
          />
        </section>
      </div>
    </Dialog>
  );
}

function Section({ title, back, onBack, children }: { title: string; back: string; onBack: () => void; children: ReactNode }) {
  return (
    <section className={themeStyles.section} aria-label={title}>
      <header className={themeStyles.sectionHead}>
        <h3>{title}</h3>
        <button type="button" onClick={onBack}>
          {back}
        </button>
      </header>
      {children}
    </section>
  );
}

/** A number kept while it is typed. Only a number in range reaches the theme; anything else is undone on leaving the box. */
function NumberField({ label, value, min, max, whole, onChange, t }: { label: string; value: number; min: number; max: number; whole?: boolean; onChange: (value: number) => void; t: EditorText }) {
  const hint = useId();
  return (
    <div className={themeStyles.field}>
      <label>
        {label}
        <input
          // The key restarts the box when the value changes from outside.
          key={value}
          type="number"
          defaultValue={value}
          min={min}
          max={max}
          step={whole ? 1 : "any"}
          aria-describedby={hint}
          onBlur={(event) => {
            const text = event.currentTarget.value.trim();
            const next = Number(text);
            if (text !== "" && Number.isFinite(next) && next >= min && next <= max && (!whole || Number.isInteger(next))) {
              if (next !== value) onChange(next);
            } else {
              event.currentTarget.value = String(value);
            }
          }}
        />
      </label>
      <span id={hint} className={themeStyles.hint}>
        {t(whole ? "theme.number.whole" : "theme.number.invalid", { min, max })}
      </span>
    </div>
  );
}

function FontSelect({ label, value, onChange }: { label: string; value: FontId; onChange: (value: FontId) => void }) {
  return (
    <label className={themeStyles.field}>
      {label}
      <select value={value} onChange={(event) => onChange(event.currentTarget.value as FontId)}>
        {FONTS.map((id) => (
          <option key={id} value={id}>
            {FONT_FILES[id].name}
          </option>
        ))}
      </select>
    </label>
  );
}
