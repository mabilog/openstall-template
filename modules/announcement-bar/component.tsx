import type { ComponentType } from "react";
import type { ItemRootProps } from "@/builder/store/item";
import { t, type StoreData } from "@/builder/store/store-data";
import { Rotation } from "./rotation";
import styles from "./styles.module.css";

export type AnnouncementBarProps = {
  root: ItemRootProps;
  store: StoreData;
  blocks: ComponentType<{ className?: string }>;
  seconds: number;
  scheme?: "plain" | "tint" | "dark";
  /** In the editor every text stays in sight, to be picked and changed. */
  isEditing?: boolean;
};

/** A line above the header. Several texts take turns; a button stays beside them. */
export function AnnouncementBar({ root, store, blocks: Blocks, seconds, isEditing }: AnnouncementBarProps) {
  const inside = <Blocks className={styles.blocks} />;
  return (
    <section {...root} className={styles.bar} aria-label={t(store, "header.announcements")}>
      {isEditing ? (
        inside
      ) : (
        <Rotation item={root["data-item"]} seconds={seconds} pause={t(store, "header.pause")} play={t(store, "header.play")}>
          {inside}
        </Rotation>
      )}
    </section>
  );
}
