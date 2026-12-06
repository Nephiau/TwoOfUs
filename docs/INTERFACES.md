# TwoOfUs — module interfaces (build contract for parallel workstreams)

Read `twoofus.md` first (v3). This file is the **only** source of truth for cross-module signatures.
Anything not specified here is private to the file that owns it.

Stack: React 19.3 + Vite 8 + Tailwind v4 (CSS-first) + react-konva 19.3 + konva 10 + lz-string + react-webcam + browser-image-compression + canvas-confetti.
**JavaScript only (no TypeScript).** Functional components, named exports unless stated, `export default` for screens.

---

## 0. File ownership (do not write outside your list)

| Owner | Files |
|---|---|
| lead | `package.json`, `vite.config.js`, `index.html`, `.env.example`, `.gitignore`, `README.md`, `docs/`, `public/`, `src/main.jsx`, `src/index.css`, `src/App.jsx` |
| WS1 core | `src/lib/*.js`, `src/camera/*`, `scripts/test-payload.mjs` |
| WS2 chrome | `src/components/{ui,Splash,WebViewBanner,ErrorCard,Doodles}.jsx`, `src/screens/{Landing,Invite,Uploading,Hydrate,ViewStrip}.jsx` |
| WS3 capture | `src/screens/Capture.jsx`, `src/components/{ShotStepper,PhotoFrame}.jsx` |
| WS4 studio | `src/studio/**`, `src/screens/{Studio,Export}.jsx`, `src/components/{StickerTray,CaptionEditor}.jsx` |

Nobody installs packages and nobody runs `vite build` — the lead does both.

---

## 1. `src/lib/constants.js` (WS1) — the shared vocabulary

```js
export const SLOT_ORDER = ["a1","b1","a2","b2","a3","b3","a4","b4"]; // ids[i] ↔ slot i
export const PARTNER_SLOTS = { a: [0,2,4,6], b: [1,3,5,7] };

export const LAYOUTS = {
  strip: {
    id: "strip", label: "4-Cut Strip",
    boardW: 900, boardH: 1590, margin: 30, gap: 24,
    headerH: 84, footerH: 180,
    slotW: 408, slotH: 306, aspect: 4 / 3,
    slots: [ {x,y,w,h} × 8 ],       // index-aligned with SLOT_ORDER
  },
  split: {
    id: "split", label: "2×2 Split",
    boardW: 900, boardH: 772, margin: 30, gap: 20,
    headerH: 84, footerH: 150,
    slotW: 195, slotH: 244, aspect: 4 / 5,
    slots: [ {x,y,w,h} × 8 ],
  },
};
// Geometry: strip → col = i % 2, row = floor(i/2); x = 30 or 462; y = 84 + row*330
//           split → p = i % 2, k = floor(i/2); row = floor(k/2); col = (k % 2) + p*2;
//                   x = 30 + col*215; y = 84 + row*264

export const TEMPLATES = [ // order = tray order
  { id: "classic",  label: "Classic Arcade" },
  { id: "checker",  label: "Y2K Checkerboard" },
  { id: "comic",    label: "Comic Panel" },
  { id: "airmail",  label: "Air-Mail Postcard" },
  { id: "notebook", label: "Notebook Scrapbook" },
  { id: "ears",     label: "Bear & Bunny" },
  { id: "ticket",   label: "LDR Express" },
  { id: "starry",   label: "Starry Night" },
];

export const FILTERS = [
  { id: "natural", label: "Natural",   css: "none" },
  { id: "warm",    label: "Warm Film", css: "brightness(1.02) contrast(1.06) saturate(1.05)" },
  { id: "noir",    label: "B&W Noir",  css: "grayscale(1) contrast(1.18) brightness(0.98)" },
  { id: "peach",   label: "Soft Peach",css: "brightness(1.05) contrast(0.96) saturate(1.02)" },
  { id: "y2k",     label: "Y2K",       css: "saturate(1.15) contrast(1.12) brightness(1.03)" },
];

export const POSE_PACKS = [
  { id: "heart",  label: "Half-Heart", cues: ["Hold half a heart…", "…and match it", "Hands up!", "Big smile"] },
  { id: "screen", label: "Across the Screen", cues: ["Lean in close", "Wave hello", "Point at them", "Blow a kiss"] },
  { id: "silly",  label: "Silly Faces", cues: ["Silly face", "Tongue out", "Cross your eyes", "Freeze!"] },
  { id: "hug",    label: "Long-Distance Hug", cues: ["Arms out", "Hug the air", "Squeeze", "Hold it"] },
];

export const COLORS = { cream:"#FFFDF5", ink:"#1E1E1E", butter:"#FFE66D", pink:"#FF8FAB",
  sky:"#8ECAE6", mint:"#B8F2E6", red:"#EF476F", blue:"#118AB2", navy:"#141B41" };

export const LIMITS = { nameMax: 24, cityMax: 32, captionMax: 48, maxUploadMB: 10, pngLimitMB: 8 };
export const DEFAULT_TEMPLATE = "classic";
export const DEFAULT_LAYOUT = "strip";
export const DEFAULT_FILTER = "natural";
```

