import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { readContent } from "@/builder/content/read";
import { storeLocales } from "@/builder/store/locales";
import { firstOf, pageMetadata } from "@/builder/store/page-metadata";
import { hasText, hrefFor, localize } from "@/builder/store/store-data";
import { breadcrumbData } from "@/builder/store/structured-data";
import { DataScript, loadStore, StoreView } from "../store-page";

type Props = { params: Promise<{ locale: string; slug?: string[] }> };

/** Every page in every shown language, and every old address that leads to one. Anything else is drawn as not found, once. */
export async function generateStaticParams() {
  const content = await readContent();
  const { locales } = storeLocales(content.site);
  const slugs = [...Object.values(content.pages).map(({ slug }) => slug), ...content.site.redirects.map(({ from }) => from)];
  return locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug: slug ? [slug] : [] })));
}

async function load({ params }: Props) {
  const { locale, slug: parts } = await params;
  const slug = parts?.join("/") ?? "";
  const { content, store } = await loadStore(locale);
  const page = Object.values(content.pages).find((candidate) => candidate.slug === slug);
  return { slug, content, page, store: { ...store, current: page ? { pageId: page.id } : {} } };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { page, store, slug, content } = await load(props);
  if (!page) return {};
  const first = firstOf(page.modules);
  const title = page.id === "home" && !hasText(localize(store, page.seo.title)) ? store.site.name : undefined;
  const metadata = pageMetadata({ content, store, path: slug, seo: page.seo, name: page.title, title, description: [first.text], image: first.image });
  return page.hidden ? { ...metadata, robots: { index: false } } : metadata;
}

export default async function StorePage(props: Props) {
  const { slug, page, content, store } = await load(props);
  if (!page) {
    const old = content.site.redirects.find(({ from }) => from === slug);
    const target = old && hrefFor(store, old.to);
    if (target) redirect(target);
    notFound();
  }
  return (
    <>
      {page.id === "home" ? null : <DataScript data={breadcrumbData(store, [{ name: localize(store, page.title), path: page.slug }])} />}
      <StoreView content={content} page={page} store={store} />
    </>
  );
}
