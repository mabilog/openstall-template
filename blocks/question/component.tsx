import type { ItemRootProps } from "@/builder/store/item";
import type { StoreData } from "@/builder/store/store-data";
import styles from "./styles.module.css";

export type QuestionProps = {
  root: ItemRootProps;
  store: StoreData;
  isEditing?: boolean;
  question: string;
  /** Formatted text, already cleaned by the builder. */
  answer: string;
};

/** The browser opens and closes it, and the answer stays in the page. Rows with the same name close one another. */
export function Question({ root, store, isEditing, question, answer }: QuestionProps) {
  const place = store.places?.[root["data-item"]];
  const isOpen = isEditing || (place?.index === 0 && place.settings.openFirst === "yes");
  return (
    <details {...root} className={styles.question} open={isOpen} name={!isEditing && place?.settings.oneOpen === "yes" ? `faq-${place.settings.id}` : undefined}>
      <summary data-part="question">{question}</summary>
      <div data-part="answer" className={styles.answer} dangerouslySetInnerHTML={{ __html: answer }} />
    </details>
  );
}