---

## 2. `src/lib/payload.js` (WS1)

**Important correction vs the doc:** the invite payload carries **Partner A's 4 ids only** (B's photos don't exist yet when the link is made). The studio assembles the full 8-slot array.

```js
// Invite payload shape:
// { v:3, cn, ps?, l, t, a:{n,c}, b:{n,c}, ids:[a1,a2,a3,a4] }
export function encodeInvite({ a, b, layout, template, cloud, preset, ids }) -> string
//   returns the full URL: `${location.origin}${location.pathname}?s=${lz}`
export function decodeInvite(sParam) -> { ok:true, payload } | { ok:false, code:"BAD_LINK" }
//   validates v===3, cn regex, l enum, t enum (fallback classic), names/cities lengths,
//   ids: exactly 4 matching /^[A-Za-z0-9_\-/]{1,80}$/
//   ids are A's shots in capture order (a1..a4).

// Return payload shape:
// { v:1, cn, id, l, t, a:{n}, b:{n}, ts }
export function encodeStrip({ cloud, id, layout, template, a, b, ts }) -> string  // `${...}?r=${lz}`
export function decodeStrip(rParam) -> { ok:true, payload } | { ok:false, code:"STRIP_LINK_BAD" }

export function readQuery() -> { s: string|null, r: string|null }
//   from window.location.search; `r` wins when both present.
```

Both encoders use `LZString.compressToEncodedURIComponent`; decoders guard `!json || json.length > 4096` and `JSON.parse` failures. Never throw.

---

## 3. `src/lib/cloudinary.js` (WS1)

```js
export function getCreds() -> { cloud, preset }
// import.meta.env.VITE_CLOUDINARY_CLOUD_NAME / VITE_CLOUDINARY_UPLOAD_PRESET only.
// Values trimmed; empty string when absent. No localStorage, no runtime settings.

export async function uploadImage(blob, { folder = "twoofus/in", cloud, preset } = {}) -> { public_id, secure_url }
export async function uploadStrip(blob, { folder = "twoofus/out", cloud, preset } = {}) -> { public_id, secure_url }
// FormData: file, upload_preset, folder. POST https://api.cloudinary.com/v1_1/{cloud}/image/upload
// Non-2xx → throw Error with .code = "CLOUDINARY_REJECTED" (4xx) | "UPLOAD_NETWORK" (other)
// Missing creds → throw with .code = "CLOUDINARY_MISSING"

export function deliveryUrl(cloud, id, width = 1200) -> string
// https://res.cloudinary.com/{cloud}/image/upload/f_auto,q_auto,w_{width}/{id}
export function attachmentUrl(cloud, id) -> string
// https://res.cloudinary.com/{cloud}/image/upload/fl_attachment/q_auto/{id}

export async function preloadImage(url) -> HTMLImageElement // crossOrigin="anonymous" BEFORE src, await decode()
export async function preloadAll(urls) -> HTMLImageElement[]
```

---

## 4. `src/lib/image.js` (WS1)

```js
export const FILTER_BAKE = { natural:{}, warm:{...}, noir:{...}, peach:{...}, y2k:{...} }; // internal detail

// Center-crop the live video to `aspect` (w/h), mirror horizontally, bake the filter
// via ImageData (never ctx.filter), return a JPEG blob with long edge 1000.
export async function captureFromVideo(video, { aspect, filter }) -> Blob

export async function compressShot(blob) -> Blob
// browser-image-compression: { maxSizeMB: 0.25, maxWidthOrHeight: 1000, fileType: "image/jpeg" }

export async function readAsBlob(blobOrFile) -> Blob
export function objectUrl(blob) -> string
export function revoke(url) -> void
export async function canvasToPngBlob(stage) -> Blob   // stage.toDataURL({pixelRatio:2}) → blob
```

Filter bake rule: presets must match `FILTERS[].css` visually (≤2% mean channel diff). Apply brightness, contrast (pivot 128), saturation (luma mix), warmth/tint, vignette, grain in one pass.

---

## 5. `src/lib/storage.js` (WS1)

```js
export const storage = {
  getLastInvite() -> { url, ts } | null,    // localStorage "twoofus.lastInvite"
  setLastInvite(url) -> void,
  getLastStrip() -> { url, ts } | null,     // "twoofus.lastStrip"
  setLastStrip(url) -> void,
  clear() -> void,
};
```
All JSON-safe, all swallowed on quota/parse errors (never throw).

---

## 6. Camera layer (WS1)

