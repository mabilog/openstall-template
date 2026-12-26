import type { Metadata } from "next";
import { collectionAddresses, collectionMetadata, CollectionPage } from "../../collection-page";

type Props = { params: Promise<{ locale: string; slug: string; page: string }> };

/** Page 2 and later, in the order shown first. Page 1 is the collection's own address. */
/** 1 is not a page here, and neither are "02" and "2.0". `NaN` leads to not found. */
const numberOf = (page: string) => (/^[1-9]\d{0,5}$/.test(page) && page !== "1" ? Number(page) : NaN);

export async function generateStaticParams() {
  return (await collectionAddresses()).flatMap(({ locale, slug, pages }) => Array.from({ length: pages - 1 }, (_, index) => ({ locale, slug, page: String(index + 2) })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug, page } = await params;
  return collectionMetadata(locale, slug, numberOf(page));
}

export default async function LaterPage({ params }: Props) {
  const { locale, slug, page } = await params;
  return <CollectionPage locale={locale} slug={slug} page={numberOf(page)} />;
}
