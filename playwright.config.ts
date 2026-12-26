import { defineConfig } from "@playwright/test";

// Another port lets a second copy of the project run its tests at the same time.
const port = process.env.TEST_PORT ?? "3111";
const allBrowsers = process.env.ALL_BROWSERS === "1";

export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  timeout: 45_000,
  globalSetup: "./tests/helpers/reset-store.ts",
  use: {
    actionTimeout: 10_000,
    baseURL: `http://localhost:${port}`,
    viewport: { width: 1500, height: 1800 }, // tall, so the whole structure list is on screen
  },
  projects: [
    // These keep their changes in the browser, so they can run side by side.
    { name: "editor", testMatch: "editor.spec.ts", fullyParallel: true },
    // These write to one copy of the content, so they run in order, and last.
    { name: "saving", testMatch: "saving.spec.ts", dependencies: ["editor"] },
    // The theme changes the saved content too, so it runs after the saving tests, never beside them.
    { name: "theme", testMatch: "theme.spec.ts", dependencies: ["saving"] },
    // The languages change the saved site and content, so they run last of all.
    { name: "languages", testMatch: "languages.spec.ts", dependencies: ["theme"] },
    { name: "styles", testMatch: "styles.spec.ts", dependencies: ["languages"] },
    { name: "css", testMatch: "css.spec.ts", dependencies: ["styles"] },
    { name: "french", testMatch: "french.spec.ts", dependencies: ["css"] },
    { name: "products", testMatch: "products.spec.ts", dependencies: ["french"] },
    { name: "country", testMatch: "country.spec.ts", dependencies: ["products"] },
    { name: "shop", testMatch: "shop.spec.ts", dependencies: ["country"] },
    { name: "cart", testMatch: "cart.spec.ts", dependencies: ["shop"] },
    { name: "search", testMatch: "search.spec.ts", dependencies: ["cart"] },
    { name: "reviews", testMatch: "**/reviews.spec.ts", dependencies: ["search"] },
    { name: "write-review", testMatch: "write-review.spec.ts", dependencies: ["reviews"] },
    { name: "header", testMatch: "header.spec.ts", dependencies: ["write-review"] },
    { name: "content-modules", testMatch: "content-modules.spec.ts", dependencies: ["header"] },
    { name: "media", testMatch: "media.spec.ts", dependencies: ["content-modules"] },
    { name: "store-modules", testMatch: "store-modules.spec.ts", dependencies: ["media"] },
    { name: "launch", testMatch: "launch.spec.ts", dependencies: ["store-modules"] },
    { name: "transfer", testMatch: "transfer.spec.ts", dependencies: ["launch"] },
    { name: "style-guide", testMatch: "style-guide.spec.ts", dependencies: ["transfer"] },
    ...(allBrowsers
      ? [
          { name: "firefox", testMatch: "editor.spec.ts", fullyParallel: true, use: { browserName: "firefox" as const } },
          { name: "webkit", testMatch: "editor.spec.ts", fullyParallel: true, use: { browserName: "webkit" as const } },
        ]
      : []),
  ],
  webServer: {
    command: `npx next dev -p ${port}`,
    // Empty Google settings: the test server must not ask for a sign-in, even when .env.local sets them.
    env: { CONTENT_ROOT: ".test-store", GOOGLE_CLIENT_ID: "" },
    url: `http://localhost:${port}/api/version`,
    // Never a running `npm run dev`, which would save to the real content.
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
