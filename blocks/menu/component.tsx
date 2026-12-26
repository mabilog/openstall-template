import type { ItemRootProps } from "@/builder/store/item";
import { isCurrent, linkProps, localize, t, type StoreData } from "@/builder/store/store-data";
import { Dropdown } from "./dropdown";
import styles from "./styles.module.css";

export type MenuProps = { root: ItemRootProps; store: StoreData; menu: string; look: "row" | "list" };

/** One of the store's menus. A link that leads nowhere any more is left out. */
export function Menu({ root, store, menu: wanted, look }: MenuProps) {
  const menu = store.site.menus.find(({ id }) => id === wanted);
  const draw = ({ id, label, link }: { id: string } & Pick<NonNullable<typeof menu>["links"][number], "label" | "link">) => ({ id, name: localize(store, label), link: linkProps(store, link), isCurrent: isCurrent(store, link) });
  const entries = (menu?.links ?? [])
    .map((entry) => ({ ...draw(entry), children: entry.children.map(draw).filter(({ link }) => link.href) }))
    .filter(({ link, children }) => link.href || children.length > 0);
  // The two menus every store has are named in the store's texts, in each language.
  const name = wanted === "main" ? t(store, "header.menu") : wanted === "footer" ? t(store, "footer.menu") : menu?.name;

  return (
    <nav {...root} className={styles.menu} data-look={look} aria-label={name} hidden={entries.length === 0}>
      <ul>
        {entries.map(({ id, name, link, isCurrent, children }) => {
          const current = isCurrent ? "page" : children.some((child) => child.isCurrent) ? "true" : undefined;
          const inside = (
            <ul>
              {children.map((child) => (
                <li key={child.id}>
                  <a {...child.link} aria-current={child.isCurrent ? "page" : undefined}>
                    {child.name}
                  </a>
                </li>
              ))}
            </ul>
          );
          return (
            <li key={id} className={styles.entry} data-has-more={children.length > 0 || undefined}>
              {link.href ? (
                <a {...link} aria-current={current}>
                  {name}
                </a>
              ) : (
                <span aria-current={current}>{name}</span>
              )}
              {children.length === 0 ? null : look === "list" ? inside : <Dropdown label={t(store, "header.more", { name })}>{inside}</Dropdown>}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
