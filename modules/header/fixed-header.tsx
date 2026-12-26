"use client";

import { useEffect, useRef } from "react";

/** Tells the styles how high the header is, so that it never covers what a link or Tab leads to. `hides` moves it away while scrolling down. */
export function FixedHeader({ hides }: { hides: boolean }) {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const header = mark.current!.closest("header")!;
    const page = header.ownerDocument;
    const view = page.defaultView!;
    const sized = new ResizeObserver(() => page.documentElement.style.setProperty("--header-height", `${header.offsetHeight}px`));
    sized.observe(header);
    let last = view.scrollY;
    const onScroll = () => {
      const now = view.scrollY;
      header.toggleAttribute("data-away", hides && now > last && now > header.offsetHeight);
      last = now;
    };
    view.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      sized.disconnect();
      view.removeEventListener("scroll", onScroll);
      header.removeAttribute("data-away");
      page.documentElement.style.removeProperty("--header-height");
    };
  }, [hides]);
  return <span ref={mark} hidden />;
}
