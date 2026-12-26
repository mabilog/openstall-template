import type { ItemRootProps } from "@/builder/store/item";
import { ICONS } from "./icons";
import styles from "./styles.module.css";

export type IconProps = { root: ItemRootProps; icon: string; size: number; name: string };

/** Without a name it is decoration, and a screen reader passes over it. */
export function Icon({ root, icon, size, name }: IconProps) {
  const shapes = Object.hasOwn(ICONS, icon) ? ICONS[icon]!.shapes : "";
  return (
    <div {...root} className={styles.icon}>
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...(name ? { role: "img", "aria-label": name } : { "aria-hidden": true })}
        dangerouslySetInnerHTML={{ __html: shapes }}
      />
    </div>
  );
}
