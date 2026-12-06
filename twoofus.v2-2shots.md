# TwoOfUs — Build Contract (v2)

**Status:** canonical. This is the original master prompt with every ambiguity resolved; the unedited prompt is preserved at [`twoofus.v1.md`](twoofus.v1.md) for reference. Wherever the two disagree, this file wins.
**Date:** 2026-12-04 · **Target:** static React SPA, zero backend, deployable to Vercel or GitHub Pages.

---

## 0. Ambiguity ledger — what this version fixes

| # | v1 ambiguity | v2 resolution | Section |
|---|---|---|---|
| 1 | Shots per partner / frame count undefined | **2 shots per partner, 4 slots total**, canonical order `[A1, B1, A2, B2]` | §5, §6 |
| 2 | Templates vs layouts conflict (8 templates × 2 layouts) | Templates are **decorators over normalized (0–1) board space**; layouts own geometry | §8 |
| 3 | Cloudinary cloud name doesn't travel in the invite link | `cn` field in payload; explicit precedence chain | §4, §7 |
| 4 | Env vars vs settings modal (two sources of truth) | 3-step precedence + "using saved credentials" badge | §7 |
| 5 | Tailwind v3 vs v4 unstated | **Tailwind 4.3.5**, CSS-first `@theme`, `@tailwindcss/vite` | §3 |
| 6 | "react-konva ^19 for React 19" too loose | Pinned matrix: React **19.3+**, react-konva **19.3.2**, konva **10.13** | §3 |
| 7 | Payload has no version, no validation | `v: 2`, full validator, friendly `BAD_LINK` screen | §5 |
| 8 | Export size undefined | Board design sizes fixed; PNG caps at long edge ≤ 4096 px | §6 |
| 9 | Editable caption / tap-to-remove / `destination-out` unspecified | Layer topology, drag threshold, textarea overlay defined | §8, §9 |
| 10 | "Anonymously" claim | Wording + retention/privacy note | §12 |
| 11 | No error/empty/loading states | 14-code error matrix + state machine | §10 |
| 12 | No a11y, no tests, no CI, no file layout | §11, §13, §14, §15 |

---

## 1. Scope

**In scope (v1 functionality):** landing/setup, Partner A capture (2 shots, filters, retake), compression + Cloudinary upload, `?s=` invite link, Partner B hydrate + ghost-aligned capture, 4-slot Konva studio with 8 templates and draggable stickers, PNG export (download + share + long-press preview), in-app WebView banner, splash/preloader, last-link recovery, solo quick-test mode.

