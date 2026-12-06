import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const { compile } = await import(
  pathToFileURL(
    resolve("node_modules/.pnpm/@tailwindcss+node@4.3.5/node_modules/@tailwindcss/node/dist/index.mjs"),
  ).href
);

const base = resolve("node_modules/tailwindcss");
const css = await readFile("src/index.css", "utf8");

const compiler = await compile(css, {
  base: process.cwd(),
  onDependency() {},
  async loadStylesheet(id) {
    if (id === "tailwindcss") {
      const p = resolve(base, "index.css");
      return { path: p, base: dirname(p), content: await readFile(p, "utf8") };
    }
    throw new Error(`unexpected import ${id}`);
  },
  async loadModule(id) {
    throw new Error(`unexpected module ${id}`);
  },
});

const classes = process.argv.slice(2);
const out = compiler.build(classes);
for (const c of classes) {
  const esc = "." + c.replace(/([^a-zA-Z0-9_-])/g, "\\$1");
  console.log((out.includes(esc) ? "OK   " : "MISS ") + c);
}
