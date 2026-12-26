import { Render } from "@puckeditor/core/rsc";
import { isValidElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import type { StoreView } from "@/app/(store)/[locale]/store-page";
import type { Product } from "@/builder/content/schemas";
import { itemRootProps, VISIBLE_EVERYWHERE } from "@/builder/store/item";
import type { AnyItemDefinition } from "@/builder/store/item-definition";
import { formatMoney, priceRange } from "@/builder/store/products";
import { renderConfig } from "@/builder/store/render-config";
import { buildStoreData, localize, storeMetadata, type StoreData } from "@/builder/store/store-data";
import { contentOf, starter } from "@/tests/helpers/content";
import { product, variant } from "@/tests/helpers/products";
import { catalog, contentCatalog, type Catalog } from ".";

vi.mock("@/builder/content/read", async (original) => {
  const actual = await original<typeof import("@/builder/content/read")>();
  const { parseContent } = await import("@/builder/content/parse");
  return { ...actual, readContent: async () => parseContent((await actual.readContentFiles("tests/sample-store")).files).content };
});

const seo = { title: {}, description: {}, image: null };
const memory = (products: Product[]) =>
  contentCatalog(async () => ({ products, collections: [{ id: "best", slug: "best-ones", title: { en: "Best" }, description: {}, image: null, productIds: ["b", "gone", "draft", "a"], seo }] }));
const ids = (products: { id: string }[]) => products.map(({ id }) => id);

test("products are found by ID, address and collection, and drafts never are", async () => {
  const shop = memory([product("a", []), product("draft", [], { status: "draft" }), product("b", [], { slug: "bee" }), product("c", [])]);
  expect(ids(await shop.getProducts())).toEqual(["a", "b", "c"]);
  expect(ids(await shop.getProducts({ collectionId: "best" }))).toEqual(["b", "a"]);
  expect(ids(await shop.getProducts({ ids: ["c", "draft", "a"] }))).toEqual(["c", "a"]);
  expect(ids(await shop.getProducts({ collectionId: "best", ids: ["c", "a"] }))).toEqual(["a"]);
  expect(await shop.getProducts({ collectionId: "unknown" })).toEqual([]);
  expect((await shop.getProduct({ slug: "bee" }))?.id).toBe("b");
  expect(await shop.getProduct({ id: "draft" })).toBeNull();
  expect(await shop.getProduct({ slug: "draft" })).toBeNull();
  expect((await shop.getCollection({ slug: "best-ones" }))?.id).toBe("best");
  expect(await shop.getCollection({ id: "other" })).toBeNull();
});

/** The store data that a store page gives to its modules. */
async function pageStore(): Promise<StoreData> {
  const { default: StorePage } = await import("@/app/(store)/[locale]/[[...slug]]/page");
  const parts = (await StorePage({ params: Promise.resolve({ locale: "en" }) })) as ReactElement<{ children: ReactElement[] }>;
  const view = parts.props.children.find((child) => isValidElement(child)) as ReactElement<Parameters<typeof StoreView>[0], typeof StoreView>;
  const page = view.type(view.props) as ReactElement<{ children: ReactElement[] }>;
  const drawn = page.props.children.flat().find((child) => isValidElement(child) && child.type === Render) as ReactElement<{ metadata: ReturnType<typeof storeMetadata> }>;
  return drawn.props.metadata.getStore();
}

test("a module draws the same products in the store and in the preview", async () => {
  const definition = {
    label: "List", defaults: {}, content: {},
    component: ({ store }: { store: StoreData }) => (
      <ul>{store.products.map((entry) => <li key={entry.id}>{localize(store, entry.name)} {formatMoney(priceRange(entry, "CAD")!.min, "CAD", store.locale)}</li>)}</ul>
    ),
  } as unknown as AnyItemDefinition;
  const draw = (store: StoreData) => renderToStaticMarkup(renderConfig("List", definition).render({ id: "list", puck: { metadata: storeMetadata(store) }, ...itemRootProps({ id: "list", name: "List", kind: "module", visibility: VISIBLE_EVERYWHERE }) } as never));
  // The editor builds its data from the draft, in the browser.
  const preview = draw(buildStoreData(contentOf((await starter()).files), { locale: "en" }));
  expect(draw(await pageStore())).toBe(preview);
  expect(preview).toContain("Ginger snap $18.00");
});

test("another catalogue needs no other change for the store to show it", async () => {
  const shop: Catalog = memory([product("medusa", [variant("a", 100, 100)]), product("secret", [], { status: "draft" })]);
  for (const name of ["getProducts", "getProduct", "getCollections", "getCollection"] as const) vi.spyOn(catalog, name).mockImplementation(shop[name] as never);
  const store = await pageStore();
  expect(ids(store.products)).toEqual(["medusa"]);
  expect(ids(store.collections)).toEqual(["best"]);
  vi.restoreAllMocks();
});
