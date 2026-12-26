"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import styles from "./styles.module.css";

/**
 * On a wide screen, only a box. On a narrow one it is a drawer that a button opens. It is a popover, so the browser
 * opens it without JavaScript, closes it with Escape or a press beside it, and puts it over everything else.
 */
export function Drawer({ label, close, children }: { label: string; close: string; children: ReactNode }) {
  const id = useId();
  const drawer = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const own = drawer.current!;
    // A turned tablet can show the whole header.
    const wide = own.ownerDocument.defaultView!.matchMedia("(min-width: 1024px)");
    const shut = () => own.hidePopover();
    wide.addEventListener("change", shut);
    return () => wide.removeEventListener("change", shut);
  }, []);

  const keepFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab" || !isOpen) return;
    const all = [...event.currentTarget.querySelectorAll<HTMLElement>("a[href], button, select, summary")].filter((element) => element.checkVisibility({ visibilityProperty: true }));
    const [from, to] = event.shiftKey ? [all[0], all.at(-1)] : [all.at(-1), all[0]];
    if (event.target !== from) return;
    event.preventDefault();
    to?.focus();
  };

  return (
    <>
      <button ref={opener} type="button" className={styles.open} data-part="menu-button" aria-label={label} aria-haspopup="dialog" popoverTarget={id}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M3 6h18M3 12h18M3 18h18" />
        </svg>
      </button>
      <div
        ref={drawer}
        id={id}
        popover="auto"
        className={styles.drawer}
        data-part="menu"
        role={isOpen ? "dialog" : undefined}
        aria-modal={isOpen || undefined}
        aria-label={isOpen ? label : undefined}
        onKeyDown={keepFocus}
        onClick={(event) => {
          // Going back would otherwise show the page with the drawer open.
          if ((event.target as HTMLElement).closest("a")) event.currentTarget.hidePopover();
        }}
        onToggle={(event) => {
          // A dropdown inside tells about itself too.
          if (event.target !== event.currentTarget) return;
          const opens = event.newState === "open";
          setIsOpen(opens);
          if (opens) closer.current?.focus();
          else if (event.currentTarget.ownerDocument.activeElement === event.currentTarget.ownerDocument.body) opener.current?.focus();
        }}
      >
        <button ref={closer} type="button" className={styles.close} aria-label={close} popoverTarget={id} popoverTargetAction="hide">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="m5 5 14 14M19 5 5 19" />
          </svg>
        </button>
        {children}
      </div>
    </>
  );
}
