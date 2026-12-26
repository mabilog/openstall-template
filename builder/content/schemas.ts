import { z } from "zod";
import { VIDEO_ID } from "@/builder/store/youtube";

/** The shapes in docs/context/content-format.md. Types are inferred from these. */

export const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const LINK_URL_PATTERN = /^(https:\/\/|mailto:|tel:)[^\s<>"]+$/i;

const id = z.string().regex(ID_PATTERN, "is not a valid ID");
const slug = z.string().regex(SLUG_PATTERN, "may hold only lower-case letters, digits and single hyphens");
const cents = z.int().min(0);
const color = z.string().regex(/^#[0-9a-f]{6}$/i, "must be a colour such as #1a2b3c");
const version = z.literal(1);

export const localizedSchema = z.strictObject({ en: z.string().optional(), fr: z.string().optional() });

export const imageSchema = z.strictObject({
  src: z.string().regex(/^\/images\/[a-z0-9-]+\.(webp|jpg|png|svg)$/, "must be a photo in public/images"),
  alt: localizedSchema,
  decorative: z.boolean(),
  width: z.int().positive(),
  height: z.int().positive(),
});

export const videoSchema = z.strictObject({ service: z.literal("youtube"), id: z.string().regex(VIDEO_ID), start: z.int().min(0), tall: z.literal(true).optional() });

export const linkSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("page"), pageId: id }),
  z.strictObject({ kind: z.literal("product"), productId: id }),
  z.strictObject({ kind: z.literal("collection"), collectionId: id }),
  z.strictObject({ kind: z.literal("cart") }),
  z.strictObject({ kind: z.literal("url"), url: z.string().regex(LINK_URL_PATTERN, "must start with https:, mailto: or tel:"), newTab: z.literal(true).optional() }),
]);

/** Which products a module shows. IDs only: names, prices and photos come from the catalogue. */
export const productListSchema = z.discriminatedUnion("from", [
  z.strictObject({ from: z.literal("all") }),
  z.strictObject({ from: z.literal("collection"), collectionId: id }),
  z.strictObject({ from: z.literal("chosen"), productIds: z.array(id) }),
]);
export type ProductList = z.infer<typeof productListSchema>;

const seoSchema = z.strictObject({ title: localizedSchema, description: localizedSchema, image: imageSchema.nullable() });

/** Pixels. The sliders in the editor have tighter limits, which a developer can change without breaking saved content. */
const pixels = z.number().min(0).max(1000);
const size = z.number().min(10).max(160);

/** Shared settings are strict. An item's own settings are loose, since only its developer knows them. */
export const itemSchema = z.strictObject({
  type: z.string().min(1),
  props: z.looseObject({
    id,
    visibility: z.strictObject({ desktop: z.boolean(), tablet: z.boolean(), mobile: z.boolean() }),
    textSize: z
      .strictObject({ desktop: size, tablet: z.union([size, z.literal("auto")]), mobile: z.union([size, z.literal("auto")]) })
      .optional(),
    css: z.string().max(10_240).optional(),
    style: z
      .strictObject({
        scheme: z.enum(["plain", "tint", "dark"]).optional(),
        background: color.optional(),
        paddingTop: pixels.optional(),
        paddingBottom: pixels.optional(),
        marginTop: pixels.min(-1000).optional(),
        width: z.enum(["narrow", "normal", "full"]).optional(),
        align: z.enum(["left", "center", "right"]).optional(),
        radius: pixels.optional(),
        border: z.boolean().optional(),
      })
      .optional(),
    locks: z
      .strictObject({ position: z.literal(true).optional(), settings: z.union([z.literal(true), z.array(z.string())]).optional() })
      .optional(),
  }),
});

const items = z.array(itemSchema);

const pageSchema = z.strictObject({
  schemaVersion: version,
  id,
  slug: z.union([z.literal(""), slug]),
  title: localizedSchema,
  seo: seoSchema,
  /** Its address works, but the site map, the search and search engines leave it out. */
  hidden: z.literal(true).optional(),
  modules: items,
});

/** Version 2 has the module each template needs. */
const templateSchema = z.strictObject({ schemaVersion: z.literal(3), id, modules: items });
/** Version 2 has the logo, the menus and the cart link as blocks. */
const layoutSchema = z.strictObject({ schemaVersion: z.literal(2), before: items, after: items });

const schemeSchema = z.strictObject({ background: color, text: color, muted: color, accent: color, onAccent: color, border: color });
export const FONTS = ["inter", "source-sans-3", "work-sans", "dm-sans", "nunito-sans", "karla", "lora", "merriweather", "playfair-display", "fraunces"] as const;

