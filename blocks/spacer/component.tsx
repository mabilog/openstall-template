import type { ItemRootProps } from "@/builder/store/item";
import styles from "./styles.module.css";

type Step = "small" | "medium" | "large" | "huge";
export type SpacerProps = { root: ItemRootProps; height: Step; heightMobile: Step };

export function Spacer({ root, height, heightMobile }: SpacerProps) {
  return <div {...root} className={styles.spacer} data-height={height} data-height-mobile={heightMobile} aria-hidden="true" />;
}
