# TwoOfUs — LDR Photobooth

A zero-backend long-distance photobooth. Partner A takes four shots, sends a link;
Partner B aligns to a ghost overlay of those shots, takes four of their own, and
builds a photostrip in a Konva studio with twelve templates, sixteen stickers and a caption.
The result is a 1800px-wide PNG — and, optionally, a link back to Partner A.

Built from [`twoofus.md`](twoofus.md) (v3 contract). Module contracts live in
[`docs/INTERFACES.md`](docs/INTERFACES.md).

## Stack

React 19.3 · Vite 8 (Rolldown) · Tailwind CSS 4 (CSS-first `@theme`) ·
react-konva 19 / konva 10 · lz-string · browser-image-compression · react-webcam ·
canvas-confetti. No server, no database, no auth.

## Quick start

```bash
npm install
cp .env.example .env      # then fill both values
npm run dev              # https://localhost:5173 — camera needs a secure context
```

`localhost` counts as a secure context; a plain `http://` LAN IP does not
(the app shows `CAM_INSECURE_CONTEXT`).

### Cloudinary setup (required for uploads)

Create an **unsigned** upload preset and restrict it — it is a public write key:

| Preset setting | Value | Why |
|---|---|---|
| `allowed_formats` | `jpg,png` | photos are JPEG, the strip is PNG |
| `max_file_size` | `10 MB` | unsigned upload ceiling; the strip falls back to JPEG q92 above 8 MB |
| folder | passed per request (`twoofus/in`, `twoofus/out`) | keeps the account tidy |

Without `png` in `allowed_formats`, every strip upload returns `400` and the
send-back feature fails while the local download keeps working.

Put the two values in `.env` (copy `.env.example`) — they are read at build time and
there is **no in-app settings screen**; changing them means restarting the dev server
or redeploying. That is deliberate: one source of truth, nothing stored in the browser.

## How a session works

```
A: setup → 4 shots (filters, retake) → upload ×4 → invite link (≈320–400 chars)
B: opens link → 4 shots with ghost overlay → upload ×4 → studio → PNG
                └ save the PNG
```

- Photos are center-cropped to the slot aspect **at capture time** (4:3 for the
  strip board, 4:5 for the split board), mirrored, and filtered via one `ImageData`
  pass — never `ctx.filter`, which older iOS ignores.
- Boards are fixed: `strip` 900×1590 → **1800×3180** at 2×; `split` 900×772 →
  **1800×1544**.
- The invite payload carries A's four `public_id`s plus cloud name, layout,
  template, names and cities. B's four are merged in the studio.
- Templates are normalized-space decorators, so the same eight work on both boards.

## Privacy

There is no account and no server, but the photos are **not anonymous**: they live
at unguessable Cloudinary URLs, and the link itself contains both names and cities.
There is no send-back step: the strip is one image with both faces, which is why it
default**. Nothing expires; deleting assets means deleting them in the Cloudinary
console.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | production build into `dist/` |
| `npm run preview` | serve the build |
| `npm run test:payload` | round-trip + validation tests for the link codec |

## Deploy

The site is a GitHub Pages **project** site, so it lives at
`https://nephiau.github.io/TwoOfUs/` — the path is **case-sensitive**, and the
lowercase `/twoofus/` returns GitHub's 404 page. Every `/assets/*.js` request
then comes back as `text/html`, which the browser reports as
*"disallowed MIME type"*. Use the exact URL.

`vite.config.js` reads the base from `VITE_BASE`, and the deploy workflow sets it
from the repository name (`/${{ github.event.repository.name }}/`) so the bundle
can never drift from the Pages path. Set the two `VITE_CLOUDINARY_*` values as
build env vars (public by design — they are compiled into the bundle).

## Layout

Mobile-first, then reworked rather than scaled for desktop:

| Surface | Phone | Desktop (≥1024px) |
|---|---|---|
| Setup | one column, CTA at the bottom | sticky poster + form column, CTA above the fold |
| Capture | camera on top, sticky shutter bar | camera centred left, all controls in a right rail; whole screen fits 900px |
| Studio | board, then trays | height-fitted board (`studio-board` cap) beside a controls rail |
| Export | stacked preview | preview left, one Save button right |

Breakpoint utility `camera-frame` caps the viewfinder by viewport height on phones
and lets it fill its column on desktop; `studio-board` caps the strip so the whole
board fits a laptop screen.

## Known limits

- No return path unless B opts in, no album, no expiry, no deletion.
- A four-shot capture takes a couple of minutes; the stepper and per-shot retake
  are the mitigation.
- Layout is chosen by A and locked for the session; B may change only the template.
- In-app browsers (Instagram/WhatsApp/Line/TikTok) block camera access — the app
  detects them and asks the user to open in Chrome/Safari.
