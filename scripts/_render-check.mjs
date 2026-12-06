import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync } from "node:fs";
import { join, resolve, relative, dirname, extname } from "node:path";
import { pathToFileURL } from "node:url";

const { transformWithOxc } = await import("vite");

const SRC = resolve("src");
const TMP = resolve(".tmp-render");

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

rmSync(TMP, { recursive: true, force: true });

const files = walk(SRC);
for (const f of files) {
  const ext = extname(f);
  if (ext === ".css") continue;
  let code = readFileSync(f, "utf8");
  if (ext === ".jsx" || ext === ".js") {
    const res = await transformWithOxc(code, f, { lang: ext.slice(1), jsx: { runtime: "automatic" } });
    code = res.code;
  }
  // rewrite extensionless relative specifiers to .mjs
  code = code.replace(/(from\s+["'])(\.\.?\/[^"']+?)(["'])/g, (m, a, spec, c) => {
    if (/\.[a-z]+$/i.test(spec)) {
      return `${a}${spec.replace(/\.(jsx?|mjs)$/, ".mjs")}${c}`;
    }
    return `${a}${spec}.mjs${c}`;
  });
  const dest = join(TMP, relative(SRC, f)).replace(/\.(jsx?)$/, ".mjs");
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, code);
}

const React = (await import("react")).default;
const { renderToStaticMarkup } = await import("react-dom/server");
const h = React.createElement;
const load = (p) => import(pathToFileURL(join(TMP, p)).href);

const results = [];
function attempt(name, el) {
  try {
    const html = renderToStaticMarkup(el());
    results.push([name, "ok", html.length]);
  } catch (e) {
    results.push([name, "FAIL", String(e.message).split("\n")[0]]);
  }
}

const form = {
  a: { n: "Ann", c: "Bangkok" },
  b: { n: "Ben", c: "Oslo" },
  layout: "strip",
  posePack: "heart",
  template: "classic",
  filter: "natural",
  solo: false,
};
const noop = () => {};

const Landing = (await load("screens/Landing.mjs")).default;
const Invite = (await load("screens/Invite.mjs")).default;
const Uploading = (await load("screens/Uploading.mjs")).default;
const Hydrate = (await load("screens/Hydrate.mjs")).default;
const Export = (await load("screens/Export.mjs")).default;
const ViewStrip = (await load("screens/ViewStrip.mjs")).default;
const Splash = (await load("components/Splash.mjs")).default;
const ShotStepper = (await load("components/ShotStepper.mjs")).default;
const PhotoFrame = (await load("components/PhotoFrame.mjs")).default;
const ErrorCard = (await load("components/ErrorCard.mjs")).default;
const WebViewBanner = (await load("components/WebViewBanner.mjs")).default;

