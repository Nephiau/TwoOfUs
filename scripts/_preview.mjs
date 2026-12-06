import { readFile, writeFile, mkdir, rm, readdir, stat } from "node:fs/promises";
import { join, resolve, relative, dirname, extname } from "node:path";
import { pathToFileURL } from "node:url";

const { transformWithOxc } = await import("vite");
const { compile } = await import(
  pathToFileURL(
    resolve("node_modules/.pnpm/@tailwindcss+node@4.3.5/node_modules/@tailwindcss/node/dist/index.mjs"),
  ).href
);

const SRC = resolve("src");
const TMP = resolve(".preview");
const TMPMOD = join(TMP, "mod");

async function walk(dir, out = []) {
  for (const entry of await readdir(dir)) {
    const p = join(dir, entry);
    if ((await stat(p)).isDirectory()) await walk(p, out);
    else out.push(p);
  }
  return out;
}

await rm(TMP, { recursive: true, force: true });
await mkdir(TMPMOD, { recursive: true });

const files = await walk(SRC);
const rawByFile = new Map();
for (const f of files) {
  const ext = extname(f);
  if (ext === ".css" || ext === ".woff2" || ext === ".png" || ext === ".svg") continue;
  const raw = await readFile(f, "utf8");
  rawByFile.set(f, raw);
  const res = await transformWithOxc(raw, f, { lang: ext.slice(1), jsx: { runtime: "automatic" } });
  let code = res.code;
  code = code.replace(/(from\s+["'])(\.\.?\/[^"']+?)(["'])/g, (m, a, spec, c) =>
    /\.[a-z]+$/i.test(spec) ? `${a}${spec.replace(/\.(jsx?|mjs)$/, ".mjs")}${c}` : `${a}${spec}.mjs${c}`,
  );
  const dest = join(TMPMOD, relative(SRC, f)).replace(/\.(jsx?)$/, ".mjs");
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, code);
}

/* -------------------------------------------------------------- markup */
const React = (await import("react")).default;
const { renderToStaticMarkup } = await import("react-dom/server");
const h = React.createElement;
const load = (p) => import(pathToFileURL(join(TMPMOD, p)).href);
const noop = () => {};

const Landing = (await load("screens/Landing.mjs")).default;
const Invite = (await load("screens/Invite.mjs")).default;
const Uploading = (await load("screens/Uploading.mjs")).default;
const Hydrate = (await load("screens/Hydrate.mjs")).default;
const Export = (await load("screens/Export.mjs")).default;
const ViewStrip = (await load("screens/ViewStrip.mjs")).default;
const Splash = (await load("components/Splash.mjs")).default;
const ErrorCard = (await load("components/ErrorCard.mjs")).default;
const WebViewBanner = (await load("components/WebViewBanner.mjs")).default;
const Capture = (await load("screens/Capture.mjs")).default;

const form = {
  a: { n: "Ann", c: "Bangkok" },
  b: { n: "Ben", c: "Oslo" },
  layout: "strip",
  posePack: "heart",
  template: "classic",
  filter: "natural",
  solo: false,
};

const screens = {
  landing: h(Landing, { form, onChangeForm: noop, onStart: noop }),
  "landing-invite": h(Landing, {
    form,
    onChangeForm: noop,
    onStart: noop,
    lastInvite: "https://x.test/?s=a&ts=1767225600",
    onUseLastInvite: noop,
  }),
  invite: h(Invite, {
    url: "https://twoofus.app/?s=" + "x".repeat(210),
    names: form,
    onCopy: noop,
    onShare: noop,
    onStartOver: noop,
  }),
  uploading: h(Uploading, { progress: { done: 2, total: 4 }, onCancel: noop }),
  uploading_fail: h(Uploading, {
    progress: { done: 1, total: 4 },
    error: { code: "UPLOAD_NETWORK", message: "Upload failed", hint: "Check your connection and retry — nothing has been lost." },
    onRetry: noop,
    onCancel: noop,
  }),
  hydrate: h(Hydrate, { names: form, loaded: 2, total: 4 }),
  export: h(Export, {
    exported: { url: "strip.svg", blob: null },
    layout: "strip",
    names: form,
    canShare: true,
    sendBack: false,
    onToggleSendBack: noop,
    sendStatus: { state: "idle", url: null, error: null },
    onSendBack: noop,
    onDownload: noop,
    onStartOver: noop,
  }),
  viewstrip: h(ViewStrip, {
    strip: { cn: "demo", id: "twoofus/out/x", a: { n: "Ann" }, b: { n: "Ben" }, ts: 1767225600 },
    onNewSession: noop,
  }),
  viewstrip_bad: h(ViewStrip, { strip: null, onNewSession: noop }),
  splash: h(Splash, { hidden: false, captionIndex: 1 }),
  error: h(ErrorCard, { code: "CAM_BUSY", primary: "Retry", onPrimary: noop, onClose: noop }),
  banner: h(WebViewBanner, {}),
  capture: h(Capture, {
    role: "a",
    layout: "strip",
    shots: [],
    filter: "natural",
    posePack: "heart",
    onShot: noop,
    onRetake: noop,
    onContinue: noop,
    onCancel: noop,
    onFilter: noop,
  }),
};

