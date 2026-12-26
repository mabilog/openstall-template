import type { ComponentType } from "react";
import type { ItemRootProps } from "@/builder/store/item";
import section from "@/builder/store/section.module.css";

export type RichTextProps = {
  root: ItemRootProps;
  blocks: ComponentType<{ className?: string }>;
  scheme?: "plain" | "tint" | "dark";
  align: "left" | "center";
};

/** Its content width is the shared width setting, which starts narrow here. */
export function RichText({ root, blocks: Blocks, align }: RichTextProps) {
  return (
    <section {...root} className={section.section} data-align={align}>
      <div className={section.inner}>
        <Blocks className={section.blocks} />
      </div>
    </section>
  );
}