attempt("Landing", () => h(Landing, { form, onChangeForm: noop, onStart: noop }));
attempt("Landing/empty", () => h(Landing, { form: { a: {}, b: {} }, onChangeForm: noop, onStart: noop }));
attempt("Landing/lastInvite", () =>
  h(Landing, { form, onChangeForm: noop, onStart: noop, lastInvite: "https://x.test/?s=a&ts=1767225600", onUseLastInvite: noop }),
);
attempt("Invite", () =>
  h(Invite, { url: "https://x.test/?s=abc", names: form, onCopy: noop, onShare: noop, onStartOver: noop }),
);
attempt("Invite/minimal", () => h(Invite, { url: "", names: {}, onCopy: noop, onStartOver: noop }));
attempt("Uploading", () => h(Uploading, { progress: { done: 2, total: 4 }, onCancel: noop }));
attempt("Uploading/fail", () =>
  h(Uploading, {
    progress: { done: 1, total: 4 },
    error: { code: "UPLOAD_NETWORK", message: "Upload failed", hint: "Check connection" },
    onRetry: noop,
    onCancel: noop,
  }),
);
attempt("Uploading/done", () => h(Uploading, { progress: { done: 4, total: 4 }, onCancel: noop }));
attempt("Hydrate", () => h(Hydrate, { names: form, loaded: 2, total: 4 }));
attempt("Hydrate/fail", () =>
  h(Hydrate, {
    names: form,
    loaded: 1,
    total: 4,
    error: { code: "PHOTO_LOAD_FAILED", message: "nope", hint: "retry" },
    onRetry: noop,
  }),
);
attempt("Export", () =>
  h(Export, {
    exported: { url: "blob:x", blob: null },
    layout: "strip",
    names: form,
    canShare: false,
    sendBack: false,
    onToggleSendBack: noop,
    sendStatus: { state: "idle", url: null, error: null },
    onSendBack: noop,
    onDownload: noop,
    onStartOver: noop,
  }),
);
attempt("Export/empty", () => h(Export, { layout: "strip", names: form }));
attempt("Export/sent", () =>
  h(Export, {
    exported: { url: "blob:x", blob: null },
    layout: "split",
    names: form,
    canShare: true,
    sendBack: true,
    onToggleSendBack: noop,
    sendStatus: { state: "done", url: "https://x.test/?r=abc", error: null },
    onSendBack: noop,
    onDownload: noop,
    onStartOver: noop,
  }),
);
attempt("Export/error", () =>
  h(Export, {
    exported: { url: "blob:x", blob: null },
    layout: "strip",
    names: form,
    canShare: true,
    sendBack: true,
    onToggleSendBack: noop,
    sendStatus: { state: "error", url: null, error: "OUTPUT_UPLOAD_FAILED" },
    onSendBack: noop,
    onDownload: noop,
    onStartOver: noop,
  }),
);
attempt("ViewStrip/bad", () => h(ViewStrip, { strip: null, onNewSession: noop }));
attempt("ViewStrip/ok", () =>
  h(ViewStrip, { strip: { cn: "demo", id: "twoofus/out/x", a: { n: "Ann" }, b: { n: "Ben" }, ts: 1767225600 }, onNewSession: noop }),
);
attempt("Splash", () => h(Splash, { hidden: false, captionIndex: 1 }));
attempt("Splash/hidden", () => h(Splash, { hidden: true }));
attempt("ShotStepper", () => h(ShotStepper, { count: 2, total: 4, current: 3 }));
attempt("ShotStepper/full", () => h(ShotStepper, { count: 4, total: 4 }));
attempt("PhotoFrame", () => h(PhotoFrame, { index: 0 }));
attempt("ErrorCard", () => h(ErrorCard, { code: "BAD_LINK", primary: "OK", onPrimary: noop }));
attempt("ErrorCard/close", () => h(ErrorCard, { code: "CAM_BUSY", onClose: noop }));
attempt("WebViewBanner", () => h(WebViewBanner, {}));

let html = "";
attempt("__capture", () => {
  html = renderToStaticMarkup(h(Landing, { form, onChangeForm: noop, onStart: noop }));
  return "";
});
writeFileSync(resolve(".tmp-render/landing.html"), html);
html = renderToStaticMarkup(h(Invite, { url: "https://x.test/?s=abc", names: form, onCopy: noop, onShare: noop, onStartOver: noop }));
writeFileSync(resolve(".tmp-render/invite.html"), html);
html = renderToStaticMarkup(h(Export, { exported: { url: "blob:x" }, layout: "strip", names: form }));
writeFileSync(resolve(".tmp-render/export.html"), html);
html = renderToStaticMarkup(h(Hydrate, { names: form, loaded: 2, total: 4 }));
writeFileSync(resolve(".tmp-render/hydrate.html"), html);
html = renderToStaticMarkup(h(Uploading, { progress: { done: 2, total: 4 }, onCancel: noop }));
writeFileSync(resolve(".tmp-render/uploading.html"), html);
html = renderToStaticMarkup(h(ViewStrip, { strip: { cn: "demo", id: "twoofus/out/x", a: { n: "Ann" }, b: { n: "Ben" }, ts: 1767225600 }, onNewSession: noop }));
writeFileSync(resolve(".tmp-render/viewstrip.html"), html);
html = renderToStaticMarkup(h(Splash, { hidden: false }));
writeFileSync(resolve(".tmp-render/splash.html"), html);
html = renderToStaticMarkup(h(ErrorCard, { code: "BAD_LINK", onPrimary: noop }));
writeFileSync(resolve(".tmp-render/error.html"), html);

for (const [n, s, d] of results.filter((r) => r[0] !== "__capture")) console.log(`${s.padEnd(5)} ${n.padEnd(20)} ${d}`);
process.exit(results.some((r) => r[1] === "FAIL") ? 1 : 0);
