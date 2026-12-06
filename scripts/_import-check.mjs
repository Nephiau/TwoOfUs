import { readFile, glob } from "node:fs/promises";
import { resolve, dirname } from "node:path";

const files = [];
for await (const f of glob("src/**/*.{js,jsx}")) files.push(f);

const exportsBy = new Map();
for (const f of files) {
  const src = await readFile(f, "utf8");
  const names = new Set();
  for (const m of src.matchAll(/export\s+(?:async\s+)?(?:const|function|class)\s+([A-Za-z0-9_$]+)/g)) names.add(m[1]);
  for (const m of src.matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const part of m[1].split(",")) {
      const n = part.trim().split(/\s+as\s+/).pop()?.trim();
      if (n) names.add(n);
    }
  }
  if (/export\s+default/.test(src)) names.add("default");
  exportsBy.set(resolve(f), names);
}

let problems = 0;
for (const f of files) {
  const src = await readFile(f, "utf8");
  for (const m of src.matchAll(/import\s+([^;]+?)\s+from\s+["']([^"']+)["']/g)) {
    const spec = m[2];
    if (!spec.startsWith(".")) continue;
    const target = resolve(dirname(f), spec);
    const names = exportsBy.get(target);
    if (!names) {
      console.log("UNRESOLVED", f, "->", spec);
      problems += 1;
      continue;
    }
    const clause = m[1];
    const braced = clause.match(/\{([^}]*)\}/);
    if (braced) {
      for (const part of braced[1].split(",")) {
        const n = part.trim().split(/\s+as\s+/)[0]?.trim();
        if (!n) continue;
        if (!names.has(n)) {
          console.log("MISSING EXPORT", n, "in", spec, "imported by", f);
          problems += 1;
        }
      }
    }
    const def = clause.match(/^\s*([A-Za-z0-9_$]+)\s*(?:,|$)/);
    if (def && !names.has("default")) {
      console.log("MISSING DEFAULT", spec, "imported by", f);
      problems += 1;
    }
  }
}
console.log(problems ? `${problems} problems` : "all imports resolve");
