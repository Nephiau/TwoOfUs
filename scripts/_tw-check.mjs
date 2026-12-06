import { readFile, glob } from "node:fs/promises";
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

/** Extract string content that lands inside a className expression. */
function classStrings(src) {
  const out = [];
  const re = /className\s*=\s*/g;
  let m;
  while ((m = re.exec(src))) {
    let i = re.lastIndex;
    const ch = src[i];
    if (ch === '"' || ch === "'") {
      const end = src.indexOf(ch, i + 1);
      out.push(src.slice(i + 1, end));
      re.lastIndex = end + 1;
      continue;
    }
    if (ch !== "{") continue;
    // balanced brace scan
    let depth = 0;
    let j = i;
    for (; j < src.length; j += 1) {
      if (src[j] === "{") depth += 1;
      else if (src[j] === "}") {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    const expr = src.slice(i + 1, j);
    // quoted strings inside (skip ones that are clearly not classes later)
    for (const q of expr.matchAll(/"([^"\n]*)"|'([^'\n]*)'|`([^`]*)`/g)) {
      out.push(q[1] ?? q[2] ?? q[3] ?? "");
    }
    re.lastIndex = j + 1;
  }
  return out;
}

const files = [];
for await (const f of glob("src/**/*.jsx")) files.push(f);

const candidates = new Set();
const NON_CLASS = /^(aria-|role$|button|a\[|input|textarea|select|region|alertdialog|dialog|img$|action$|retry$|stop$|open$|void$|shot$|queued$|sending$|done$|fail$|landed$|next$|—$|·$|!$)/;

for (const f of files) {
  if (f.includes("studio")) continue;
  const src = await readFile(f, "utf8");
  for (const chunk of classStrings(src)) {
    if (chunk.includes("${")) {
      // keep only the static runs around interpolations
      for (const part of chunk.split(/\$\{[^}]*\}/)) {
        for (const tok of part.split(/\s+/)) if (tok) candidates.add(tok);
      }
      continue;
    }
    for (const tok of chunk.split(/\s+/)) if (tok) candidates.add(tok);
  }
}

const out = compiler.build([...candidates]);
const missing = [];
for (const c of candidates) {
  const esc = "." + c.replace(/([^a-zA-Z0-9_-])/g, "\\$1");
  if (!out.includes(esc)) missing.push(c);
}

const real = missing.filter((c) => !NON_CLASS.test(c) && /[-:[]/.test(c));
console.log("files:", files.length, "candidates:", candidates.size);
console.log("MISSING (" + real.length + "):");
console.log(real.sort().join("\n"));
console.log("\nother unmatched (expected: copy/ids):", missing.filter((c) => !real.includes(c)).length);
