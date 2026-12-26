import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { readContent } from "@/builder/content/read";
import { catalog } from "@/builder/catalog";
import { collectionPhoto, gridSettings, pageCount } from "@/builder/store/collection";
import { pageMetadata } from "@/builder/store/page-metadata";
import { storeLocales } from "@/builder/store/locales";
import { collectionPageHref, localize, t } from "@/builder/store/store-data";
import { breadcrumbData } from "@/builder/store/structured-data";
import { DataScript, loadStore, StoreView } from "../../store-page";

/** The addresses of all collections, with the number of pages each one has. */
export async function collectionAddresses(): Promise<{ locale: string; slug: string; pages: number }[]> {
  const [{ site, templates }, collections] = await Promise.all([readContent(), catalog.getCollections()]);
  const { perPage } = gridSettings(templates.collection!.modules);
  return storeLocales(site).locales.flatMap((locale) => collections.map(({ slug, productIds }) => ({ locale, slug, pages: pageCount(productIds.length, perPage) })));
}

async function load(locale: string, slug: string, page: number) {
  const { content, store } = await loadStore(locale);
  const collection = store.collections.find((candidate) => candidate.slug === slug);
  if (!collection || !(page >= 1 && page <= pageCount(collection.productIds.length, gridSettings(content.templates.collection!.modules).perPage))) notFound();
  return { content, collection, store: { ...store, current: { collectionId: collection.id, page } } };
}

export async function collectionMetadata(locale: string, slug: string, page: number): Promise<Metadata> {
  const { content, collection, store } = await load(locale, slug, page);
  const name = localize(store, collection.seo.title) || localize(store, collection.title);
  return pageMetadata({
    content,
    store,
    // An address with ?sort= is the same page.
    path: collectionPageHref(`collections/${collection.slug}`, page),
    seo: collection.seo,
    name: collection.title,
    title: page > 1 ? `${name}, ${t(store, "collection.page", { number: page })} | ${store.site.name}` : undefined,
    description: [collection.description],
    image: collectionPhoto(store, collection),
  });
}

export async function CollectionPage({ locale, slug, page }: { locale: string; slug: string; page: number }) {
  const { content, collection, store } = await load(locale, slug, page);
  return (
    <>
      <DataScript data={breadcrumbData(store, [{ name: localize(store, collection.title), path: `collections/${collection.slug}` }])} />
      <StoreView content={content} page={content.templates.collection!} store={store} />
    </>
  );
}
