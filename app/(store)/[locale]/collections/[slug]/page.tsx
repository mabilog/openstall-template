import type { Metadata } from "next";
import { collectionAddresses, collectionMetadata, CollectionPage } from "./collection-page";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateStaticParams() {
  return (await collectionAddresses()).map(({ locale, slug }) => ({ locale, slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  return collectionMetadata(locale, slug, 1);
}

export default async function FirstPage({ params }: Props) {
  const { locale, slug } = await params;
  return <CollectionPage locale={locale} slug={slug} page={1} />;
}
