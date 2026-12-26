import type { ComponentType } from "react";
import type { ItemRootProps } from "@/builder/store/item";
import section from "@/builder/store/section.module.css";
import styles from "./styles.module.css";

export type CustomSectionProps = {
  root: ItemRootProps;
  blocks: ComponentType<{ className?: string }>;
  direction: "row" | "column";
  gap: "small" | "medium" | "large";
  scheme?: "plain" | "tint" | "dark";
  align: "left" | "center";
};

export function CustomSection({ root, blocks: Blocks, direction, gap, align }: CustomSectionProps) {
  return (
    <section {...root} className={`${section.section} ${styles.custom}`} data-align={align} data-direction={direction} data-gap={gap}>
      <div className={section.inner}>
        <Blocks className={`${section.blocks} ${styles.blocks}`} />
      </div>
    </section>
  );
}
