import type { ComponentType } from "react";
import type { ItemRootProps } from "@/builder/store/item";
import section from "@/builder/store/section.module.css";
import styles from "./styles.module.css";

export type FaqProps = {
  root: ItemRootProps;
  title: string;
  questions: ComponentType<{ className?: string }>;
  openFirst: "yes" | "no";
  oneOpen: "yes" | "no";
  scheme?: "plain" | "tint" | "dark";
  align: "left" | "center";
};

/** Each question reads `openFirst` and `oneOpen` from store.places. */
export function Faq({ root, title, questions: Questions, align }: FaqProps) {
  return (
    <section {...root} className={section.section} data-align={align}>
      <div className={section.inner}>
        {title ? (
          <h2 data-part="heading" className={section.title}>
            {title}
          </h2>
        ) : null}
        <Questions className={styles.questions} />
      </div>
    </section>
  );
}
