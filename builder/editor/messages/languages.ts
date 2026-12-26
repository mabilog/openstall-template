import en from "./en.json";
import fr from "./fr.json";
import puckFr from "./puck-fr.json";

export type MessageKey = keyof typeof en;
type EditorLanguage = {
  /** In its own language. */
  name: string;
  text: Record<MessageKey, string>;
  /** Puck's own labels. Its English ones are built in. */
  puck: Partial<Record<keyof typeof puckFr, string>>;
};

/** To add a language: write its two files and add it here. A text that is missing fails the type check. */
const languages: Record<string, EditorLanguage> = {
  en: { name: "English", text: en, puck: {} },
  fr: { name: "Français", text: fr, puck: puckFr },
};

/** Marks a text, so that tests/french.spec.ts can find the ones that do not come from these files. */
export const mark = (text: string) => `⟦${text}⟧`;
export const MARKED = "zz";
const marked = <T extends Record<string, string>>(texts: T) => Object.fromEntries(Object.entries(texts).map(([key, text]) => [key, mark(text)])) as T;
if (process.env.NODE_ENV !== "production") languages[MARKED] = { name: MARKED, text: marked(en), puck: marked(puckFr) };

export const EDITOR_LANGUAGES: Readonly<Record<string, EditorLanguage>> = languages;
