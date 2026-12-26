import type { Metadata } from "next";
import { readContent } from "@/builder/content/read";
import { storeLocales } from "@/builder/store/locales";
import { t } from "@/builder/store/store-data";
import { loadStore, StoreView } from "../store-page";

type Props = { params: Promise<{ locale: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  return storeLocales((await readContent()).site).locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { store } = await loadStore((await params).locale);
  // Every shopper's cart is their own, so there is nothing to find.
  return { title: `${t(store, "cart.title")} | ${store.site.name}`, robots: { index: false } };
}

export default async function CartPage({ params }: Props) {
  const { content, store } = await loadStore((await params).locale);
  return <StoreView content={content} page={content.templates.cart!} store={{ ...store, current: { path: "cart" } }} />;
}
