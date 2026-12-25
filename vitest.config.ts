import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// The site is a package of its own, and finds the library through its own settings.
export default defineConfig({ test: { testTimeout: 60_000 }, resolve: { alias: { toonpose: fileURLToPath(new URL("./src/index.ts", import.meta.url)) } } });
