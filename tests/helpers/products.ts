import type { Product } from "@/builder/content/schemas";

export const variant = (id: string, CAD: number | null, USD: number | null, more: Partial<Product["variants"][number]> = {}): Product["variants"][number] => ({
  id, choice: {}, sku: id.toUpperCase(), available: true, price: { CAD, USD }, compareAt: { CAD: null, USD: null }, ...more,
});

export const product = (id: string, variants: Product["variants"], more: Partial<Product> = {}): Product => ({
  id, slug: id, status: "active", publishedAt: "2026-01-01", name: { en: id, fr: id }, summary: {}, description: {}, photos: [], options: [], variants, details: [], badge: null,
  seo: { title: {}, description: {}, image: null }, ...more,
});