const themeSchema = z.strictObject({
  schemaVersion: version,
  logo: z.strictObject({ image: imageSchema.nullable(), widthDesktop: z.int().positive(), widthMobile: z.int().positive(), icon: imageSchema.nullable() }),
  schemes: z.strictObject({ plain: schemeSchema, tint: schemeSchema, dark: schemeSchema }),
  fonts: z.strictObject({
    heading: z.enum(FONTS),
    body: z.enum(FONTS),
    headingWeight: z.union([z.literal(400), z.literal(500), z.literal(600), z.literal(700)]),
    scale: z.number().min(0.9).max(1.2),
  }),
  shape: z.strictObject({ radius: z.number().min(0), buttonRadius: z.number().min(0), borderWidth: z.number().min(0) }),
  spacing: z.strictObject({ pageWidth: z.int().positive(), modules: z.enum(["compact", "normal", "roomy"]) }),
  /** Product cards. Left out, they are square, with a badge and nothing else. */
  cards: z
    .strictObject({
      stars: z.boolean(),
      shape: z.enum(["square", "portrait", "landscape"]).optional(),
      secondPhoto: z.boolean().optional(),
      summary: z.boolean().optional(),
      badge: z.boolean().optional(),
    })
    .optional(),
});

export const LANGUAGES = ["en", "fr"] as const;
const languages = z.enum(LANGUAGES);
const menuLink = z.strictObject({ id, label: localizedSchema, link: linkSchema });

const shippingSchema = z.strictObject({ flat: cents, freeFrom: cents.nullable() });
const siteSchema = z.strictObject({
  schemaVersion: version,
  name: z.string().min(1),
  email: z.union([z.literal(""), z.email()]),
  languages: z.strictObject({ enabled: z.array(languages).min(1), default: languages }),
  countries: z.strictObject({ default: z.enum(["CA", "US"]) }),
  shipping: z.strictObject({ CAD: shippingSchema, USD: shippingSchema }),
  menus: z.array(z.strictObject({ id, name: z.string(), links: z.array(menuLink.extend({ children: z.array(menuLink) })) })),
  redirects: z.array(z.strictObject({ from: slug, to: linkSchema })),
});

const price = z.strictObject({ CAD: cents.nullable(), USD: cents.nullable() });
const productSchema = z.strictObject({
  id,
  slug,
  status: z.enum(["active", "draft"]),
  publishedAt: z.string().nullable(),
  name: localizedSchema,
  summary: localizedSchema,
  description: localizedSchema,
  photos: z.array(imageSchema),
  options: z
    .array(z.strictObject({ id, name: localizedSchema, values: z.array(z.strictObject({ id, label: localizedSchema })) }))
    .max(2),
  variants: z.array(
    z.strictObject({
      id,
      choice: z.record(z.string(), z.string()),
      sku: z.string(),
      available: z.boolean(),
      price,
      compareAt: price,
      /** The address of one of the product's photos, shown when this variant is chosen. */
      photo: z.string().optional(),
    }),
  ),
  details: z.array(z.strictObject({ id, title: localizedSchema, body: localizedSchema })),
  badge: localizedSchema.nullable(),
  seo: seoSchema,
});
const productsSchema = z.strictObject({ schemaVersion: version, products: z.array(productSchema) });

const collectionSchema = z.strictObject({
  id,
  slug,
  title: localizedSchema,
  description: localizedSchema,
  image: imageSchema.nullable(),
  productIds: z.array(id),
  seo: seoSchema,
});
const collectionsSchema = z.strictObject({ schemaVersion: version, collections: z.array(collectionSchema) });

const reviewSchema = z.strictObject({
  id,
  productId: id,
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  name: z.string().min(1).max(40),
  text: z.string().min(10).max(2000),
  language: languages,
  photos: z.array(imageSchema).max(3),
  createdAt: z.iso.date(),
});
const reviewsSchema = z.strictObject({ schemaVersion: version, reviews: z.array(reviewSchema) });
const textSchema = z.strictObject({ schemaVersion: version, text: z.record(z.string(), z.string()) });

export const schemas = {
  site: siteSchema,
  theme: themeSchema,
  layout: layoutSchema,
  page: pageSchema,
  template: templateSchema,
  products: productsSchema,
  collections: collectionsSchema,
  reviews: reviewsSchema,
  text: textSchema,
};

export type FileKind = keyof typeof schemas | "css";
export type FontId = (typeof FONTS)[number];
export type Locale = z.infer<typeof languages>;
export type Localized = z.infer<typeof localizedSchema>;
export type ImageRef = z.infer<typeof imageSchema>;
export type LinkRef = z.infer<typeof linkSchema>;
export type Item = z.infer<typeof itemSchema>;
export type Locks = NonNullable<Item["props"]["locks"]>;
export type PageFile = z.infer<typeof pageSchema>;
export type TemplateFile = z.infer<typeof templateSchema>;
export type LayoutFile = z.infer<typeof layoutSchema>;
export type ThemeFile = z.infer<typeof themeSchema>;
export type Scheme = z.infer<typeof schemeSchema>;
export type SiteFile = z.infer<typeof siteSchema>;
export type Product = z.infer<typeof productSchema>;
export type Collection = z.infer<typeof collectionSchema>;
export type Review = z.infer<typeof reviewSchema>;

export type Content = {
  site: SiteFile;
  theme: ThemeFile;
  layout: LayoutFile;
  css: string;
  pages: Record<string, PageFile>;
  templates: Record<string, TemplateFile>;
  products: Product[];
  collections: Collection[];
  reviews: Review[];
  text: Record<Locale, Record<string, string>>;
};
