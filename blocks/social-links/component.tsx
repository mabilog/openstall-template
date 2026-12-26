import type { ReactNode } from "react";
import type { ItemRootProps } from "@/builder/store/item";
import { linkProps, t, type StoreData } from "@/builder/store/store-data";
import { NETWORKS, type NetworkId } from "./networks";
import styles from "./styles.module.css";

type Link = Parameters<typeof linkProps>[1];
export type SocialLinksProps = { root: ItemRootProps; store: StoreData } & Record<NetworkId, Link>;

/** Simple drawings of our own, so nothing is loaded from the networks. */
const ICONS: Record<NetworkId, ReactNode> = {
  instagram: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4.5" />
      <circle cx="12" cy="12" r="3.6" />
      <path d="M16.5 7.5h.01" strokeLinecap="round" />
    </>
  ),
  facebook: <path d="M12.5 21V9a3 3 0 0 1 3-3H17M9 12.5h7" />,
  tiktok: <path d="M13.5 4v11a3.5 3.5 0 1 1-3.5-3.5M13.5 4c.3 2.7 2.2 4.5 5 4.7" />,
  youtube: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="3.5" />
      <path d="m10.5 9.5 4 2.5-4 2.5z" fill="currentColor" />
    </>
  ),
  pinterest: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m10 18 2-8.5M9.2 13c-1.6-3 .4-5.5 3-5.5s4 1.9 3.5 4.3c-.5 2.2-3 3-4.3 1.5" />
    </>
  ),
  x: <path d="m5 5 14 14M19 5 5 19" />,
};

/** The store's pages elsewhere. A network without an address is left out. */
export function SocialLinks({ root, store, ...links }: SocialLinksProps) {
  const shown = NETWORKS.flatMap(({ id, name }) => {
    const link = links[id];
    return link?.kind === "url" ? [{ id, name, link: linkProps(store, link) }] : [];
  });
  return (
    <ul {...root} className={styles.links} hidden={shown.length === 0}>
      {shown.map(({ id, name, link }) => (
        <li key={id}>
          <a {...link} aria-label={t(store, "footer.social", { store: store.site.name, network: name })}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              {ICONS[id]}
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
