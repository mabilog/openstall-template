import button from "@/blocks/button/styles.module.css";
import type { ItemRootProps } from "@/builder/store/item";
import section from "@/builder/store/section.module.css";
import { linkProps, type StoreData } from "@/builder/store/store-data";
import styles from "./styles.module.css";

export type NotFoundMessageProps = {
  root: ItemRootProps;
  store: StoreData;
  isEditing?: boolean;
  title: string;
  /** Formatted text, already cleaned by the builder. */
  text: string;
  label: string;
  link: Parameters<typeof linkProps>[1];
  scheme?: "plain" | "tint" | "dark";
  align: "left" | "center";
};

export function NotFoundMessage({ root, store, isEditing, title, text, label, link, align }: NotFoundMessageProps) {
  const target = linkProps(store, link);
  return (
    <section {...root} className={`${section.section} ${styles.message}`} data-align={align}>
      <div className={`${section.inner} ${section.blocks}`}>
        <h1 data-part="heading">{title}</h1>
        <div data-part="text" className={styles.text} dangerouslySetInnerHTML={{ __html: text }} />
        {label && (target.href || isEditing) ? (
          <a {...target} className={button.button} data-look="filled" data-part="button">
            {label}
          </a>
        ) : null}
      </div>
    </section>
  );
}
