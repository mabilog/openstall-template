import { useSyncExternalStore } from "react";
import { definitions } from "@/builder/store/definitions";
import type { AnyItemDefinition, Label, Setting } from "@/builder/store/item-definition";
import { EDITOR_LANGUAGES, mark, MARKED, type MessageKey } from "./languages";

export type { MessageKey } from "./languages";
export type EditorText = (key: MessageKey, values?: Record<string, string | number>) => string;

/** The language of the editor itself. It is kept in this browser, apart from the language of the store's text. */
const KEY = "openstall:language";
const CHANGED = "openstall:language-changed";

function readLanguage(): string {
  const wanted = [localStorage.getItem(KEY), ...navigator.languages.map((tag) => tag.split("-")[0])];
  return wanted.find((language) => language && Object.hasOwn(EDITOR_LANGUAGES, language)) ?? "en";
}

export function setEditorLanguage(language: string): void {
  localStorage.setItem(KEY, language);
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(listener: () => void) {
  // "storage" is a change made in another tab.
  const events = [CHANGED, "storage"];
  events.forEach((event) => window.addEventListener(event, listener));
  return () => events.forEach((event) => window.removeEventListener(event, listener));
}

export const useEditorLanguage = (): string => useSyncExternalStore(subscribe, readLanguage, () => "en");

/** One result per language, so that hooks which depend on it do not run again on every draw. */
function perLanguage<T>(make: (language: string) => T): (language: string) => T {
  const made = new Map<string, T>();
  return (language) => {
    if (!made.has(language)) made.set(language, make(language));
    return made.get(language)!;
  };
}

export const textIn = perLanguage((language): EditorText => {
  const { text } = EDITOR_LANGUAGES[language]!;
  return (key, values = {}) => text[key].replace(/\{(\w+)\}/g, (slot, name: string) => String(values[name] ?? slot));
});
export const useEditorText = (): EditorText => textIn(useEditorLanguage());

/** A label from a settings.ts. One written in a single language is shown as it is. */
const labelIn = perLanguage((language) => (label: Label): string => {
  if (typeof label === "string") return label;
  return language === MARKED ? mark(label.en) : (label[language] ?? label.en);
});
export const useLabel = () => labelIn(useEditorLanguage());

/** Every module and block, with its labels in the editor's language. */
export const definitionsIn = perLanguage((language) => {
  const label = labelIn(language);
  const each = <From, To>(record: Record<string, From>, change: (value: From) => To) => Object.fromEntries(Object.entries(record).map(([key, value]) => [key, change(value)]));
  const settingIn = (setting: Setting): Setting<string> => {
    const own = { label: label(setting.label), ...("note" in setting && setting.note && { note: label(setting.note) }) };
    if (!("options" in setting)) return { ...setting, ...own } as Setting<string>;
    return { ...setting, ...own, options: setting.options.map((option) => ({ ...option, label: label(option.label) })) } as Setting<string>;
  };
  return each(definitions as Record<string, AnyItemDefinition>, (definition): AnyItemDefinition<string> => ({
    ...definition,
    label: label(definition.label),
    content: each(definition.content, settingIn),
    style: each(definition.style ?? {}, settingIn),
    parts: each(definition.parts ?? {}, label),
  }));
});
export const useDefinitions = (): Record<string, AnyItemDefinition<string>> => definitionsIn(useEditorLanguage());

/** Dates and times in the editor's language, in the way of the person's own country where the browser knows it. */
export function useDateText(): (date: string | Date, options?: Intl.DateTimeFormatOptions) => string {
  const language = useEditorLanguage();
  return (date, options = { dateStyle: "medium", timeStyle: "short" }) => {
    const own = navigator.languages.find((tag) => tag.split("-")[0] === language) ?? language;
    return new Date(date).toLocaleString(own, options);
  };
}

/** For a code the server sent, which may be newer than this text. */
export const errorText = (t: EditorText, code: string): string => {
  const key = `error.${code}`;
  return t(key in EDITOR_LANGUAGES.en!.text ? (key as MessageKey) : "error.unknown");
};