const markup = {};
for (const [name, el] of Object.entries(screens)) {
  markup[name] = renderToStaticMarkup(el).replace(
    /https:\/\/res\.cloudinary\.com\/demo\/[^"]*/g,
    "strip.svg",
  );
}

/* ------------------------------------------------------------- css */
const css = await readFile("src/index.css", "utf8");
const twBase = resolve("node_modules/tailwindcss");
const compiler = await compile(css, {
  base: process.cwd(),
  onDependency() {},
  async loadStylesheet(id) {
    if (id === "tailwindcss") {
      const p = resolve(twBase, "index.css");
      return { path: p, base: dirname(p), content: await readFile(p, "utf8") };
    }
    throw new Error(`unexpected import ${id}`);
  },
  async loadModule(id) {
    throw new Error(`unexpected module ${id}`);
  },
});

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
    for (const q of expr.matchAll(/"([^"\n]*)"|'([^'\n]*)'|`([^`]*)`/g)) {
      out.push(q[1] ?? q[2] ?? q[3] ?? "");
    }
    re.lastIndex = j + 1;
  }
  return out;
}

const candidates = new Set();
for (const raw of rawByFile.values()) {
  for (const chunk of classStrings(raw)) {
    const parts = chunk.includes("${") ? chunk.split(/\$\{[^}]*\}/) : [chunk];
    for (const part of parts) for (const tok of part.split(/\s+/)) if (tok) candidates.add(tok);
  }
}
for (const html of Object.values(markup)) {
  for (const m of html.matchAll(/class="([^"]*)"/g)) {
    for (const tok of m[1].split(/\s+/)) if (tok) candidates.add(tok);
  }
}

let outCss = compiler.build([...candidates]);

// rewrite the font urls to the preview folder
outCss = outCss.replace(/url\("?\.?\/?assets\/fonts\/([^")]+)"?\)/g, 'url("../assets/fonts/$1")');

const strip = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1590" viewBox="0 0 900 1590">
<rect width="900" height="1590" fill="#FFFDF5"/>
<rect x="30" y="30" width="840" height="1530" fill="none" stroke="#1E1E1E" stroke-width="3"/>
<text x="450" y="120" text-anchor="middle" font-family="monospace" font-size="42" fill="#1E1E1E">ANN ✕ BEN</text>
${[0, 1, 2, 3].map((i) => `<rect x="60" y="${200 + i * 300}" width="340" height="250" fill="${i % 2 ? "#FF8FAB" : "#8ECAE6"}" stroke="#1E1E1E" stroke-width="3"/><rect x="500" y="${200 + i * 300}" width="340" height="250" fill="${i % 2 ? "#B8F2E6" : "#FFE66D"}" stroke="#1E1E1E" stroke-width="3"/>`).join("")}
<text x="450" y="1500" text-anchor="middle" font-family="monospace" font-size="30" fill="#1E1E1E">TWO OF US · LONG DISTANCE</text>
</svg>`;
await writeFile(join(TMP, "strip.svg"), strip);
await writeFile(join(TMP, "app.css"), outCss);

const fontMap = ["fredoka-latin.woff2", "space-mono-400.woff2", "space-mono-700.woff2"];
await mkdir(join(TMP, "assets/fonts"), { recursive: true });
for (const f of fontMap) {
  await writeFile(join(TMP, "assets/fonts", f), await readFile(join("src/assets/fonts", f)));
}

for (const [name, html] of Object.entries(markup)) {
  const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="app.css"><style>html,body{margin:0}</style></head>
<body><div id="root">${html}</div>
<script>
window.addEventListener("load", function () {
  var d = document.documentElement;
  var over = d.scrollWidth - d.clientWidth;
  var bad = [];
  if (over > 0) {
    document.querySelectorAll("body *").forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.right > d.clientWidth + 1 && r.width > 4) {
        bad.push((el.tagName + "." + String(el.className).slice(0, 70) + " right=" + Math.round(r.right)));
      }
    });
  }
  var banner = document.createElement("pre");
  banner.id = "probe";
  banner.textContent = "OVERFLOW=" + over + " height=" + d.scrollHeight + " clientW=" + d.clientWidth + " innerW=" + window.innerWidth + " dpr=" + window.devicePixelRatio + "\\n" + bad.slice(0, 8).join("\\n");
  banner.style.cssText = "position:fixed;left:0;bottom:0;z-index:99999;background:#000;color:#0f0;font:11px monospace;padding:4px;margin:0;max-width:100%;white-space:pre-wrap";
  document.body.appendChild(banner);
});
</script>
</body></html>`;
  await writeFile(join(TMP, `${name}.html`), page);
}

console.log("preview screens:", Object.keys(markup).join(" "));
console.log("css bytes:", outCss.length);