```js
// src/camera/CameraView.jsx — THE ONLY FILE that imports react-webcam
export default function CameraView({ className, onReady, onError }) -> JSX
// Forwards a ref: useRef → <CameraView ref={camRef} /> and read camRef.current.video
// Props to react-webcam: audio={false} mirrored screenshotFormat="image/jpeg"
//   videoConstraints={{ facingMode: "user" }} playsInline
// onError receives one of: CAM_PERMISSION_DENIED | CAM_NOT_FOUND | CAM_BUSY |
//   CAM_UNSUPPORTED | CAM_INSECURE_CONTEXT (map NotAllowedError/NotFoundError/
//   NotReadableError/undefined isSecureContext first).
// onReady fires once videoWidth > 0.

// src/camera/useCountdown.js
export function useCountdown(seconds) -> { count, running, start, cancel }
// start() counts down to 0 then calls the callback passed to start(cb).

// src/camera/shutter.js
export function playShutter() -> void
// WebAudio two-click; creates/resumes AudioContext lazily inside a user gesture;
// silently no-ops if unavailable.
```

---

## 7. App state (lead) — what screens receive

`App.jsx` owns all state and passes plain props. Screens are **controlled** and must not read localStorage except through the libs above.

```js
state = {
  phase: "landing"|"capture"|"uploading"|"invite"|"hydrate"|"studio"|"export"|"view",
  role: "a"|"b",                       // who this device is
  layout: "strip"|"split",
  template: "classic",
  posePack: "heart",
  filter: "natural",
  solo: false,
  a: { n, c }, b: { n, c },
  shots: { a: Blob[], b: Blob[] },     // capture order
  ids:   { a: string[], b: string[] }, // upload order
  invite: string|null,
  lastInvite: {url,ts}|null,
  strip: object|null,                  // ?r= payload
  exported: { blob, url }|null,
  error: { code, message, hint }|null,
}
```

### Screens and their props

```jsx
<Landing form={{a,b,layout,posePack}}
         onChangeForm={patch => void} onStart={fn}
         lastInvite={url|null} onUseLastInvite={fn} />
// Landing is also the setup screen: hero + names/cities + layout cards + pose pack.
// Shows a dismissible "last invite" card when lastInvite is present.
// onStart validates names (1..24) / cities (1..32) and calls App.

<Capture role="a"|"b" layout={layout} partnerName={string}
         ghostSrc={k => string|null}        // k = 1..4; only for role "b"
         shots={Blob[]} filter={filter}
         onFilter={fn} onShot={blob => void} onRetake={i => void}
         onContinue={fn} onCancel={fn} onError={err => void} />
// Live camera + 5 filter chips + 3s countdown + flash + shutter + stepper + thumbnails.
// Takes shots until 4; Retake replaces shots[i]; Continue enabled at 4.
// Uses CameraView + captureFromVideo + useCountdown + playShutter.

<Uploading role progress={{done,total}} error={state.error} onRetry={fn} onCancel={fn} />

<Invite url={string} names={{a,b}} onCopy={fn} onShare={fn} onStartOver={fn} />

<Hydrate names={{a,b}} loaded={n} total={4} error={err} onRetry={fn} />

<Studio layout template photos={{a:url[],b:url[]}} names={{a,b}} posePack={posePack}
        onTemplate={fn} onExported={({blob,url}) => void} onBack={fn} />
// Konva board + template tray + sticker tray + caption + Export button.
// Export writes decoded images into Konva, then toBlob(pixelRatio 2) → onExported.

<Export exported={{blob,url}} layout names={{a,b}} onDownload={fn} />
// The print on its mat plus one action. No share sheet, no start-over, no send-back.

<ViewStrip strip={{cn,id,l,t,a,b,ts}} onNewSession={fn} />
// Renders the strip image full-screen with Download (attachmentUrl) and "Make your own".
// There is no settings screen: Cloudinary credentials are build-time env only.
```

### Error object

```js
{ code: "CAM_PERMISSION_DENIED", message: "Camera is blocked", hint: "Use the lock icon…" }
```
`ErrorCard({ code, message, hint, primary, onPrimary })` renders the cartoon card.

---

## 8. Design language (everyone)

- Tailwind v4 utilities over the `@theme` tokens: `bg-cream text-ink border-ink bg-pink bg-butter bg-sky bg-mint`.
- Cards: `border-[3px] border-ink rounded-2xl shadow-[4px_4px_0_#1E1E1E] bg-cream`.
- Buttons: same border + shadow, `active:translate-x-[2px] active:translate-y-[2px] active:shadow-none`.
- Headings: `font-display` (Fredoka). Stamps/numbers: `font-mono` (Space Mono).
- Text is always ink on cream; bright colours are fills, never label text.
- Tap targets ≥ 44px. Every icon button has `aria-label`.
- Respect `prefers-reduced-motion` (no confetti, no bounce).

## 9. House rules

- No new dependencies. No CSS files beyond `src/index.css`. No inline `<style>` except dynamic canvas sizing.
- No `console.log` left in shipping paths.
- Guard every browser API (`getUserMedia`, `navigator.share`, `AudioContext`, `localStorage`) with feature detection.
- All async UI states: disabled + spinner; all failures go through the error object above.
