import type { MetadataRoute } from "next";
import { catalog } from "@/builder/catalog";
import { readContent } from "@/builder/content/read";
import type { Localized } from "@/builder/content/schemas";
import { languageLinks } from "@/builder/store/page-metadata";
import { siteUrl } from "@/builder/store/site-url";

export const dynamic = "force-static";

/** Every page, product and collection, once per language it is written in. The cart and the search are not for search engines, a draft has no page, and a hidden page is only for who knows its address. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [content, products, collections] = await Promise.all([readContent(), catalog.getProducts(), catalog.getCollections()]);
  const full = (address: string) => new URL(address, siteUrl()).href;
  const all: { path: string; titles: Localized[] }[] = [
    ...Object.values(content.pages).filter(({ hidden }) => !hidden).map(({ slug, title, seo }) => ({ path: slug, titles: [title, seo.title] })),
    ...collections.map(({ slug, title, seo }) => ({ path: `collections/${slug}`, titles: [title, seo.title] })),
    ...products.map(({ slug, name, seo }) => ({ path: `products/${slug}`, titles: [name, seo.title] })),
  ];
  return all.flatMap(({ path, titles }) => {
    const languages = Object.fromEntries(Object.entries(languageLinks(content, path, titles)).map(([language, address]) => [language, full(address)]));
    return [...new Set(Object.values(languages))].map((url) => ({ url, alternates: { languages } }));
  });
}
