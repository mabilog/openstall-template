import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // We keep our own AGENTS.md; without this, `next dev` writes into it.
  agentRules: false,
  experimental: { agentUpgrade: false },
  reactStrictMode: true,
  // Tests use a very tall window, where Next.js asks to load photos early that no visitor sees at first. Errors still show.
  logging: process.env.CONTENT_ROOT ? { browserToTerminal: "error" } : undefined,
  // A wrong address is drawn when somebody asks for it, and that needs the content.
  outputFileTracingIncludes: { "/\\[locale\\]/**": ["./content/**/*"] },
  async rewrites() {
    // Tests read their content from a copy, so its photos must come from that copy too, not from public/.
    if (process.env.NODE_ENV === "production" || !process.env.CONTENT_ROOT) return [];
    return { beforeFiles: [{ source: "/images/:name", destination: "/api/editor/images/:name" }], afterFiles: [], fallback: [] };
  },
  async headers() {
    // No other site may show the editor in a frame, where a visitor could be led to press its buttons.
    const editor = { source: "/editor/:path*", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'self'" }] };
    // Only the live site may be found by search engines.
    if (process.env.SITE_ROLE !== "qa") return [editor];
    return [editor, { source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
};

export default nextConfig;
