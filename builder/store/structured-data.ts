import type { Product } from "@/builder/content/schemas";
import { CURRENCY_OF } from "./country";
import { plainLine } from "./page-metadata";
import { siteUrl } from "./site-url";
import { roundRating } from "./stars";
import { addressIn, hrefFor, localize, type StoreData } from "./store-data";

const full = (address: string) => new URL(address, siteUrl()).href;
/** For a <script>, which it cannot end early. */
const asText = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");

/** The product for search engines, priced for the store's default country. */
export function productData(store: StoreData, product: Product, showsReviews: boolean): string {
  const currency = CURRENCY_OF[store.site.countries.default];
  const url = full(hrefFor(store, { kind: "product", productId: product.id }) ?? "/");
  const rating = showsReviews ? store.ratings[product.id] : undefined;
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: localize(store, product.name),
    description: localize(store, product.summary) || plainLine(localize(store, product.description)) || undefined,
    image: product.photos.map(({ src }) => full(src)),
    url,
    ...(rating && {
      aggregateRating: { "@type": "AggregateRating", ratingValue: roundRating(rating.average), reviewCount: rating.count },
      review: store.reviews.map(({ name, rating: ratingValue, text: reviewBody, createdAt, language }) => ({
        "@type": "Review",
        author: { "@type": "Person", name },
        datePublished: createdAt,
        inLanguage: language,
        reviewBody,
        reviewRating: { "@type": "Rating", ratingValue },
      })),
    }),
    offers: product.variants.flatMap(({ id, sku, price, available }) => {
      const cents = price[currency];
      if (cents === null) return [];
      return {
        "@type": "Offer",
        sku: sku || undefined,
        url: `${url}?variant=${id}`,
        price: `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`,
        priceCurrency: currency,
        availability: `https://schema.org/${available ? "InStock" : "OutOfStock"}`,
      };
    }),
  };
  return asText(data);
}

/** The way from the home page to this one, for search engines. */
export function breadcrumbData(store: StoreData, trail: { name: string; path: string }[]): string {
  const home = { name: localize(store, store.pages.find(({ id }) => id === "home")?.title) || store.site.name, path: "" };
  const itemListElement = [home, ...trail].map(({ name, path }, index) => ({ "@type": "ListItem", position: index + 1, name, item: full(addressIn(store.locale, path)) }));
  return asText({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement });
}
