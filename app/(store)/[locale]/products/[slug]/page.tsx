import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { catalog } from "@/builder/catalog";
import { readContent } from "@/builder/content/read";
import { storeLocales } from "@/builder/store/locales";
import { aboutProduct, localize } from "@/builder/store/store-data";
import { pageMetadata } from "@/builder/store/page-metadata";
import { canStoreReviews } from "@/builder/store/review-form";
import { breadcrumbData, productData } from "@/builder/store/structured-data";
import { DataScript, loadStore, StoreView } from "../../store-page";

type Props = { params: Promise<{ locale: string; slug: string }> };

/** Every product that is in the store. A draft has no page. */
export async function generateStaticParams() {
  const [{ site }, products] = await Promise.all([readContent(), catalog.getProducts()]);
  return storeLocales(site).locales.flatMap((locale) => products.map(({ slug }) => ({ locale, slug })));
}

async function load({ params }: Props) {
  const { locale, slug } = await params;
  const { content, store } = await loadStore(locale);
  const product = store.products.find((candidate) => candidate.slug === slug);
  if (!product) notFound();
  return { content, product, store: { ...aboutProduct(store, content, product.id), ...(canStoreReviews() && { reviewForm: "open" as const }) } };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { content, product, store } = await load(props);
  return pageMetadata({ content, store, path: `products/${product.slug}`, seo: product.seo, name: product.name, description: [product.summary, product.description], image: product.photos[0] });
}

export default async function ProductPage(props: Props) {
  const { content, product, store } = await load(props);
  // Search engines may only be told about reviews that the page shows.
  const showsReviews = content.templates.product!.modules.some(({ type }) => type === "ProductReviews");
  const collection = store.collections.find(({ productIds }) => productIds.includes(product.id));
  return (
    <>
      <DataScript data={productData(store, product, showsReviews)} />
      <DataScript data={breadcrumbData(store, [...(collection ? [{ name: localize(store, collection.title), path: `collections/${collection.slug}` }] : []), { name: localize(store, product.name), path: `products/${product.slug}` }])} />
      <StoreView content={content} page={content.templates.product!} store={store} />
    </>
  );
}
