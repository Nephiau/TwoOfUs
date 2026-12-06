import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// base "./" keeps the build working from a GitHub Pages subpath.
export default defineConfig({
  base: "/TwoOfUs/",
  plugins: [react(), tailwindcss()],
  build: { target: "es2020", chunkSizeWarningLimit: 900 },
});
