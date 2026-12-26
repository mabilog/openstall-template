import type { MetadataRoute } from "next";
import { siteUrl } from "@/builder/store/site-url";

export const dynamic = "force-static";

/** The editor, the cart and the search say "noindex" themselves, and so does all of QA. A crawler must be let in to read that. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, ...(process.env.SITE_ROLE !== "qa" && { sitemap: new URL("/sitemap.xml", siteUrl()).href }) };
}
