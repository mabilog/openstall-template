import { definitions, moduleDefinitions } from "@/builder/store/definitions";
import { changedSlots, defaultText } from "@/builder/store/default-text";
import { hasText } from "@/builder/store/store-data";
import { imagesInCss } from "./css";
import { englishLabel } from "@/builder/store/item-definition";
import { FIXED_PAGES, imagePath, pagePath, RESERVED_SLUGS } from "./files";
import type { Problem } from "./parse";
import { imageSchema, LANGUAGES, linkSchema, SLUG_PATTERN, type Content, type ImageRef, type Item, type LinkRef, productListSchema, videoSchema } from "./schemas";
import { settingsOf, walkItems } from "./walk";

/** Every list of items in the store, with the file that holds it. */
export function itemLists(content: Content): { path: string; area: string; items: Item[] }[] {
  return [
    { path: "content/layout.json", area: "before", items: content.layout.before },
    { path: "content/layout.json", area: "after", items: content.layout.after },
    ...Object.entries(content.pages).map(([id, page]) => ({ path: pagePath(id), area: "modules", items: page.modules })),
    ...Object.entries(content.templates).map(([name, file]) => ({ path: `content/templates/${name}.json`, area: "modules", items: file.modules })),
  ];
}

export function linkExists(content: Content, link: LinkRef): boolean {
  if (link.kind === "page") return Object.hasOwn(content.pages, link.pageId);
  if (link.kind === "product") return content.products.some(({ id }) => id === link.productId);
  if (link.kind === "collection") return content.collections.some(({ id }) => id === link.collectionId);
  return true;
}

export type LinkPlace = { kind: "item"; type: string; id: string } | { kind: "menu"; name: string } | { kind: "redirect"; from: string };

/** Every link in the store and where it sits. */
export function allLinks(content: Content): { path: string; place: LinkPlace; link: LinkRef }[] {
  const found: { path: string; place: LinkPlace; link: LinkRef }[] = [];
  for (const { path, items } of itemLists(content)) {
    walkItems(items, (item) => {
      for (const { setting, value } of settingsOf(item)) {
        const place = { kind: "item" as const, type: item.type, id: item.props.id };
        const link = setting.type === "link" ? linkSchema.safeParse(value) : null;
        if (link?.success) found.push({ path, place, link: link.data });
        const list = setting.type === "products" ? productListSchema.safeParse(value) : null;
        if (list?.data?.from === "collection") found.push({ path, place, link: { kind: "collection", collectionId: list.data.collectionId } });
        if (list?.data?.from === "chosen") found.push(...list.data.productIds.map((productId) => ({ path, place, link: { kind: "product" as const, productId } })));
      }
    });
  }
  for (const menu of content.site.menus) {
    for (const link of menu.links.flatMap((entry) => [entry, ...entry.children])) {
      found.push({ path: "content/site.json", place: { kind: "menu", name: menu.name }, link: link.link });
    }
  }
  for (const { from, to } of content.site.redirects) found.push({ path: "content/site.json", place: { kind: "redirect", from }, link: to });
  return found;
}

const placeName = (place: LinkPlace): string => {
  if (place.kind === "menu") return `the menu "${place.name}"`;
  if (place.kind === "redirect") return `the redirect from "${place.from}"`;
  return `${englishLabel(definitions[place.type]?.label ?? place.type)} (${place.id})`;
};

/** Every photo in use and the file that uses it. */
export function allImages(content: Content): { path: string; image: ImageRef }[] {
  const found: { path: string; image: ImageRef }[] = [];
  const add = (path: string, ...images: (ImageRef | null)[]) =>
    images.forEach((image) => image && found.push({ path, image }));
  for (const { path, items } of itemLists(content)) {
    walkItems(items, (item) => {
      const visit = (value: unknown): void => {
        const image = imageSchema.safeParse(value);
        if (image.success) add(path, image.data);
        else if (value && typeof value === "object" && !("props" in value)) Object.values(value).forEach(visit);
      };
      visit(Object.values(item.props));
    });
  }
  Object.entries(content.pages).forEach(([id, page]) => add(pagePath(id), page.seo.image));
  content.products.forEach((product) => add("content/products.json", ...product.photos, product.seo.image));
  content.collections.forEach((collection) => add("content/collections.json", collection.image, collection.seo.image));
  content.reviews.forEach((review) => add("content/reviews.json", ...review.photos));
  add("content/theme.json", content.theme.logo.image, content.theme.logo.icon);
  return found;
}

