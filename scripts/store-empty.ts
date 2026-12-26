import { execFileSync } from "node:child_process";
import { rm, writeFile } from "node:fs/promises";
import { checkContent, linkExists } from "@/builder/content/check";
import { FIXED_PAGES, serialize, TEMPLATE_NAMES } from "@/builder/content/files";
import { parseContent, type Files } from "@/builder/content/parse";
import { readContentFiles } from "@/builder/content/read";
import type { Content, Item, PageFile } from "@/builder/content/schemas";
import { starterTemplates } from "@/builder/content/starter-templates";

const CREDITS = "# Where the images come from\n\nWrite a row here for every image you add, with its source and licence.\n\n| Image | Source | Licence |\n| --- | --- | --- |\n";

const visibility = { desktop: true, tablet: true, mobile: true };
const size = (desktop: number) => ({ desktop, tablet: "auto" as const, mobile: "auto" as const });

const home = (): PageFile => ({
  schemaVersion: 1,
  id: "home",
  slug: "",
  title: { en: "Home", fr: "Accueil" },
  seo: { title: {}, description: {}, image: null },
  modules: [
    {
      type: "RichText",
      props: {
        id: "RichText-home",
        visibility,
        style: { scheme: "plain", align: "left", width: "narrow" },
        blocks: [
          { type: "Heading", props: { id: "Heading-home", visibility, textSize: size(48), level: "h1", text: { en: "Your store", fr: "Votre boutique" } } },
          { type: "Text", props: { id: "Text-home", visibility, textSize: size(16), text: { en: "<p>Replace before launch. Open the editor to write this page.</p>", fr: "<p>À remplacer avant le lancement. Ouvrez l’éditeur pour écrire cette page.</p>" } } },
        ],
      },
    },
  ],
});

/** The smallest valid store: the required pages, a header with its menu, a footer, the look and the settings. Nothing to sell. */
export function emptyStore(content: Content): Files {
  const pages = Object.fromEntries(FIXED_PAGES.map((id) => [id, id === "home" ? home() : content.pages[id]!]));
  const left: Content = { ...content, pages, products: [], collections: [], reviews: [] };
  const kept = <T extends Content["site"]["redirects"][number]["to"]>(link: T) => linkExists(left, link);
  const site: Content["site"] = {
    ...content.site,
    name: "My store",
    email: "",
    redirects: [],
    menus: content.site.menus.map((menu) => ({ ...menu, links: menu.links.filter(({ link }) => kept(link)).map((entry) => ({ ...entry, children: entry.children.filter(({ link }) => kept(link)) })) })),
  };
  const footer = (item: Item): Item => ({ ...item, props: { ...item.props, smallPrint: {}, blocks: (item.props.blocks as Item[]).filter(({ type }) => type === "Menu") } });
  const files: Record<string, unknown> = {
    "content/site.json": site,
    "content/theme.json": { ...content.theme, logo: { ...content.theme.logo, image: null, icon: null } },
    "content/layout.json": { ...content.layout, before: content.layout.before.filter(({ type }) => type === "Header"), after: content.layout.after.filter(({ type }) => type === "Footer").map(footer) },
    "content/products.json": { schemaVersion: 1, products: [] },
    "content/collections.json": { schemaVersion: 1, collections: [] },
    "content/text/en.json": { schemaVersion: 1, text: content.text.en },
    "content/text/fr.json": { schemaVersion: 1, text: content.text.fr },
    ...Object.fromEntries(Object.values(pages).map((page) => [`content/pages/${page.id}.json`, page])),
    ...Object.fromEntries(TEMPLATE_NAMES.map((id) => [`content/templates/${id}.json`, { schemaVersion: 3, id, modules: starterTemplates[id]!() }])),
  };
  return { ...Object.fromEntries(Object.entries(files).map(([path, value]) => [path, serialize(value)])), "content/custom.css": "" };
}

/** Empties content/ and public/images/. Only when Git has all of it, so that nothing is lost. */
export async function main(): Promise<void> {
  let unsaved: string;
  try {
    unsaved = execFileSync("git", ["status", "--porcelain", "--", "content", "public/images"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    execFileSync("git", ["cat-file", "-e", "HEAD:content/site.json"], { stdio: "ignore" });
  } catch {
    throw new Error("Nothing was changed. This removes the store's content, so commit it to Git first; then you can get it back.");
  }
  if (unsaved) throw new Error(`Nothing was changed. Commit these files first, so that you can get them back:\n${unsaved}`);

  const { files, images } = await readContentFiles(process.cwd());
  const { content, problems } = parseContent(files);
  if (!content) throw new Error(problems.map(({ path, message }) => `${path}: ${message}`).join("\n"));
  const empty = emptyStore(content);
  const wrong = checkContent(parseContent(empty).content!, []);
  if (wrong.length > 0) throw new Error(`Nothing was changed. ${wrong.map(({ path, message }) => `${path}: ${message}`).join("\n")}`);

  for (const [path, text] of Object.entries(empty)) await writeFile(path, text);
  const gone = [...Object.keys(files), ...images].filter((path) => !(path in empty));
  for (const path of gone) await rm(path);
  await writeFile("public/images/CREDITS.md", CREDITS);
  console.log("The store is empty: a home page, the four legal pages, no products and no photos. Git still has what was there.");
}
