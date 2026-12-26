import type { ComponentType } from "react";
import type { ItemRootProps } from "@/builder/store/item";
import { t, type StoreData } from "@/builder/store/store-data";
import { Drawer } from "./drawer";
import { FixedHeader } from "./fixed-header";
import styles from "./styles.module.css";

type Slot = ComponentType<{ className?: string }>;

export type HeaderProps = {
  root: ItemRootProps;
  store: StoreData;
  logo: Slot;
  panel: Slot;
  blocks: Slot;
  logoPlace: "left" | "center";
  fixed: "never" | "always" | "up";
  line: "shown" | "none";
  scheme?: "plain" | "tint" | "dark";
};

/** On a phone or tablet the panel, with the menu and the switchers, waits behind a button. The logo, search and cart always show. */
export function Header({ root, store, logo: Logo, panel: Panel, blocks: Blocks, logoPlace, fixed, line }: HeaderProps) {
  return (
    <header {...root} className={styles.header} data-fixed={fixed} data-line={line}>
      <div className={styles.inner} data-logo={logoPlace}>
        <Logo className={styles.logo} />
        <Drawer label={t(store, "header.drawer")} close={t(store, "header.close")}>
          <Panel className={styles.panel} />
        </Drawer>
        <Blocks className={styles.blocks} />
      </div>
      {fixed === "always" || fixed === "up" ? <FixedHeader hides={fixed === "up"} /> : null}
    </header>
  );
}
