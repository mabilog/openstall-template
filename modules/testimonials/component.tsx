import type { ComponentType } from "react";
import type { ItemRootProps } from "@/builder/store/item";
import section from "@/builder/store/section.module.css";

export type TestimonialsProps = {
  root: ItemRootProps;
  title: string;
  cards: ComponentType<{ className?: string }>;
  columns: 1 | 2 | 3;
  scheme?: "plain" | "tint" | "dark";
  align: "left" | "center";
};

export function Testimonials({ root, title, cards: Cards, columns, align }: TestimonialsProps) {
  return (
    <section {...root} className={section.section} data-align={align} data-columns={columns}>
      <div className={section.inner}>
        {title ? (
          <h2 data-part="heading" className={section.title}>
            {title}
          </h2>
        ) : null}
        <Cards className={section.columns} />
      </div>
    </section>
  );
}
