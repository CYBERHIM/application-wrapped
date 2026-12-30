import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages can't send headers, so its build carries the same security policy in the page.
const policy = "default-src 'self'; script-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; connect-src 'none'; base-uri 'self'; form-action 'none'";
const pagesPolicy = { name: "pages-policy", transformIndexHtml: () => [{ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: policy }, injectTo: "head-prepend" }] };

export default defineConfig({
  base: "./",
  plugins: [react(), process.env.PAGES && pagesPolicy],
  worker: { format: "es" },
  build: { target: "es2022", chunkSizeWarningLimit: 700, modulePreload: { polyfill: false } },
});