/** Every photo shown by custom CSS, and the file that uses it. */
export function cssImages(content: Content): { path: string; src: string }[] {
  const found = imagesInCss(content.css).map((src) => ({ path: "content/custom.css", src }));
  for (const { path, items } of itemLists(content)) {
    walkItems(items, ({ props }) => void found.push(...imagesInCss(props.css ?? "").map((src) => ({ path, src }))));
  }
  return found;
}

/** Why an old address cannot lead somewhere else, or null when it can. */
export function redirectProblem(content: Content, from: string): "wrong" | "reserved" | "page" | "twice" | null {
  if (!SLUG_PATTERN.test(from)) return "wrong";
  if (RESERVED_SLUGS.includes(from)) return "reserved";
  if (Object.values(content.pages).some(({ slug }) => slug === from)) return "page";
  return content.site.redirects.some((redirect) => redirect.from === from) ? "twice" : null;
}

/** Rules that need all files together. `images` are paths such as "public/images/a.webp". */
export function checkContent(content: Content, images: string[]): Problem[] {
  const problems: Problem[] = [];
  const add = (level: Problem["level"], path: string, message: string) => problems.push({ level, path, message });
  const unique = (path: string, what: string, values: { value: string; path?: string }[]) => {
    const seen = new Set<string>();
    for (const entry of values) {
      if (seen.has(entry.value)) add("error", entry.path ?? path, `${what} "${entry.value}" is used twice`);
      seen.add(entry.value);
    }
  };

  const itemIds: { value: string; path: string }[] = [];
  for (const { path, area, items } of itemLists(content)) {
    walkItems(items, (item, { parent, slot }) => {
      itemIds.push({ value: item.props.id, path });
      const definition = definitions[item.type];
      if (!definition) return add("warning", path, `"${item.type}" (${item.props.id}) is not in this project, so the store skips it`);
      for (const { setting, value } of settingsOf(item)) {
        if (setting.type === "menu" && !content.site.menus.some(({ id }) => id === value)) add("warning", path, `${englishLabel(definition.label)} (${item.props.id}) shows a menu that no longer exists`);
        if (setting.type === "video" && value && !videoSchema.safeParse(value).success) add("error", path, `${englishLabel(definition.label)} (${item.props.id}) has a video that cannot be read`);
        if (setting.type === "products" && value && !productListSchema.safeParse(value).success) add("error", path, `${englishLabel(definition.label)} (${item.props.id}) has a list of products that cannot be read`);
      }
      if (!parent) {
        const top = moduleDefinitions[item.type];
        if (!top) return add("error", path, `a ${englishLabel(definition.label)} block cannot stand on its own`);
        if ((top.area ?? "modules") !== area) add("error", path, `${englishLabel(top.label)} cannot go here`);
        if (top.template && path !== top.template) add("error", path, `${englishLabel(top.label)} belongs only in ${top.template}`);
        return;
      }
      if (item.props.locks) add("error", path, `${item.props.id}: only modules can have locks`);
      const accepts = definitions[parent.type]?.content[slot];
      if (accepts?.type === "slot" && !accepts.allow.includes(item.type)) {
        add("error", path, `a ${englishLabel(definition.label)} cannot go in ${englishLabel(definitions[parent.type]!.label)}`);
      }
    });
  }
  unique("content", "The item ID", itemIds);

  for (const [type, definition] of Object.entries(moduleDefinitions)) {
    if (!definition.required) continue;
    const path = definition.template ?? "content/layout.json";
    const lists = itemLists(content).filter((list) => list.path === path);
    const count = lists.flatMap((list) => list.items).filter((item) => item.type === type).length;
    if (count !== 1) add("error", path, `needs exactly one ${englishLabel(definition.label)}, and has ${count}`);
  }

  for (const [id, page] of Object.entries(content.pages)) {
    if (page.id !== id) add("error", pagePath(id), `its ID "${page.id}" is not its file name`);
    if (id === "home" ? page.slug !== "" : page.slug === "") add("error", pagePath(id), "only Home has an empty address, and always");
    if (RESERVED_SLUGS.includes(page.slug)) add("error", pagePath(id), `the address "${page.slug}" is reserved`);
  }
  for (const id of FIXED_PAGES) if (!content.pages[id]) add("error", pagePath(id), "this page must exist");
  const pages = Object.values(content.pages);
  unique("content/pages", "The page address", pages.map((page) => ({ value: page.slug, path: pagePath(page.id) })));
  unique("content/products.json", "The product ID", content.products.map(({ id }) => ({ value: id })));
  unique("content/products.json", "The product address", content.products.map(({ slug }) => ({ value: slug })));
  unique("content/collections.json", "The collection ID", content.collections.map(({ id }) => ({ value: id })));
  unique("content/collections.json", "The collection address", content.collections.map(({ slug }) => ({ value: slug })));
  unique("content/reviews.json", "The review ID", content.reviews.map(({ id }) => ({ value: id })));

  // Redirects lead to a page's ID, never to an address, so one can only chain by sharing its "from" with a page.
  unique("content/site.json", "The redirect from", content.site.redirects.map(({ from }) => ({ value: from })));
  for (const { from } of content.site.redirects) {
    if (RESERVED_SLUGS.includes(from)) add("error", "content/site.json", `the redirect from "${from}" is an address the store uses itself`);
    if (pages.some(({ slug }) => slug === from)) add("error", "content/site.json", `the redirect from "${from}" hides a real page`);
  }
  for (const { path, place, link } of allLinks(content)) {
    if (!linkExists(content, link)) add("warning", path, `${placeName(place)} leads to something that no longer exists`);
  }

  for (const locale of LANGUAGES) {
    for (const [key, text] of Object.entries(content.text[locale])) {
      const original = defaultText[locale][key];
      const missing = original && hasText(text) ? changedSlots(original, text) : [];
      if (missing.length > 0) add("error", `content/text/${locale}.json`, `"${key}" must keep ${missing.join(", ")} as in the original`);
    }
  }

  const productIds = new Set(content.products.map(({ id }) => id));
  for (const collection of content.collections) {
    for (const id of collection.productIds) {
      if (!productIds.has(id)) add("warning", "content/collections.json", `${collection.id} lists the missing product "${id}"`);
    }
  }
  for (const review of content.reviews) {
    if (!productIds.has(review.productId)) add("warning", "content/reviews.json", `${review.id} is about a missing product`);
  }
  for (const product of content.products) {
    const path = "content/products.json";
    const choices = product.variants.map(({ choice }) => product.options.map(({ id }) => choice[id]).join("|"));
    product.variants.forEach((variant, index) => {
      const fits =
        Object.keys(variant.choice).length === product.options.length &&
        product.options.every(({ id, values }) => values.some((value) => value.id === variant.choice[id]));
      if (!fits) add("error", path, `${product.id}: the variant ${variant.id} does not match the options`);
      if (choices.indexOf(choices[index]!) !== index) add("error", path, `${product.id}: two variants have the same choice`);
      for (const currency of ["CAD", "USD"] as const) {
        const [price, compareAt] = [variant.price[currency], variant.compareAt[currency]];
        if (price !== null && compareAt !== null && compareAt <= price) {
          add("warning", path, `${product.id}: the compare-at price of ${variant.id} is not higher than its ${currency} price`);
        }
      }
    });
  }

  const known = new Set(images);
  for (const { path, src } of [...allImages(content).map(({ path, image }) => ({ path, src: image.src })), ...cssImages(content)]) {
    if (!known.has(imagePath(src))) add("error", path, `the photo ${src} does not exist`);
  }
  return problems;
}
