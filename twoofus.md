# TwoOfUs — Build Contract (v3)

**Status:** canonical. **4 shots per partner (8 photos, 8 slots).** Supersedes the 2-shot contract archived at [`twoofus.v2-2shots.md`](twoofus.v2-2shots.md); the original prompt is preserved at [`twoofus.v1.md`](twoofus.v1.md). Wherever files disagree, this one wins.
**Date:** 2026-12-04 · **Target:** static React SPA, zero backend, deployable to Vercel or GitHub Pages.

---

## 0. Decision ledger — what this version fixes

| # | Earlier ambiguity | Resolution in v3 | Section |
|---|---|---|---|
| 1 | Shots per partner | **4 shots per partner → 8 photos → 8 slots.** Canonical slot order `[a1,b1,a2,b2,a3,b3,a4,b4]` | §5, §6 |
| 2 | 8 templates × 2 layouts explosion | Templates are **decorators over normalized (0–1) board space**; layouts own geometry. 8 implementations, not 16 | §8 |
| 3 | Cloudinary cloud name missing from the link | `cn` field in the payload + env fallback | §4, §7 |
| 4 | Env vars vs settings modal | **Env only** — no in-app credential UI, no `localStorage` copy | §7 |
| 5 | Tailwind major unpinned | **Tailwind 4.3.5**, CSS-first `@theme`, `@tailwindcss/vite`, no config files | §3 |
| 6 | "react-konva ^19 for React 19" too loose | React **19.3+**, react-konva **19.3.2**, konva **10.13**, Vite **8.4.1** (verified on npm 2026-12-04) | §3 |
| 7 | Payload had no version, no validation | `v: 3`, full validator, 4096-char guard, `BAD_LINK` screen | §5 |
| 8 | Export size undefined | Boards 900 wide; PNG 1800 × 3180 / 1800 × 1544, long edge ≤ 4096 | §6 |
| 9 | Konva traps (`destination-out`, editable text, tap-vs-drag) | 4-layer topology, `<Group clip>`, 4 px drag threshold, textarea overlay | §8 |
| 10 | "Anonymous" claim | "No account — unguessable links" + retention/visibility notice | §12 |
| 11 | No error/empty states | 14-code error matrix | §10 |
| 12 | No a11y, tests, CI, file layout | §11, §13, §14, §15 | — |
| 13 | Final strip was download-only | Share-back was built, then **removed**: the export screen has one Save action | §4.1 |

---

## 1. Scope

**In scope:** landing/setup, Partner A capture (**4 shots**, filters, per-shot retake), compression + Cloudinary upload, `?s=` invite link, Partner B hydrate + ghost-aligned capture (**4 shots**), 8-slot Konva studio with **8 templates** and draggable stickers, PNG export (download + share + long-press preview), in-app WebView banner, splash/preloader, last-link recovery. The finish line is the saved PNG: there is no send-back upload and no `?r=` viewer.

