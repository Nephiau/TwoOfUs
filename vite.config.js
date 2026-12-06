import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// GitHub Pages serves a project site at /<RepoName>/ and its paths are
// **case-sensitive**. The deployed base therefore has to match the repository
// name exactly: /TwoOfUs/, not /twoofus/ — visiting the lowercase URL returns
// GitHub's 404 page, which the browser reports as
// "disallowed MIME type (text/html)" for every /assets/*.js request.
//
// The CI workflow sets VITE_BASE from the actual repository name so this can
// never drift again; the fallback keeps local `npm run build` correct.
const base = process.env.VITE_BASE || "/TwoOfUs/";

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  build: { target: "es2020", chunkSizeWarningLimit: 900 },
});
