import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  // Works under any path, like /toonpose/ on GitHub Pages.
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
      toonpose: resolve(import.meta.dirname, "../src/index.ts"),
    },
  },
  server: { fs: { allow: [".."] } },
})
