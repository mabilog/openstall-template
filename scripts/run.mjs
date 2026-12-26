// Runs a TypeScript file with the project's "@/" paths: node scripts/run.mjs <file>
import { createServer } from "vite";

const server = await createServer({
  configFile: "vitest.config.mts",
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
  logLevel: "error",
});
try {
  const { main } = await server.ssrLoadModule(`/${process.argv[2]}`);
  await main(process.argv.slice(3));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await server.close();
}