**Out of scope** (documented so it isn't built by accident):

- No account, no database, no server, no presence/sync.
- **No return path at all.** B saves the strip locally with one Save action; A never receives it. No album, no history, no notification, no upload-back.
- No image deletion/expiry (Cloudinary assets persist; §12).
- No i18n; UI copy is English.
- No editing beyond the 5 baked filter presets.

---

## 2. Flow (single source of truth)

```
boot → splash (fonts.ready + min 1200 ms)
     → webview banner (if embedded UA)
     → routing: ?s= present ? hydrate : landing

landing → setup (names, cities, layout, pose pack)
        → captureA  shot 1 → review → shot 2 → review → shot 3 → review → shot 4 → review
        → compress + upload (4 files, parallel)
        → invite (link + copy + share) → idle
        ↳ localStorage["twoofus.lastInvite"] = {url, ts}

hydrate → validate → preload A's 4 photos
        → captureB shot 1 (ghost = A1) … shot 4 (ghost = A4), each with review
        → compress + upload (4 files)
        → studio (template + stickers + caption) → export → done
        ↳ long-press preview | download | share

viewer (?r=) → render strip full-screen → download | save | "make your own"
```

- Capture is a **4-step stepper** with a visible `1 / 4 … 4 / 4` progress badge; each step has its own Retake, and no upload happens until all 4 are accepted.
- The layout chosen by Partner A is fixed for the session (§6.4); Partner B may change **template**, never layout.

---

## 3. Stack — pinned and verified

Verified against the npm registry on 2026-12-04. Local: Node **v24.14.0** (satisfies Vite 8's `^20.19 || >=22.12`), npm 11.4.2. The repo is npm-managed (`package-lock.json`).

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

Rules:

- **React ≥ 19.3.0** — react-konva 19.3.2 declares `react ^19.3.0`; 19.0–19.2 causes a reconciler mismatch. Do not fall back to React 18.
- **Tailwind v4 only** — no `tailwind.config.js`, no `postcss.config.js`; `@tailwindcss/vite` + `@import "tailwindcss"` + `@theme` (§9).
- **`react-webcam@7.2.0` is unmaintained (last publish 2023).** Import it in exactly one file (`src/camera/useCamera.js`) so replacing it with raw `getUserMedia` + `<video playsInline muted autoPlay>` stays a one-file change.
- No Cloudinary SDK — `fetch` + `FormData`.
- No router; two states driven by the query string.
- GH Pages: `base: './'`, and build invite URLs from `location.origin + location.pathname`.
- Camera needs a secure context (`CAM_INSECURE_CONTEXT` for plain-http LAN).

---

## 4. Cloudinary contract

- **Unsigned preset is a public write key.** Create it server-side with `allowed_formats=jpg,png`, `max_file_size=10MB`, and no abusable incoming transformation. Folder is set per upload (`twoofus/in`, `twoofus/out`), not baked into the preset.
- Upload: `POST https://api.cloudinary.com/v1_1/{cloud}/image/upload`, `FormData: file, upload_preset, folder=twoofus`.
- Upload **4 frames per partner** with `Promise.allSettled`; the flow requires **all 4** to succeed — one failure keeps the retry chips and blocks the next step.
- Delivery URL: `https://res.cloudinary.com/{cloud}/image/upload/f_auto,q_auto,w_1200/{public_id}`.
- `public_id` must carry a random component (8 chars minimum) — ids must not be enumerable.
- **Preload rule:** set `img.crossOrigin = "anonymous"` **before** `img.src`; await `decode()`; failure = `PHOTO_LOAD_FAILED`, never a blank slot.
- Upload budget: 8 images × ~250 KB ≈ 2 MB per session — fine on mobile data, but show per-file progress.

### 4.1 Output upload — **removed**

Removed after implementation: the export screen now offers exactly one action, **Save the strip**. No strip is uploaded, no `?r=` link is produced, and `uploadStrip` is no longer called. The helper and the `?r=` decoder remain in `lib/` so the feature can be restored, but nothing in the UI reaches them.

- **Source:** the exact canvas that produced the export (§6.5), so what A receives is what B sees.
- **Format rule:** upload `png` when `blob.size ≤ 8 MB` (the lossless artefact); otherwise upload `jpeg` q92 of the same canvas (~0.6–0.9 MB). B's local file is always PNG either way.
- **Request:** `POST …/image/upload`, `FormData: file, upload_preset, folder=twoofus/out`. Any rejection or network failure is `OUTPUT_UPLOAD_FAILED` — a *post-save* error that can never invalidate the export.
- **Result:** `public_id` → viewer link `?r=` (§5.2), also written to `localStorage["twoofus.lastStrip"]` so B can recover it after a refresh or crash.
- **Download for A** uses an attachment URL, so A gets a file rather than a new tab: `https://res.cloudinary.com/{cloud}/image/upload/fl_attachment/q_auto/{public_id}` (`.jpg` on the JPEG path).
- **Cost:** ~0.6–1 MB per completed session, permanent. A public deployment lets anyone who can reach the app write to the preset; the size/format limits above are the only mitigation available without a backend.

---

## 5. Data contract — invite payload v3

### Shape

```json
{
  "v": 3,
  "cn": "my-cloud-name",
  "l": "strip",
  "t": "classic",
  "a": { "n": "Ann", "c": "Bangkok" },
  "b": { "n": "Ben", "c": "Oslo" },
  "ids": [
    "twoofus/a1_ab12cd34", "twoofus/a2_ij90kl12",
    "twoofus/a3_qr56st78", "twoofus/a4_yz34ab56"
  ]
}
```

> **Why only four ids:** the invite link is created before Partner B has taken a
> single photo, so it can only carry A's shots (in capture order). The studio
> assembles the full eight-slot array as
> `[a1, b1, a2, b2, a3, b3, a4, b4]`, taking A's ids from the link and B's from
> the local upload. Nothing is ever "missing" from the link.

| Field | Type | Rule |
|---|---|---|
| `v` | int | must be `3`; `1`/`2` → "this link is from an older version, ask your partner to resend"; anything else → `BAD_LINK` |
| `cn` | string | `/^[a-z0-9-]{1,64}$/`; missing/invalid → fall back to env (§7) |
| `ps` | string, optional | upload preset name (A's device) so B can perform the optional output upload (§4.1); `/^[A-Za-z0-9_-]{1,64}$/`; missing → fall back to `localStorage`/env (§7) |
| `l` | enum | `"strip"` \| `"split"` |
| `t` | enum | one of the 8 template ids; invalid → `"classic"` |
| `a.n`, `b.n` | string | trimmed, 1–24 chars, control chars stripped |
| `a.c`, `b.c` | string | trimmed, 1–32 chars, same rule |
| `ids` | string[4] | **exactly 4** — Partner A's shots in capture order (`a1..a4`); each `/^[A-Za-z0-9_\-/]{1,80}$/` |

Unknown extra keys are ignored, never dereferenced.

### 5.1 Encode / decode

```js
encode = LZString.compressToEncodedURIComponent(JSON.stringify(payload));
url    = `${location.origin}${location.pathname}?s=${encode}`;
decode(s) {
  const json = LZString.decompressFromEncodedURIComponent(s || "");
  if (!json || json.length > 4096) return { code: "BAD_LINK" };
  let p; try { p = JSON.parse(json); } catch { return { code: "BAD_LINK" }; }
  return validate(p); // { payload } | { code, hint }
}
```

- Validation is total: a missing `?s=` is **not** an error (that's the landing view); a malformed one renders a full-screen "This invite link looks broken" card. Never a white screen, never a partial hydrate.
- Size budget: 4 ids ≈ 100 chars + names/cities ≈ 70 + structure ≈ 100 → ~270 raw, ~220–260 compressed → **URL ≈ 260–320 chars**. Decode guard 4096 is the hard ceiling.
- Chat clients wrap long URLs; `BAD_LINK` therefore offers "Copy link and ask your partner to resend" instead of pretending to repair.

### 5.2 Return payload — `?r=` (viewer)

```json
{ "v": 1, "cn": "my-cloud-name", "id": "twoofus/out/strip_ab12cd34",
  "l": "strip", "t": "classic",
  "a": { "n": "Ann" }, "b": { "n": "Ben" }, "ts": 1767225600 }
```

| Field | Rule |
|---|---|
| `v` | must be `1` |
| `cn` | same regex as `?s=`; missing → env fallback |
| `id` | the uploaded strip's `public_id`; same charset as `ids` |
| `l`, `t` | used for the "make your own" CTA and alt text |
| `a.n`, `b.n` | display names only, 1–24 chars |
| `ts` | creation time, rendered as the date stamp |

- The viewer downloads through the `fl_attachment` URL (§4.1) — a save prompt, not a tab.
- Failure → `STRIP_LINK_BAD` ("This strip link doesn't work" + "Make your own"); never a blank page.
- `?r=` takes precedence over `?s=`; both are never hydrated at once.
- Payload stays ~150 chars, so it survives every chat client the invite link survives.

---

## 6. Geometry — one set of numbers

Design units = 1 px at `pixelRatio: 1`. Boards are fixed at **900 wide**; the `<Stage>` is CSS-scaled inside a wrapper (`scaleX/scaleY` on a `<Group>` or a CSS transform), **never** by changing the exported stage's `width/height`, so export resolution is screen-independent.

### 6.1 Layout `strip` — "Classic 4-Cut Strip" (two strips side by side)

Two physical-looking 4-cut strips: Partner A's strip on the left, Partner B's on the right, each with its own sprocket rails and `01`–`04` numbering, one caption footer under both.

| Property | Value |
|---|---|
| Board | **900 × 1590** |
| Outer margin | 30 |
| Column gap | 24 |
| Header band | 84 |
| Footer band | 180 |
| Slot | **408 × 306** (4:3 landscape) |
| Slot x | 30 (A column), 462 (B column) |
| Slot y | 84, 414, 744, 1074 (pitch 330) |
| Slot index → position | `col = i % 2`, `row = floor(i / 2)` |

### 6.2 Layout `split` — "2×2 Split-Frame" (two 2×2 grids side by side)

Each partner gets a 2×2 grid; the two grids sit side by side with a wider gutter — a four-column, two-row board.

| Property | Value |
|---|---|
| Board | **900 × 772** |
| Outer margin | 30 |
| Slot gap | 20 |
| Header band | 84 |
| Footer band | 150 |
| Slot | **195 × 244** (4:5 portrait) |
| Slot x | 30, 245, 460, 675 (pitch 215) |
| Slot y | 84, 348 (pitch 264) |
| Slot index → position | partner-local `k = floor(i / 2)`; `row = floor(k / 2)`; `col = (k % 2) + (i % 2) * 2` |

### 6.3 Canonical slot order

```
SLOT_ORDER = ["a1","b1","a2","b2","a3","b3","a4","b4"]   // slot i ↔ this name
A_SLOTS = [0,2,4,6]      B_SLOTS = [1,3,5,7]
// A's photos come from the invite payload ids[0..3], B's from the local upload.
photoFor(i) = i % 2 === 0 ? aIds[i / 2] : bIds[(i - 1) / 2]
```
Every module (capture, upload, hydrate, ghost, templates, export) reads this one table. No component invents its own mapping.

### 6.4 Capture crop

Crop at capture time to the slot aspect of the **chosen layout** — 4:3 for `strip`, 4:5 for `split` — center-cropped (`object-fit: cover` math) and mirrored (`ctx.translate(w,0); ctx.scale(-1,1)`). Photos are slot-ready, so the studio never re-crops a face.

Output: long edge **1000 px**, JPEG q≈0.8, then `browser-image-compression` with `{ maxSizeMB: 0.25, maxWidthOrHeight: 1000, fileType: "image/jpeg" }`.

Memory: 8 decoded bitmaps at 1000 px ≈ 32 MB. On iOS, A's previews may be downscaled to 600 px for display and swapped for the full file only at export; release object URLs on unmount.

### 6.5 Export

| Layout | Board | Export at `pixelRatio: 2` |
|---|---|---|
| `strip` | 900 × 1590 | **1800 × 3180** |
| `split` | 900 × 772 | **1800 × 1544** |

- Hard cap: long edge ≤ **4096 px**, area ≤ **12 MP**. Both boards fit comfortably; if a template ever needs more, raise `pixelRatio` only after re-checking the cap.
- `stageRef.current.toDataURL({ pixelRatio: 2, mimeType: "image/png" })` after hiding Transformer/selection/guides.
- Produce a `Blob` (`canvas.toBlob`) for `navigator.share({ files })` **and** a `<img src={blobUrl}>` preview for long-press save. Never rely on a `data:` URL for iOS long-press.
- `SecurityError` from `toDataURL` = tainted canvas (`TAMPERED_CANVAS`) — a preload missed `crossOrigin`.

---

## 7. Credentials — precedence chain

1. **`?s=` payload `cn`** — always wins for *reading* assets; Partner B needs no configuration to view anything.
2. **`?s=` payload `ps`** — the preset name for B's optional strip upload (§4.1). It is a *name*, not a secret: the real control is the preset's server-side limits (`allowed_formats`, `max_file_size`, folder). It is absent when A used the build env preset, so B then falls through to 3.
3. **Build-time env** — `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`.

- A preset is needed only for **writes** — A's 4 photos, and B's one optional strip. Nothing reads through it.
- Missing preset at the moment of a write → `CLOUDINARY_MISSING`, whose hint points at `.env`; for the opt-in strip path this degrades to local download only, never a blocked export.
- If `cn`/`ps` differ from the env values, prefer the link's (the photos live in that cloud).
- **No in-app credential UI.** There is no settings modal and no `localStorage` copy: `.env` is the single source of truth, and changing it means a rebuild or a redeploy.
- `.env.example` holds both keys as placeholders, with a comment that `VITE_*` is public.

---

## 8. Konva studio

### 8.1 Layer topology (this is what makes `destination-out` work)

```
<Stage width={900} height={boardH}>
  <Layer listening={false}>        // 1 background: paper → decor → punched holes
  <Layer listening={false}>        // 2 photos: 8 × <Group clip> → <KonvaImage>
  <Layer>                          // 3 chrome: borders, numbering, stickers, caption
  <Layer />                        // 4 export-only guide layer (empty at export)
</Stage>
```

- Perforations/torn edges use `globalCompositeOperation: "destination-out"` **only in layer 1, after** the paper and decor are drawn there. Punched in any other layer, they remove nothing.
- Photos use a **`<Group clip>`** per slot rather than `crop` props: one crop path for all 8 templates, zero per-template crop math.
- Template decor is authored in **normalized board space** (`nx = x / 900`, `ny = y / boardH`) and scaled at render time, so one implementation renders both boards. This is why 8 templates stay 8 implementations.
- Sticker delete: `onDragMove` sets `moved` when `|dx|+|dy| > 4`; only an unmoved `onTap` deletes. Otherwise every drag deletes.
- Caption: Konva `Text` is not editable — render a positioned `<textarea>` overlay with matching font metrics, `maxLength: 48`, hidden during export.
- All decor is `listening={false}`; only stickers and off-stage controls listen.

### 8.2 The templates

> **Implemented set (v3.1): 12 templates.** Beyond the original eight below, the
> studio ships `risograph` (duotone overprint), `vhs` (tape shell + scanlines +
> timecode), `polaroid` (instant cards with washi tape) and `confetti` (streamers
> and bunting). The contract is unchanged: each module exports
> `{ id, label, Background, Chrome }` and draws only in normalized board space.
> The registry lives in `src/studio/templates/index.js`; `TEMPLATES` in
> `src/lib/constants.js` is the single ordered source for the tray.

All eight share §6 geometry and differ only in background, chrome, and decor. The "key decor" column is the acceptance bar — each must be structurally distinct at 900 px wide, on **both** boards (which carry 8 slots).

| id | Background | Chrome / edge | Key decor (must be present) |
|---|---|---|---|
| `classic` | cream `#FFFDF5` | ink border 3, double rule | sprocket rails down each partner strip (`destination-out`), `01`–`04` per strip in Space Mono |
| `checker` | alternating `#FF8FAB` / cream tiles | 8 px tile ring | pixel-heart accents in all four corners, tiles continue behind the footer |
| `comic` | `#FFE66D` | 4 px ink, hard offset shadow | halftone dot field, slot groups rotated ±1.5°, speech bubble "SYNCED ACROSS MILES!" |
| `airmail` | white | red/blue diagonal stripe perimeter | circular postmark `CITY A ✈ CITY B`, 3 wavy cancellation lines |
| `notebook` | cream | ink rules | graph grid, 2 washi-tape strips per photo corner, slight paper rotation |
| `ears` | `#B8F2E6` / peach | scalloped top edge | bear ears above the A grid, bunny ears above the B grid, pink inner ears |
| `ticket` | `#FFFDF5` | perforated sides (`destination-out` circles) | dashed tear line `[8,6]`, vertical barcode, "ADMIT TWO — LDR EXPRESS" |
| `starry` | `#141B41` | cream 3 px border + glow | ≥ 12 `Star` shapes, 2 crescent moons, cream text only |

Text is ink on every light template and cream on `starry`. Brights (`#FFE66D`, `#FF8FAB`, `#B8F2E6`, `#8ECAE6`) are **fill colours only** — never label text (contrast on cream ≈ 1.1:1).

### 8.3 Filters — identical CSS and pixel math

| Preset | CSS preview | Bake (`ImageData`) |
|---|---|---|
| natural | none | none |
| warm-film | `brightness(1.02) contrast(1.06) saturate(1.05)` | R+12, G+4, B−10; contrast 1.06; vignette 12 % |
| noir | `grayscale(1) contrast(1.18) brightness(.98)` | luma `0.299R+0.587G+0.114B`, contrast 1.18 |
| peach | `brightness(1.05) contrast(.96) saturate(1.02)` | tint toward `#FFD9C0` by 18 %, contrast 0.96 |
| y2k | `saturate(1.15) contrast(1.12) brightness(1.03)` | saturate 1.15, contrast 1.12, grain σ≈8 |
| chrome | `contrast(1.22) saturate(0.88) brightness(1.03)` | contrast 1.22, saturate 0.88, channel [−6,0,+10] |
| faded | `contrast(0.84) brightness(1.08) saturate(0.72)` | lifted blacks, warm paper tint 16 % |
| cyber | `saturate(1.4) contrast(1.18) brightness(0.98)` | saturate 1.4, channel [+10,−8,+16], vignette 20 % |
| mint | `brightness(1.04) saturate(0.94) contrast(1.04)` | mint tint 14 % |
| sunset | `brightness(1.03) saturate(1.18) contrast(1.1)` | warm channel [+18,+4,−16], vignette 14 % |
| bluehour | `brightness(0.93) saturate(0.9) contrast(1.12)` | cool channel [−8,0,+16], blue tint 10 % |
| sepia | `grayscale(1) sepia(0.55) contrast(1.06)` | grayscale + sepia tint 55 % |
| lomo | `saturate(1.3) contrast(1.24) brightness(0.96)` | saturate 1.3, vignette 34 %, grain σ≈5 |

Thirteen presets in total. The capture rail shows the first five plus the
current selection; the rest sit behind a "8 more / fewer" toggle so the rail
stays one screen tall.

Both paths must agree to ≤ 2 % mean channel difference. The bake path is the source of truth for anything that reaches the PNG.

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
- Fredoka / Space Mono are **self-hosted** (`woff2` under `public/fonts/`), `@font-face` with `font-display: block`; the splash waits for `document.fonts.load('700 16px Fredoka')` **and** `document.fonts.ready`, min 1200 ms. Self-hosting removes a third-party dependency and the FOUT-in-PNG bug.
- Body text: ink on cream only (15.5:1). Min 14 px; tap targets ≥ 44 × 44 px.

---

## 10. Error matrix

| Code | Trigger | UI | Recovery |
|---|---|---|---|
| `CAM_PERMISSION_DENIED` | `NotAllowedError` | "Camera is blocked" + per-browser steps | Retry |
| `CAM_NOT_FOUND` | `NotFoundError` / `OverconstrainedError` | "No camera found" | Retry / another device |
| `CAM_INSECURE_CONTEXT` | `!window.isSecureContext` | "Open this over https://" | Copy link |
| `CAM_BUSY` | `NotReadableError` | "Camera is in use by another app" | Retry |
| `CAM_UNSUPPORTED` | no `getUserMedia` | "This browser can't use a camera" | Copy link |
| `CLOUDINARY_MISSING` | no cloud name / preset in env | "Cloudinary isn't configured" + `.env` hint | Add env, rebuild |
| `CLOUDINARY_REJECTED` | upload `400` (bad or too-strict preset) | "Upload was rejected — check the preset" | Fix preset limits |
| `UPLOAD_NETWORK` | fetch throw / 5xx | per-frame retry chip (1 of 4 failed) | Retry failed only |
| `PHOTO_LOAD_FAILED` | 404 / CORS / decode failure | "A photo from your partner couldn't load" | Retry ×3 → `BAD_LINK` |
| `BAD_LINK` | decode/validate failure, `v ≠ 3`, oversize | "This invite link looks broken" | New session / copy link |
| `SHARE_UNSUPPORTED` | no `navigator.share` or `canShare({files})` false | hide share, keep download | Download |
| `EXPORT_FAILED` | `toBlob` null / OOM | "Couldn't build the image" | Retry at `pixelRatio: 1` |

| `STRIP_LINK_BAD` | `?r=` decode, validate, or 404 | "This strip link doesn't work" | Make your own |
| `TAMPERED_CANVAS` | `SecurityError` on export | "Images blocked by the browser" | Retry hydrate |
| `WEBVIEW` | UA `WhatsApp\|Instagram\|FBAN\|FBAV\|Line\|TikTok` | dismissible top banner | Copy link |

Every async action has a disabled+spinner state; no silent failures; each error card has exactly one primary action.

---

## 11. Accessibility

- Real `<button>`/`<input>` controls; the Konva canvas gets `role="application"` plus an off-canvas text summary of the strip.
- Stickers: keyboard-addable from the tray, `Delete` removes the selected sticker, arrows nudge 2 design units (`Shift+Arrow` 10).
- Focus trap in the WebView banner; `Esc` closes it.
- Focus ring: 3 px ink, 2 px offset.
- `prefers-reduced-motion`: no confetti, no splash bounce, no countdown scale.
- Countdown seconds announced via `aria-live="polite"`; the shutter flash respects reduced motion.
- `aria-label` on every icon button and on the mirrored preview.
- Color is never the only signal — retake, selected template, and errors all carry text or icons.

---

## 12. Privacy & security (mirror this wording in the UI)

- Use **"no account needed — your photos live at unguessable links"**, not "anonymous".
- Invite screen notice: *"Anyone with this link can view the photos. The link contains your names and cities."*
- The finished strip never leaves the device. Only the eight source photos are uploaded.
- No deletion or expiry in this build. README states assets persist in the Cloudinary account until deleted by hand, and orphaned uploads (B never opens the link) accumulate — the accepted cost of zero backend.
- Never render payload text as HTML; React escapes the DOM, Konva draws glyphs, the caption is capped at 48 chars.
- No credentials in the repo: `.env` gitignored, `.env.example` only.
- The §4 preset restrictions are a security requirement, not a nicety.

---

## 13. File layout

```
src/
  main.jsx
  App.jsx                        // routing (?s= / ?r=) + splash gate + banner
  index.css                      // @import "tailwindcss" + @theme + @font-face
  lib/
    payload.js                   // ?s= encode/decode/validate (§5) + ?r= (§5.2)
    cloudinary.js                // upload ×4, uploadStrip, delivery + attachment URLs, testConnection (§4)
    image.js                     // center-crop, mirror, filter bake (§8.3)
    storage.js                   // localStorage: lastInvite, lastStrip, creds
    constants.js                 // SLOT_ORDER, layouts, templates, presets
  camera/
    useCamera.js                 // the ONLY react-webcam import
    useCountdown.js
    shutter.js                   // WebAudio click (resumed on gesture)
  state/
    sessionStore.js              // reducer store (useSyncExternalStore), 4-shot progress
  screens/
    Landing.jsx  Setup.jsx  Capture.jsx  Review.jsx
    Uploading.jsx  Invite.jsx  Hydrate.jsx  Studio.jsx  Export.jsx  ViewStrip.jsx
  components/
    Splash.jsx  WebViewBanner.jsx  SettingsModal.jsx  ErrorCard.jsx
    ShotStepper.jsx  PhotoFrame.jsx  StickerTray.jsx  CaptionEditor.jsx  Doodles.jsx
  studio/
    Board.jsx                    // <Stage> + 4 layers (§8.1)
    slots.js                     // layout math (§6)
    templates/
      classic.jsx checker.jsx comic.jsx airmail.jsx
      notebook.jsx ears.jsx ticket.jsx starry.jsx
      index.js                   // id → component + label
  assets/fonts/*.woff2
```

Each template exports a component receiving `{ layout, board, slots, decorScale }` and renders **only** background/chrome/decor in normalized space. Templates never touch photos.

---

## 14. Testing & CI

- **Unit (Vitest):** payload round-trip and every rejection path; `SLOT_ORDER` ↔ position mapping for both layouts (8 slots each); crop math for 4:3 and 4:5; filter bake against a 4×4 fixture.
- **Component:** template registry renders all 8 templates × 2 layouts without throwing (react-konva with the `konva` node backend or a canvas mock).
- **E2E (Playwright):** fake camera via `canvas.captureStream(30)` + `--use-fake-ui-for-media-stream`; walk landing → 4 captures → review → invite, then hydrate → 4 captures → studio → export with Cloudinary stubbed by `page.route`; assert PNG dimensions are **1800 × 3180** (`strip`) and **1800 × 1544** (`split`), that all 8 slots are non-empty, and that the export screen exposes exactly one action (Save).
- **Visual snapshots:** 8 templates × 2 layouts = 16 PNGs at 900 px wide, 0.5 % tolerance.
- **CI:** GitHub Actions — install, lint, unit, build, Chromium e2e smoke; deploy `dist/` to Pages on `main`.
- **Manual matrix:** iOS Safari 16+, Android Chrome, desktop Chrome/Firefox, WhatsApp in-app browser (banner).

---

## 15. Acceptance criteria (definition of done)

1. Setup accepts two names/cities, a layout, and a pose pack; each partner captures **4 shots**, each retakeable, with a `1/4…4/4` stepper.
2. No upload starts until all 4 shots are accepted; a failed upload retries only the failed frame.
3. Filter preset in the PNG matches the live preview (≤ 2 % mean channel difference).
4. All **four of A's** uploads succeed → the `?s=` URL is **< 400 chars** and opens on a **different device** with no settings, preloading all 4 of Partner A's photos; B's four uploads then fill the remaining slots.
5. Ghost overlay: at 50 % opacity, Partner B's shot *k* sits under Partner A's shot *k*, and the ghost never appears in B's captured photo.
6. All 8 templates render on both layouts with 8 correctly clipped photos and `01`–`04` numbering per partner set.
7. Export is exactly **1800 × 3180** (`strip`) or **1800 × 1544** (`split`); iOS share sheet receives a real PNG `File`; long-press preview offers Save to Photos.
8. Dragging a sticker does not delete it; tapping without movement does; `Delete` removes a keyboard-selected sticker.
9. Every row of the §10 matrix has been triggered at least once.
10. No console errors or 404s; fonts load before the first canvas paint; reduced-motion disables confetti and the splash bounce; `npm run build` deploys unchanged to a GH Pages subpath.
12. Killing the network during the strip upload leaves B's export, preview, download and share fully usable.

---

## 16. Defaults for still-open product questions

Decided here so nothing blocks the build; change a default by editing this table, not by improvising in code.

| Question | Default |
|---|---|
| Pose packs | 4 packs, each with **4 cue cards** (one per shot), inline SVG, purely instructional |
| City auto-detect | `Intl.DateTimeFormat().resolvedOptions().timeZone` → last `/` segment, `_` → space; editable |
| Solo Test | **Removed** — the setup screen has no solo toggle; a session always has two partners |
| Last invite card | Dismissible, only if `{url, ts}` is < 7 days old |
| Caption default | `{a.n} ✈ {b.n}` if it fits 48 chars, else empty |
| Sticker set | 8: heart, sparkle, arrow, frog, cat, speech bubble, star, paw |
| Ghost mapping | A's shot *k* over B's shot *k*; no free choice |
| Template switch by B | Allowed; A's `t` is the initial selection only |
| Countdown | 3 s default, 5 s toggle per session |
| Upload retry | 3 attempts, 1 s / 3 s / 9 s, per frame |
| Shot order | Strictly 1→4; no skipping, no reordering (keeps `ids` index-aligned) |
| Share-back | **Removed** — the export screen has a single Save action |
| Uploaded strip format | PNG when ≤ 8 MB, else JPEG q92; the local file is always PNG |
| Strip retention | Uploaded strips persist like photos (no expiry); the viewer never lists them |