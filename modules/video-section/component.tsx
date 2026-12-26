import type { ComponentType } from "react";
import type { ItemRootProps } from "@/builder/store/item";
import section from "@/builder/store/section.module.css";

export type VideoSectionProps = {
  root: ItemRootProps;
  title: string;
  video: ComponentType<{ className?: string }>;
  scheme?: "plain" | "tint" | "dark";
  align: "left" | "center";
};

export function VideoSection({ root, title, video: Video, align }: VideoSectionProps) {
  return (
    <section {...root} className={section.section} data-align={align}>
      <div className={section.inner}>
        {title ? (
          <h2 data-part="heading" className={section.title}>
            {title}
          </h2>
        ) : null}
        <Video className={section.blocks} />
      </div>
    </section>
  );
}
