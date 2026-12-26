import { readContent } from "@/builder/content/read";
import { storeLocales } from "@/builder/store/locales";
import { searchDocuments } from "@/builder/store/search/documents";
import { loadStore } from "../store-page";

/** Made by the build, one per language. The browser gets it when somebody searches. */
export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams() {
  return storeLocales((await readContent()).site).locales.map((locale) => ({ locale }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { content, store } = await loadStore((await params).locale);
  return Response.json(searchDocuments(content, store));
}
