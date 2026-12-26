import type { Item } from "./schemas";

const visibility = { desktop: true, tablet: true, mobile: true };
const size = (desktop: number) => ({ textSize: { desktop, tablet: "auto" as const, mobile: "auto" as const } });
const block = (type: string, props: Record<string, unknown> = {}): Item => ({ type, props: { id: `${type}-start`, visibility, ...props } });

/** The layout each template starts with. An older store gets it with the migration to version 2 of the format. */
export const starterTemplates: Record<string, () => Item[]> = {
  product: () => [
    block("ProductDetails", {
      images: [block("ProductImages")],
      details: [
        block("ProductTitle", size(40)),
        block("ProductRating", size(16)),
        block("ProductPrice", size(22)),
        block("OptionPicker"),
        block("Quantity"),
        block("AddToCart", size(16)),
        block("ProductDescription", size(16)),
        block("ExtraDetails"),
        block("ProductSku", size(14)),
      ],
      side: "left",
      size: "medium",
      sticky: "yes",
      style: { scheme: "plain" },
    }),
    block("ProductReviews", { heading: { en: "Reviews", fr: "Avis" }, first: 6, showBars: "yes", showPhotos: "yes", style: { scheme: "plain" } }),
    block("RelatedProducts", { heading: { en: "You may also like", fr: "Vous aimerez aussi" }, most: 4, style: { scheme: "plain" } }),
  ],
  collection: () => [block("CollectionGrid", { perPage: 12, order: "relevant", sorting: "yes", columns: 3, columnsMobile: 2, style: { scheme: "plain" } })],
  search: () => [
    block("SearchResults", {
      emptyText: { en: "Try another word, or have a look at these.", fr: "Essayez un autre mot, ou jetez un œil à ceci." },
      fallback: null,
      style: { scheme: "plain" },
    }),
  ],
  "not-found": () => [
    block("NotFoundMessage", {
      title: { en: "We cannot find this page", fr: "Cette page est introuvable" },
      text: { en: "<p>It may have moved, or the address may have a typing mistake.</p>", fr: "<p>Elle a peut-être changé d’adresse, ou l’adresse contient une faute de frappe.</p>" },
      label: { en: "Back to the home page", fr: "Retour à l’accueil" },
      link: { kind: "page", pageId: "home" },
      style: { scheme: "plain", align: "center" },
    }),
  ],
  cart: () => [
    block("Cart", {
      emptyText: { en: "Your cart is empty.", fr: "Votre panier est vide." },
      emptyLabel: { en: "Continue shopping", fr: "Poursuivre vos achats" },
      emptyLink: { kind: "page", pageId: "home" },
      note: { en: "Online checkout is coming soon. Email us to order.", fr: "Le paiement en ligne arrive bientôt. Écrivez-nous pour commander." },
      showNote: "yes",
      showEmail: "yes",
      style: { scheme: "plain" },
    }),
  ],
};
