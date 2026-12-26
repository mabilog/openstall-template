"use client";

import { useState, type DragEvent } from "react";
import { canNest, dropLink, moveLink, nestLink, removeLink, rowsOf, setLink, unnestLink, type MenuLink } from "@/builder/content/edit-menus";
import { newId } from "@/builder/content/edit-products";
import { localize } from "@/builder/store/store-data";
import { useEditorContext } from "../editor-context";
import { LocalizedField } from "../fields/fields";
import fields from "../fields/fields.module.css";
import { LinkField } from "../fields/link-field";
import { RowButtons } from "../fields/list-fields";
import { useEditorText } from "../messages/use-editor-text";
import { changeSite } from "../state/site";
import { Dialog } from "./dialog";
import styles from "./screens.module.css";
import shop from "./shop.module.css";

/** The header and the footer show these two, so they stay. */
const FIXED_MENUS = ["main", "footer"];

export function MenusScreen({ onClose }: { onClose: () => void }) {
  const t = useEditorText();
  const { content } = useEditorContext();
  const { menus } = content.site;
  const [openId, setOpenId] = useState("main");
  const [name, setName] = useState("");
  const menu = menus.find(({ id }) => id === openId) ?? menus[0];

  const add = () => {
    const id = newId("menu");
    changeSite((now) => ({ ...now, menus: [...now.menus, { id, name: name.trim(), links: [] }] }));
    setOpenId(id);
    setName("");
  };
  const remove = () => {
    if (menu && window.confirm(t("menus.deleteConfirm", { name: menu.name }))) changeSite((now) => ({ ...now, menus: now.menus.filter(({ id }) => id !== menu.id) }));
  };

  return (
    <Dialog title={t("menus")} onClose={onClose} wide>
      <div className={shop.head}>
        <div className={styles.row} role="group" aria-label={t("menus")}>
          {menus.map(({ id, name: own }) => (
            <button key={id} type="button" aria-pressed={id === menu?.id} className={id === menu?.id ? styles.primary : undefined} onClick={() => setOpenId(id)}>
              {own || t("untitled")}
            </button>
          ))}
        </div>
      </div>
      {menu ? (
        <div className={shop.form}>
          <div className={styles.row}>
            <label>
              {t("menus.name")} <input value={menu.name} maxLength={60} onChange={(event) => { const next = event.currentTarget.value; changeSite((now) => ({ ...now, menus: now.menus.map((entry) => (entry.id === menu.id ? { ...entry, name: next } : entry)) })); }} />
            </label>
            {FIXED_MENUS.includes(menu.id) ? null : (
              <button type="button" onClick={remove}>
                {t("menus.delete")}
              </button>
            )}
          </div>
          <MenuLinks key={menu.id} menuId={menu.id} links={menu.links} />
        </div>
      ) : null}
      <form
        className={styles.row}
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim()) add();
        }}
      >
        <input aria-label={t("menus.newName")} placeholder={t("menus.newName")} value={name} maxLength={60} onChange={(event) => setName(event.currentTarget.value)} />
        <button disabled={!name.trim()}>{t("menus.add")}</button>
      </form>
    </Dialog>
  );
}

function MenuLinks({ menuId, links }: { menuId: string; links: MenuLink[] }) {
  const t = useEditorText();
  const { store } = useEditorContext();
  const [dragged, setDragged] = useState<string | null>(null);
  const [over, setOver] = useState<{ id: string; place: "before" | "after" } | null>(null);
  const change = (next: (now: MenuLink[]) => MenuLink[]) => changeSite((now) => ({ ...now, menus: now.menus.map((menu) => (menu.id === menuId ? { ...menu, links: next(menu.links) } : menu)) }));

  const dragOver = (event: DragEvent, id: string) => {
    if (!dragged) return;
    event.preventDefault();
    const { top, height } = event.currentTarget.getBoundingClientRect();
    setOver({ id, place: event.clientY < top + height / 2 ? "before" : "after" });
  };
  const stop = () => {
    setDragged(null);
    setOver(null);
  };

  return (
    <>
      <p className={styles.note}>{t("menus.help")}</p>
      {links.length === 0 ? <p>{t("menus.empty")}</p> : null}
      <ul className={shop.links}>
        {rowsOf(links).map(({ link, depth }) => {
          const siblings: { id: string }[] = depth === 0 ? links : links.find(({ children }) => children.some(({ id }) => id === link.id))!.children;
          const name = localize(store, link.label) || t("untitled");
          return (
            <li
              key={link.id}
              data-depth={depth}
              data-over={over?.id === link.id ? over.place : undefined}
              onDragOver={(event) => dragOver(event, link.id)}
              onDrop={(event) => {
                event.preventDefault();
                if (dragged && over) change((now) => dropLink(now, dragged, over.id, over.place));
                stop();
              }}
            >
              <span
                className={shop.handle}
                draggable
                aria-hidden
                title={t("menus.drag")}
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", name);
                  event.dataTransfer.setDragImage(event.currentTarget.parentElement!, 0, 0);
                  setDragged(link.id);
                }}
                onDragEnd={stop}
              >
                ⠿
              </span>
              <div className={fields.stack}>
                <LocalizedField label={t("field.label")} value={link.label} onChange={(label) => change((now) => setLink(now, link.id, { label }))} />
                <LinkField label={t("link.kind")} value={link.link} onChange={(next) => change((now) => setLink(now, link.id, { link: next }))} />
              </div>
              <span className={shop.linkButtons}>
                <RowButtons
                  name={name}
                  index={siblings.findIndex(({ id }) => id === link.id)}
                  count={siblings.length}
                  onMove={(step) => change((now) => moveLink(now, link.id, step))}
                  onRemove={() => (link.children.length === 0 || window.confirm(t("menus.removeConfirm", { name, count: link.children.length }))) && change((now) => removeLink(now, link.id))}
                />
                {depth === 1 ? (
                  <button type="button" aria-label={t("menus.outOf", { name })} onClick={() => change((now) => unnestLink(now, link.id))}>
                    {t("menus.out")}
                  </button>
                ) : canNest(links, link.id) ? (
                  <button type="button" aria-label={t("menus.intoOf", { name })} onClick={() => change((now) => nestLink(now, link.id))}>
                    {t("menus.into")}
                  </button>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
      <div className={styles.row}>
        <button type="button" onClick={() => change((now) => [...now, { id: newId("link"), label: {}, link: { kind: "page", pageId: "home" }, children: [] }])}>
          {t("menus.addLink")}
        </button>
      </div>
    </>
  );
}
