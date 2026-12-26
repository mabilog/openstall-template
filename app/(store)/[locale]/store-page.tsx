import { Render } from "@puckeditor/core/rsc";
import { notFound } from "next/navigation";
import { catalog } from "@/builder/catalog";
import { onlyKnown, toPuck } from "@/builder/content/puck-data";
import { readContent } from "@/builder/content/read";
import type { Content, PageFile, TemplateFile } from "@/builder/content/schemas";
import { definitions } from "@/builder/store/definitions";
import { fontUrl } from "@/builder/store/fonts";
import { localeOf } from "@/builder/store/locales";
import { pageFacts } from "@/builder/store/page-facts";
import { storeConfig } from "@/builder/store/render-config";
import { buildStoreData, storeMetadata, type StoreData } from "@/builder/store/store-data";
import { themeFonts } from "@/builder/store/theme-css";

/** The content and store data for one address. A language that is not shown is a 404. */
export async function loadStore(asked: string): Promise<{ content: Content; store: StoreData }> {
  const content = await readContent();
  const locale = localeOf(content.site, asked);
  if (!locale) notFound();
  const [products, collections] = await Promise.all([catalog.getProducts(), catalog.getCollections()]);
  return { content, store: buildStoreData(content, { locale, products, collections }) };
}

const isKnown = (type: string) => type in definitions;

/** A page or template with the header and footer. */
export function StoreView({ content: { layout }, page, store }: { content: Content; page: PageFile | TemplateFile; store: StoreData }) {
  const data = toPuck(
    { ...page, modules: onlyKnown(page.modules, isKnown) },
    { ...layout, before: onlyKnown(layout.before, isKnown), after: onlyKnown(layout.after, isKnown) },
  );
  return (
    <>
      {themeFonts(store.theme).map((id) => (
        <link key={id} rel="preload" href={fontUrl(id)} as="font" type="font/woff2" crossOrigin="anonymous" />
      ))}
      <Render config={storeConfig} data={data} metadata={storeMetadata({ ...store, ...pageFacts(page.modules) })} />
    </>
  );
}

/** Structured data for search engines. The makers of `data` see to it that it cannot end the script early. */
export const DataScript = ({ data }: { data: string }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: data }} />;
