import type { ComponentType } from "react";
import type { ItemRootProps } from "@/builder/store/item";
import styles from "./styles.module.css";

type Slot = ComponentType<{ className?: string }>;

export type MulticolumnProps = {
  root: ItemRootProps;
  columns: 2 | 3 | 4;
  columnsMobile: 1 | 2;
  column1: Slot;
  column2: Slot;
  column3: Slot;
  column4: Slot;
  scheme?: "plain" | "tint" | "dark";
  align: "left" | "center";
};

export function Multicolumn({
  root,
  columns,
  columnsMobile,
  column1,
  column2,
  column3,
  column4,
  align,
}: MulticolumnProps) {
  const shown = [column1, column2, column3, column4].slice(0, columns);
  return (
    <section
      {...root}
      className={styles.multicolumn}
      data-align={align}
      data-columns={columns}
      data-columns-mobile={columnsMobile}
    >
      <div data-part="columns" className={styles.grid}>
        {shown.map((Column, index) => (
          <Column key={index} className={styles.column} />
        ))}
      </div>
    </section>
  );
}
