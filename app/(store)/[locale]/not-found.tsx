import { locale } from "next/root-params";
import { localize } from "@/builder/store/store-data";
import { loadStore, StoreView } from "./store-page";

/**
 * Next.js answers with status 404 and tells search engines not to keep the address. It draws this page in the browser,
 * where `generateMetadata` would leave the title empty, so the title is part of the page.
 */
export default async function NotFoundPage() {
  const { content, store } = await loadStore((await locale()) ?? "");
  const page = content.templates["not-found"]!;
  const message = page.modules.find(({ type }) => type === "NotFoundMessage");
  return (
    <>
      <title>{`${localize(store, message?.props.title as Parameters<typeof localize>[1])} | ${store.site.name}`}</title>
      <StoreView content={content} page={page} store={store} />
    </>
  );
}