**Explicitly out of scope** (documented so it isn't built by accident):

- No account, no database, no server, no presence/sync.
- **No return path to Partner A.** Partner B produces and saves the strip; A never receives it automatically. (v1 implied a "synced" artefact — that is a product aspiration, not this build.)
- No image deletion/expiry (Cloudinary assets persist; see §12).
- No i18n; UI copy is English.
- No photo editing beyond the 5 baked filter presets.

---

## 2. Flow (single source of truth)

```
boot → splash (fonts.ready + min 1200 ms)
     → webview banner (if embedded UA)
     → routing: ?s= present ? hydrate : landing

landing → setup (names, cities, layout, pose pack, solo-test)
        → captureA shot1 → reviewA → shot2 → reviewA
        → compress+upload (parallel, 2 files)
        → invite (link + copy + share) → idle
        ↳ localStorage["twoofus.lastInvite"] = url

hydrate → validate → preload A images
        → captureB shot1 (ghost of A1) → reviewB → shot2 (ghost of A2) → reviewB
        → compress+upload (2 files)
        → studio (template + stickers + caption) → export → done
        ↳ long-press preview | download | share
```

Modes: `SOLO_TEST` runs landing → captureA → studio using the same device (B step auto-filled with A's shots, ghost hidden). It must not hit the network differently — it just skips the invite hand-off and the second capture pass.

---

## 3. Stack — pinned and verified

Verified against the npm registry on 2026-12-04. Node in use: **v24.14.0** (satisfies Vite 8's `^20.19 || >=22.12`), npm 11.4.2, pnpm available.

```jsonc
{
  "dependencies": {
    "react": "^19.3.0",
    "react-dom": "^19.3.0",
    "react-konva": "^19.3.2",        // peer: react ^19.3.0, react-dom ^19.3.0, konva ^8||^9||^10
    "konva": "^10.13.0",
    "react-webcam": "^7.2.0",
    "browser-image-compression": "^2.0.2",
    "lz-string": "^1.5.0",
    "canvas-confetti": "^1.9.4"
  },
  "devDependencies": {
    "vite": "^8.4.1",
    "@vitejs/plugin-react": "latest at scaffold time",
    "tailwindcss": "^4.3.5",
    "@tailwindcss/vite": "^4.3.5"
  }
}
```

Rules that are not optional:

- **React ≥ 19.3.0.** react-konva 19.3.2 declares `react ^19.3.0`; 19.0–19.2 will produce a reconciler mismatch. Do not use the v1 escape hatch of dropping to React 18 — the modern toolchain path is React 19.3.
- **Tailwind v4 only.** No `tailwind.config.js`, no `postcss.config.js`. `vite.config.js` uses `@tailwindcss/vite`; `src/index.css` starts with `@import "tailwindcss";` followed by an `@theme { … }` block (§9 tokens).
- **`react-webcam@7.2.0` is unmaintained (last publish 2023).** Pin it exactly, import it in **one** file (`src/camera/useCamera.js` adapter) and wrap it so replacing it with raw `getUserMedia` + `<video playsInline muted autoPlay>` is a single-file change. Do not let its props leak across the app.
- Cloudinary has **no SDK** — plain `fetch` + `FormData`, per v1.
- No router. Two top-level states (`landing`, `hydrate`) driven by the query string.
- Build for GH Pages needs `base: './'` in `vite.config.js` **and** invite URLs built as `location.origin + location.pathname` (never a hard-coded `/`).
- Camera requires a secure context. `localhost` and Pages HTTPS are fine; a plain-http LAN IP is not — handle `CAM_INSECURE_CONTEXT` explicitly.

---

## 4. Cloudinary contract

- Unsigned upload preset. **The preset is a public write key**: it must be created server-side with `folder=twoofus`, `allowed_formats=jpg`, max dimension 1000, and no incoming transformation that can be abused. Say so in the README.
- Upload: `POST https://api.cloudinary.com/v1_1/{cloud}/image/upload`, `FormData: file, upload_preset, folder=twoofus`. Response: `public_id`, `secure_url`.
- Upload the **2 frames of the current partner** in parallel with `Promise.allSettled`; a single success cannot complete the flow (both are required).
- Delivery URL: `https://res.cloudinary.com/{cloud}/image/upload/f_auto,q_auto,w_1000/{public_id}`.
- `public_id` must include a random component (Cloudinary appends one by default). If a custom `public_id` is used, append 8 random chars — do not make ids enumerable.
- **Preload rule:** set `img.crossOrigin = "anonymous"` **before** `img.src`; await `decode()`; a failed load is `PHOTO_LOAD_FAILED`, never a blank slot.

---

## 5. Data contract — invite payload v2

### Shape

```json
{
  "v": 2,
  "cn": "my-cloud-name",
  "l": "strip",
  "t": "classic",
  "a": { "n": "Ann", "c": "Bangkok" },
  "b": { "n": "Ben", "c": "Oslo" },
  "ids": ["twoofus/a1_ab12cd34", "twoofus/b1_ef56gh78",
          "twoofus/a2_ij90kl12", "twoofus/b2_mn34op56"]
}
```

| Field | Type | Rule |
|---|---|---|
| `v` | int | must be `2`; `1` → "link is from an older version, ask your partner to resend"; anything else → `BAD_LINK` |
| `cn` | string | `/^[a-z0-9-]{1,64}$/`; if absent/invalid, fall back to build env (§7) |
| `l` | enum | `"strip"` \| `"split"` |
| `t` | enum | one of the 8 template ids; invalid → `"classic"` |
| `a.n`, `b.n` | string | trimmed, 1–24 chars, control chars stripped |
| `a.c`, `b.c` | string | trimmed, 1–32 chars, same rule |
| `ids` | string[4] | exactly 4; each `/^[A-Za-z0-9_\-/]{1,80}$/`; order is the canonical slot order in §6 |

No extra keys are rejected, but nothing outside this shape may be dereferenced.

### Encode / decode

```js
encode = LZString.compressToEncodedURIComponent(JSON.stringify(payload));
url    = `${location.origin}${location.pathname}?s=${encode}`;
decode(s) {
  const json = LZString.decompressFromEncodedURIComponent(s || "");
  if (!json || json.length > 2048) return { code: "BAD_LINK" };
  let p; try { p = JSON.parse(json); } catch { return { code: "BAD_LINK" }; }
  return validate(p); // returns { payload } | { code, hint }
}
```

- Validation is **mandatory and total**: no `?s=` is never an error (that's the landing view); a malformed `?s=` renders a full-screen cartoon "This invite link looks broken" card with "Start a new session" — never a white screen, never a crash, never a partial hydrate.
- Size budget: 4 ids ≈ 80 chars + names/cities ≈ 70 + structure ≈ 90 → ~240 raw, ~190–220 compressed, URL ≈ 250 chars. The 2048-char decode guard is the hard ceiling; enforce `BAD_LINK` above it.
- **Known limitation to document:** some chat clients wrap/truncate long URLs. `BAD_LINK` must therefore offer "Copy link and ask partner to resend" rather than pretending it can repair.

---

## 6. Geometry — one set of numbers

Design units = 1 px at `pixelRatio: 1`. Boards are fixed; the `<Stage>` is CSS-scaled to fit the viewport (`scaleX/scaleY` on a wrapper, never on the exported stage's `width/height`, so export resolution is independent of screen size).

### 6.1 Layout `strip` — "4-Cut Classic"

| Property | Value |
|---|---|
| Board | **600 × 1940** |
| Outer margin | 24 |
| Header band | 72 (sprocket/decor zone) |
| Footer band | 150 (caption/template footer) |
| Slots | x = 24, w = 552, h = 414 (4:3 landscape), gap 16 |
| Slot y | 72, 502, 932, 1362 |
| Slot order | top→bottom `A1, B1, A2, B2` |

### 6.2 Layout `split` — "2×2 Split-Frame"

| Property | Value |
|---|---|
| Board | **600 × 880** |
| Outer margin | 24 |
| Header band | 64 |
| Footer band | 112 |
| Slots | w = 268, h = 335 (4:5 portrait), gap 16 |
| Slot x | 24 (col 0), 308 (col 1) |
| Slot y | 64 (row 0), 415 (row 1) |
| Slot order | row-major `A1(0,0), B1(0,1), A2(1,0), B2(1,1)` |

Partner A's column: `strip` → slots 0 and 2; `split` → column 0. Partner B: `strip` → slots 1 and 3; `split` → column 1.

### 6.3 Canonical slot order

```
SLOT_ORDER = ["a1", "b1", "a2", "b2"]      // ids[i] belongs to slot i
A_SLOTS = [0, 2]   B_SLOTS = [1, 3]
```
Every module (capture, upload, hydrate, ghost, templates, export) uses this one array. No component invents its own mapping.

### 6.4 Capture crop

At capture time, **crop to the target slot aspect for the chosen layout** (4:3 for `strip`, 4:5 for `split`), center-crop with the `object-fit: cover` math, mirror via `ctx.translate(w,0); ctx.scale(-1,1)`. Photos are therefore already slot-ready and the studio never re-crops faces. Output canvas: long edge 1000 px; JPEG q≈0.8 pre-compression, then `browser-image-compression` with `{ maxSizeMB: 0.25, maxWidthOrHeight: 1000, fileType: "image/jpeg" }`.

Because the layout is chosen by Partner A, the payload's `l` decides B's crop aspect too — B must not be able to switch layout mid-session (they can switch **template**, not layout).

### 6.5 Export

| Layout | Export at `pixelRatio: 2` |
|---|---|
| strip | 1200 × 3880 |
| split | 1200 × 1760 |

- Hard cap: long edge ≤ **4096 px** and area ≤ 12 MP (iOS `<canvas>` limits). If a future template needs more, raise `pixelRatio` only after checking the cap.
- `stageRef.current.toDataURL({ pixelRatio: 2, mimeType: "image/png" })`; strip Transformer/selection/dashed guides first.
- Produce a `Blob` (`canvas.toBlob`) for `navigator.share({ files })` and an `<img src={blobUrl}>` preview for long-press save. Do **not** rely on a `data:` URL for iOS long-press.
- `toDataURL` throwing `SecurityError` = tainted canvas → `TAMPERED_CANVAS` (§10), which means a preload missed `crossOrigin`.

---

## 7. Credentials — precedence chain

Sources, highest priority first:

1. **`?s=` payload `cn`** — always wins for *reading* assets (Partner B needs no settings at all).
2. **`localStorage["twoofus.creds"]`** — `{ cloudName, uploadPreset }` written by the settings modal.
3. **Build-time env** — `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`.

Rules:

- The **upload preset is only ever needed for uploads** (Partner A). It never travels in the link — publishing a write credential in a URL is unacceptable.
- If a preset is missing at the moment of upload → `CLOUDINARY_MISSING` with a modal to enter one (this is the only place the modal is mandatory).
- If `cn` exists but differs from the local/env cloud name, prefer `cn` and render a small "using partner's cloud" line — never silently fail to resolve images.
- The settings modal shows a source badge: `from link` / `saved` / `build`. Entering values writes `localStorage` only (nothing is rebuilt).
- `.env.example` contains both keys with placeholder values and a comment that `VITE_*` values are public.
- Settings modal must have a **"Test connection"** action: ping `https://res.cloudinary.com/{cn}/image/upload/f_auto,q_auto/` and report status without uploading anything.

---

## 8. Konva studio

### 8.1 Layer topology (fixes `destination-out` ordering)

```
<Stage width={600} height={boardH}>
  <Layer listening={false}>              // background
    paper rect → decor → slot wells (as holes)
  </Layer>
  <Layer listening={false}>              // photos
    4 × <KonvaImage> inside <Group clipX/ clipY/ clipW/ clipH/>  (rect clip, no crop math)
  </Layer>
  <Layer>                                // chrome + draggable stickers + caption
    borders, badges, stickers, text
  </Layer>
  <Layer>                                // export-only guide layer (always empty at export)
  </Layer>
</Stage>
```

- Perforations/torn edges use `globalCompositeOperation: "destination-out"` **only in the background layer, after** the paper and decor are drawn in that same layer. A perforation drawn in another layer punches nothing.
- Photos use a **`<Group clip>`** per slot rather than `crop` props: one crop path for every template, no per-template crop math.
- All template decor is authored in **normalized board space**: `nx = x / boardW`, `ny = y / boardH`, scaled at render time. One implementation renders both boards. This is what makes 8 templates × 2 layouts tractable instead of 16 hand-built boards.
- Sticker removal: `onDragMove` sets `moved = true` if `|dx|+|dy| > 4`; only a non-moved `onTap`/`onClick` deletes. Otherwise every drag deletes the sticker.
- Caption editing: Konva `Text` is not editable. Render a positioned `<textarea>` overlay (same font metrics, transparent background, ink text) that writes the string into stage state on blur; `maxLength: 48`. Overlay is hidden during export.
- All decor is `listening={false}` except stickers and the template/caption controls outside the stage.

### 8.2 The 8 templates

All eight share the geometry in §6 and differ only in background, chrome, and decor. The "key decor" column is the acceptance bar — each must be visibly and structurally distinct at 600 px wide.

| id | Background | Chrome / edge | Key decor (must be present) |
|---|---|---|---|
| `classic` | cream `#FFFDF5` | ink border 3, double rule | film sprocket holes down both margins (`destination-out`), frame numbers `01`–`04` in Space Mono |
| `checker` | alternating `#FF8FAB`/cream tiles | 8 px tile border ring | pixel-heart accents in corners, tile pattern repeats behind footer |
| `comic` | `#FFE66D` | 4 px ink, hard offset shadow | halftone dot field, slots rotated ±1.5°, speech bubble "SYNCED ACROSS MILES!" |
| `airmail` | white | red/blue diagonal stripe perimeter | circular postmark `CITY A ✈ CITY B`, 3 wavy cancellation lines |
| `notebook` | cream | ink rule lines | graph grid, 2 washi-tape strips per photo corner, slight paper rotation |
| `ears` | `#B8F2E6` / peach | scalloped top | bear ears above left frames, bunny ears above right frames, pink inner ears |
| `ticket` | `#FFFDF5` | perforated sides (`destination-out` circles) | dashed tear line `[8,6]`, vertical barcode, "ADMIT TWO — LDR EXPRESS" |
| `starry` | `#141B41` | cream 3 px border + glow | ≥ 12 `Star` shapes, 2 crescent moons, cream text only |

Text on `starry` is cream; on every light template text is ink. Brights (`#FFE66D`, `#FF8FAB`, `#B8F2E6`, `#8ECAE6`) are **fill colours only** — they never carry label text (contrast with cream ≈ 1.1:1).

### 8.3 Filters — identical CSS and pixel math

| Preset | CSS preview | Bake (`ImageData`) |
|---|---|---|
| natural | none | none |
| warm-film | `brightness(1.02) contrast(1.06) saturate(1.05)` | R+12, G+4, B−10; contrast 1.06; vignette 12 % |
| noir | `grayscale(1) contrast(1.18) brightness(.98)` | luma `0.299R+0.587G+0.114B`, contrast 1.18 |
| peach | `brightness(1.05) contrast(.96) saturate(1.02)` | tint toward `#FFD9C0` by 18 %, contrast 0.96 |
| y2k | `saturate(1.15) contrast(1.12) brightness(1.03)` | saturate 1.15, contrast 1.12, grain σ≈8 |

Both paths must produce visually identical results (≤ 2 % mean channel difference); the bake path is the source of truth for anything that ends up in the PNG.

---

## 9. Visual system (tokens)

```css
@theme {
  --color-cream:  #FFFDF5;
  --color-ink:    #1E1E1E;
  --color-butter: #FFE66D;
  --color-pink:   #FF8FAB;
  --color-sky:    #8ECAE6;
  --color-mint:   #B8F2E6;
  --color-red:    #EF476F;
  --color-blue:   #118AB2;
  --color-navy:   #141B41;
  --font-display: "Fredoka", system-ui, sans-serif;
  --font-mono:    "Space Mono", ui-monospace, monospace;
}
```

- Ink 3 px borders, `4px 4px 0 #1E1E1E` shadows, `rounded-2xl`, press state `translate(2px,2px)` + no shadow.
- Fredoka/Space Mono are **self-hosted** (`woff2` in `public/fonts/`), loaded via `@font-face` with `font-display: block`; the splash waits on `document.fonts.load('700 16px Fredoka')` **and** `document.fonts.ready`, minimum 1200 ms. Self-hosting removes a third-party dependency and the FOUT-in-PNG bug.
- Body text: ink on cream only (contrast 15.5:1). Minimum 14 px; buttons ≥ 44 × 44 px tap target.

---

## 10. Error matrix

| Code | Trigger | UI | Recovery |
|---|---|---|---|
| `CAM_PERMISSION_DENIED` | `NotAllowedError` | card: "Camera is blocked" + per-browser steps | Retry |
| `CAM_NOT_FOUND` | `NotFoundError`/`OverconstrainedError` | "No camera found" | Use Solo Test / retry |
| `CAM_INSECURE_CONTEXT` | no `window.isSecureContext` | "Open this over https://" | Copy link |
| `CAM_BUSY` | `NotReadableError` | "Camera is in use by another app" | Retry |
| `CAM_UNSUPPORTED` | no `getUserMedia` | "This browser can't use a camera" | Copy link |
| `CLOUDINARY_MISSING` | no cloud name or preset | modal, both fields | Save + retry |
| `CLOUDINARY_REJECTED` | upload `400` (bad/unrestricted preset) | "Upload was rejected — check the preset" | Open settings |
| `UPLOAD_NETWORK` | fetch throw / 5xx | per-frame retry chip | Retry failed only |
| `PHOTO_LOAD_FAILED` | image 404 / CORS / decode fail | "A photo from your partner couldn't load" | Retry ×3, then BAD_LINK |
| `BAD_LINK` | decode/validate failure, `v≠2`, oversize | "This invite link looks broken" | Start new session / copy link |
| `SHARE_UNSUPPORTED` | no `navigator.share` or `canShare({files})` false | hide share, keep download | Download |
| `EXPORT_FAILED` | `toBlob` null / OOM | "Couldn't build the image" | Retry at `pixelRatio: 1` |
| `TAMPERED_CANVAS` | `SecurityError` on export | "Images blocked by the browser" | Retry hydrate |
| `WEBVIEW` | UA match `WhatsApp|Instagram|FBAN|FBAV|Line|TikTok` | top banner, always dismissible | Copy link |

Every async action shows a disabled+spinner state; no silent failures; every error is a full-screen card or inline card with exactly one primary action.

---

## 11. Accessibility

- All interactive controls are real `<button>`/`<input>`; the Konva canvas gets `role="application"` with an outside text summary of the strip.
- Stickers: keyboard selectable via a tray list (add), `Delete` removes the selected sticker; arrows nudge by 2 design units, `Shift+Arrow` by 10.
- Focus trap in the settings modal and WebView banner; `Esc` closes.
- Visible focus ring: 3 px ink outline offset 2 px.
- `prefers-reduced-motion`: no confetti, no splash bounce (fade only), no countdown scale animation.
- Countdown announces seconds via `aria-live="polite"`; shutter flash respects reduced motion.
- Labels for camera preview ("Camera preview, mirrored") and every icon button (`aria-label`).
- Color is never the only signal: retake, selected template, and error states carry text/icons.

---

## 12. Privacy & security (must be reflected in the UI copy)

- Replace "anonymous" with **"no account needed — your photos live at unguessable links"**.
- One-line notice on the invite screen: *"Anyone with this link can view the photos. The link contains your names and cities."*
- No deletion/expiry in this build. The README states assets persist in the Cloudinary account until deleted manually and that orphaned uploads (Partner B never opens the link) accumulate — that is the accepted cost of zero backend.
- Never render payload strings as HTML. React escapes DOM; Konva text draws glyphs; caption is capped at 48 chars.
- No credentials in the repo. `.env` is gitignored; `.env.example` only.
- Preset restrictions per §4 are a security requirement, not a nicety.

---

## 13. File layout (the "modular" deliverable, spelled out)

```
src/
  main.jsx
  App.jsx                        // routing (?s=) + splash gate + banner
  index.css                      // @import "tailwindcss" + @theme tokens + @font-face
  lib/
    payload.js                   // encode/decode/validate (§5)
    cloudinary.js                // upload, delivery URL, testConnection (§4)
    image.js                     // center-crop, mirror, filter bake (§8.3)
    storage.js                   // localStorage: lastInvite, creds
    constants.js                 // SLOT_ORDER, layouts, templates, presets
  camera/
    useCamera.js                 // the ONLY react-webcam import
    useCountdown.js
    shutter.js                   // WebAudio click (resume on gesture)
  state/
    sessionStore.js              // tiny store (useSyncExternalStore or Zustand-free reducer)
  screens/
    Landing.jsx  Setup.jsx  Capture.jsx  Review.jsx
    Uploading.jsx  Invite.jsx  Hydrate.jsx  Studio.jsx  Export.jsx
  components/
    Splash.jsx  WebViewBanner.jsx  SettingsModal.jsx  ErrorCard.jsx
    PhotoFrame.jsx  StickerTray.jsx  CaptionEditor.jsx  Doodles.jsx
  studio/
    Board.jsx                    // <Stage> + layers + geometry (§8.1)
    slots.js                     // layout math (§6)
    templates/
      classic.jsx checker.jsx comic.jsx airmail.jsx
      notebook.jsx ears.jsx ticket.jsx starry.jsx
      index.js                   // id → component + label
  assets/fonts/*.woff2
```

Each template module exports a component receiving `{ layout, board, slots, decorScale }` and renders **only** background/chrome/decor in normalized space. It must not touch photos.

---

## 14. Testing & CI

- **Unit (Vitest):** payload encode→decode round-trip, every validator rejection path, filter bake output vs. expected pixel values on a 4×4 fixture, crop math for both aspects, `SLOT_ORDER` mapping.
- **Component:** template registry renders all 8 without throwing for both layouts (react-konva in jsdom via `canvas` mock or `konva` node backend).
- **E2E (Playwright):** fake camera via `canvas.captureStream(30)` injected with `--use-fake-ui-for-media-stream`; cover landing→capture→review→invite, then hydrate→capture→studio→export with a stubbed Cloudinary (`page.route`); assert the exported PNG is 1200 × 3880 for `strip`.
- **Visual snapshots:** one PNG per template × layout (16) at 600 px wide, tolerance 0.5 %.
- **CI:** GitHub Actions — install, lint, unit, build, e2e smoke on Chromium; deploy `dist/` to Pages on `main`.
- **Manual matrix before "done":** iOS Safari 16+, Android Chrome, desktop Chrome/Firefox, and one in-app browser (WhatsApp WebView) to confirm the banner.

---

## 15. Acceptance criteria (definition of done)

1. Two partner names/cities, a layout, and a pose pack → 2 captured shots each, each retakeable **before** any upload.
2. Filter preset applied in the PNG matches the live preview (≤ 2 % mean channel diff).
3. Both uploads succeed → a `?s=` URL < 400 chars opens on a **different device** with no settings, preloading both of Partner A's shots.
4. Ghost overlay lines up: toggling it at 50 % shows Partner A's frame 1 over B's frame 1, and it is never captured into B's photo.
5. All 8 templates render correctly on both layouts with 4 correctly clipped photos, and the exported PNG is exactly 1200 × 3880 / 1200 × 1760.
6. Dragging a sticker does not delete it; tapping without movement does; `Delete` removes a keyboard-selected sticker.
7. Export works on iOS Safari: share sheet receives a real PNG `File`, and the long-press preview offers Save to Photos.
8. Every row of the §10 error matrix has been triggered at least once manually.
9. No console errors; no 404s; fonts load before first canvas paint; `prefers-reduced-motion` disables confetti/splash bounce.
10. `npm run build` output is deployable to a GH Pages subpath unchanged.

---

## 16. Defaults chosen for still-open product questions

These are decided here so nothing blocks the build; change a default by editing this table, not by improvising in code.

| Question | Default |
|---|---|
| Pose packs | 4 named packs, each 2 cue cards with inline SVG (no photos), purely instructional |
| City auto-detect | `Intl.DateTimeFormat().resolvedOptions().timeZone` → split on `/`, replace `_` with space, use the last segment; user can edit |
| Solo Test | Same components; A's shots fill B's slots; ghost forced off; no upload until export step |
| Last invite card | Dismissible, shown only if `twoofus.lastInvite` is < 7 days old (store `{url, ts}`) |
| Caption default | `{a.n} ✈ {b.n}` if it fits 48 chars, else empty |
| Sticker set | 8: heart, sparkle, arrow, frog, cat, speech bubble, star, paw |
| Pose pack ↔ ghost | Ghost shows A's shot *n* for B's shot *n*; no free choice |
| Template switch by B | Allowed; A's `t` is only the initial selection |
| Countdown | 3 s default, 5 s toggle per session |
| Upload retry | 3 attempts, exponential 1 s/3 s/9 s, per frame |
