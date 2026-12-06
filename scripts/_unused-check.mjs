import { readFile, glob } from "node:fs/promises";
import { resolve, dirname } from "node:path";

const files = [];
for await (const f of glob("src/**/*.jsx")) files.push(f);

for (const f of files) {
  const src = await readFile(f, "utf8");
  for (const m of src.matchAll(/import\s+([^;]+?)\s+from\s+["'][^"']+["'];?/g)) {
    const clause = m[1];
    const braced = clause.match(/\{([^}]*)\}/);
    const body = src.replace(m[0], "");
    const names = [];
    if (braced) {
      for (const part of braced[1].split(",")) {
        const n = part.trim().split(/\s+as\s+/).pop()?.trim();
        if (n) names.push(n);
      }
    }
    const def = clause.match(/^\s*([A-Za-z0-9_$]+)\s*(?:,|$)/);
    if (def) names.push(def[1]);
    for (const n of names) {
      const uses = body.match(new RegExp(`\\b${n.replace(/\$/g, "\\$")}\\b`, "g"));
      if (!uses) console.log(`UNUSED ${n} in ${f}`);
    }
  }
}
