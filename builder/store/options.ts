/** Leaving a block's alignment unset means "follow the module". */
export const alignOptions = [
  { label: { en: "Left", fr: "Gauche" }, value: "left" },
  { label: { en: "Center", fr: "Centre" }, value: "center" },
  { label: { en: "Right", fr: "Droite" }, value: "right" },
];

export const moduleAlignOptions = alignOptions.slice(0, 2);

export const schemeOptions = [
  { label: { en: "Plain", fr: "Neutre" }, value: "plain" },
  { label: { en: "Tint", fr: "Teinté" }, value: "tint" },
  { label: { en: "Dark", fr: "Foncé" }, value: "dark" },
];

export const numberOptions = (...values: number[]) => values.map((value) => ({ label: String(value), value }));
export const percentOptions = (...values: number[]) => values.map((value) => ({ label: `${value}%`, value }));

export const yesNoOptions = [
  { label: { en: "Yes", fr: "Oui" }, value: "yes" },
  { label: { en: "No", fr: "Non" }, value: "no" },
];

export const shapeOptions = [
  { label: { en: "As the photo is", fr: "Comme la photo" }, value: "natural" },
  { label: { en: "Square", fr: "Carrée" }, value: "square" },
  { label: { en: "Tall", fr: "Haute" }, value: "portrait" },
  { label: { en: "Wide", fr: "Large" }, value: "landscape" },
  { label: { en: "Circle", fr: "Cercle" }, value: "circle" },
];
export type Shape = "natural" | "square" | "portrait" | "landscape" | "circle";

/** For text on a photo. */
export const darkenSetting = {
  type: "select" as const,
  label: { en: "Darken the photo", fr: "Assombrir la photo" },
  options: percentOptions(0, 10, 20, 30, 40, 50, 60, 70, 80),
  note: { en: "The editor cannot measure a photo. Look at the preview, and darken it until the text is easy to read.", fr: "L’éditeur ne peut pas mesurer une photo. Regardez l’aperçu et assombrissez-la jusqu’à ce que le texte se lise bien." },
};
