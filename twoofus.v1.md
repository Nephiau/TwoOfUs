# Master Prompt: TwoOfUs — Long-Distance Relationship (LDR) Couple Photobooth

## System Role & Objective
Act as a senior front-end engineer. Build a production-ready, zero-backend **Long-Distance Relationship (LDR) Couple Photobooth** web application using React (Vite) and Tailwind CSS. Partner A captures a sequence of webcam photos, reviews/retakes any shot, compresses and uploads them anonymously to Cloudinary, generates a short `lz-string` compressed invite URL (`?s=<compressed_payload>`), and sends it to Partner B. Partner B opens the link, aligns their poses using a translucent Ghost Overlay of Partner A's shots, captures their own photos, customizes the photostrip in an interactive `react-konva` canvas studio (with 8 cartoon templates and draggable stickers), and exports a high-resolution PNG.

## Technical Stack & Libraries
* **Core:** React + Vite + Tailwind CSS (100% static frontend, deployable to Vercel or GitHub Pages). Ensure `react-konva` matches the installed React major version (`react-konva@^19` for React 19, or `react-konva@^18` for React 18) so there are no reconciler conflicts.
* **Packages to Install & Use:**
  * `react-webcam`: Camera stream lifecycle, mirrored viewfinder, and snapshot capture.
  * `browser-image-compression`: Off-main-thread Web Worker compression (`maxSizeMB: 0.25`, `maxWidthOrHeight: 1000`, `fileType: 'image/jpeg'`) before uploading.
  * `react-konva` + `konva`: Declarative `<Stage>` and `<Layer>` photostrip rendering, draggable stickers, and high-DPI PNG export (`stageRef.current.toDataURL({ pixelRatio: 2 })`).
  * `lz-string`: `compressToEncodedURIComponent` / `decompressFromEncodedURIComponent` to keep `?s=` invite links short for WhatsApp and Instagram DMs.
  * `canvas-confetti`: Celebration burst when the final synced photostrip is generated.
* **Storage / Relay:** Plain `fetch()` with `FormData` to Cloudinary's Unsigned Upload API (`POST https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`). Read `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET` from `.env`, plus an in-app settings modal so credentials can be entered/tested in the UI without rebuilding.

## Visual Aesthetic: Cartoony & Playful Sticker-Book UI
* **Style:** Bold, tactile cartoon / neo-brutalist kawaii aesthetic with thick ink outlines (`2.5px`–`3px solid #1E1E1E`), hard offset comic shadows (`4px 4px 0px #1E1E1E`), chunky rounded corners (`rounded-2xl` / `rounded-full`), and bouncy button press states (`active:translate-x-[2px] active:translate-y-[2px] active:shadow-none`).
* **Color Palette:** Warm cream canvas (`#FFFDF5`) paired with candy-pop accents—butter yellow (`#FFE66D`), bubblegum pink (`#FF8FAB`), sky blue (`#8ECAE6`), and mint (`#B8F2E6`).
* **Typography & Doodles:** Load Google Fonts *Fredoka* (display headers) and *Space Mono* (city/date stamps). Decorate containers with crisp inline SVG doodles (sparkles, paper airplanes, pixelated hearts, wavy dividers, and speech bubbles).

## Core User Flow & Functional Requirements

### 1. Fun Cartoon Splash / Loading Screen (`document.fonts.ready` & Asset Preloader)
* Display a full-screen cartoony loading overlay on initial launch while waiting for `document.fonts.ready` (so *Fredoka* and *Space Mono* never render as fallback Arial on the Konva canvas) and, if a `?s=` link is present, while Partner A's Cloudinary images preload. Enforce a minimum `1.2s` display duration so the animation feels intentional and smooth before popping/fading out.
* **Visuals:** Cream background (`#FFFDF5`) with a bouncing cartoon instant-camera SVG spitting out a developing photo strip, a paper airplane looping between two city pins, a chunky candy-colored progress bar (`3px solid #1E1E1E`), and cycling playful status captions (*"Warming up the flash..."*, *"Folding paper airplanes..."*, *"Developing film across miles..."*, *"Syncing heartbeats..."*).

### 2. In-App Browser Guard (Global Top Banner)
* Detect embedded WebViews via `navigator.userAgent` (`WhatsApp`, `Instagram`, `FBAN`, `FBAV`, `Line`, `TikTok`).
* Display a prominent cartoon speech-bubble alert instructing the user to tap the `•••` menu and select **"Open in Chrome / Safari"** so webcam permissions and file downloads are not blocked, paired with a one-tap **"Copy Link"** button.

### 3. Session Setup & Link Recovery (Landing View — No `?s=` param)
* **Last Link Recovery:** Save the most recently generated `?s=` invite URL to `localStorage`. If found on the landing screen, show a dismissible cartoon card to **"Copy Last Invite Link"** in case Partner A refreshed or closed the tab before sending it.
* Chunky cartoon cards for Partner A (Name, City) and Partner B (Name, City) with browser timezone city auto-detection (`Intl.DateTimeFormat().resolvedOptions().timeZone`).
* Layout selector: **2×2 Split-Frame** (Partner A left column, Partner B right column) and **4-Cut Classic Strip** (vertical stacked frames).
* Pose Pack selector (*Half-Heart Sync*, *Across the Screen*, *Silly Faces*, *Long-Distance Hug*) with illustrated pose cue cards.
* **"Solo Quick-Test Mode"** toggle so a single user/developer can test both Partner A and Partner B turns locally on one device.

### 4. Camera Capture (`react-webcam`), Cross-Browser Filter Baking, Review/Retake & Cloudinary Upload
* Render the `Webcam` component inside a comic-framed live viewfinder with clean props (`ref={webcamRef}`, `audio={false}`, `mirrored={true}`, `screenshotFormat="image/jpeg"`, `videoConstraints={{ facingMode: "user" }}`).
* Real-time CSS filters (*Natural*, *Warm Film*, *B&W Noir*, *Soft Peach*, *Y2K Digicam*) and a 3s/5s countdown timer with a giant cartoon countdown badge, screen flash, and Web Audio API shutter sound.
* **Cross-Browser Offscreen Capture & Filter Baking:** Capture directly from `webcamRef.current.video` onto a temporary `<canvas>` using center-crop (`object-fit: cover`) math and horizontal mirror transform (`ctx.translate(w, 0); ctx.scale(-1, 1)`) so 16:9 laptop webcams and 9:16 vertical phones never stretch faces. Because older iOS Safari versions ignore `ctx.filter`, bake color presets via direct `ImageData` pixel manipulation (grayscale/warmth/contrast adjustments) so filters work identically on iPhones and desktops.
* **Per-Shot Review & Retake:** Display captured frame thumbnails with an individual **"Retake"** button on each shot so users can redo a mistimed pose before uploading.
* **Compress & Upload:** Compress each frame with `browser-image-compression`, upload in parallel to Cloudinary, collect the returned `public_id` array, compress the metadata JSON (`{ a, ca, b, cb, l, ids }`) using `LZString.compressToEncodedURIComponent()`, save the resulting URL to `localStorage`, and present a copyable invite link (`?s=...`) + native `navigator.share` button.

### 5. Partner B Session Hydrate & Ghost Alignment Camera (`?s=` param detected)
* Decompress `?s=` via `LZString.decompressFromEncodedURIComponent()`, reconstruct Cloudinary delivery URLs (`https://res.cloudinary.com/${CLOUD_NAME}/image/upload/f_auto,q_auto/${id}`), and preload all images with `img.crossOrigin = "anonymous"` so the Konva stage remains untainted for PNG export.
* Overlay Partner A's matching frame directly over Partner B's `<Webcam>` feed as a **Ghost Alignment Overlay** with a toggle switch and opacity slider (`0%–80%`) so Partner B can physically line up half-hearts, leaning shoulders, or eye contact.

### 6. Interactive `react-konva` Photostrip Studio (8 Cartoon Templates & Draggable Stickers)
* Build the photostrip on a responsive `<Stage>` (`ref={stageRef}`) that scales cleanly to fit mobile and desktop screens while exporting at full resolution (`pixelRatio: 2`). Implement center-crop (`crop` prop on `<KonvaImage>`) so every photo fills its slot without distortion.
* Implement **8 genuinely distinct Konva photostrip templates**:
  1. **Classic Arcade Booth:** Cream paper (`#FFFDF5`), thick `#1E1E1E` borders, punched film sprocket holes (`<Rect>` / `<Circle>`) down both margins, and bold frame numbers (`01`–`04`).
  2. **Y2K Checkerboard:** Alternating pastel pink (`#FF8FAB`) and cream square `<Rect>` tiles around the entire border with pixel heart accents.
  3. **Comic Book Panel:** Yellow background (`#FFE66D`) with a halftone dot pattern, slightly rotated photo groups (`rotation={-1.5}` / `1.5`) with hard black offset shadows, and a cartoon speech bubble (*"SYNCED ACROSS MILES!"*).
  4. **Air-Mail Postcard:** Alternating diagonal red (`#EF476F`) and blue (`#118AB2`) stripes around the perimeter with a circular postmark stamp (`CITY A ✈ CITY B`) and wavy cancellation lines.
  5. **Notebook Scrapbook:** Graph-paper grid lines (`<Line>`) with semi-transparent, rotated colorful washi tape `<Rect>` strips taped across photo corners.
  6. **Bear & Bunny Ears:** Pastel mint/peach background with cartoon bear and bunny ears (`<Circle>` / `<Ellipse>` with inner pink ears) peeking above the top photo frames.
  7. **LDR Express Train Ticket:** Perforated scalloped side edges (`globalCompositeOperation="destination-out"` circles), dashed tear lines (`dash={[8, 6]}`), a vertical barcode, and *"ADMIT TWO — LDR EXPRESS"* typography.
  8. **Starry Night Doodle:** Deep midnight-navy stock (`#141B41`) decorated with `<Star>` shapes, crescent moons, and glowing cream borders.
* **Interactive Draggable Stickers & Caption:** Provide a sticker tray (hearts, sparkles, cupid arrows, frogs/cats, speech bubbles) that adds `draggable` Konva sticker nodes onto the strip (with tap-to-remove), plus an editable custom bottom caption.

### 7. Mobile-Safe PNG Export
* Trigger `canvas-confetti` when entering the studio.
* Export via `stageRef.current.toDataURL({ pixelRatio: 2 })` (hiding any active selection highlights before capture) and also render the generated data URL into a visible preview `<img>` so mobile users can long-press → *Save to Photos*.
* Provide both a standard `<a download>` button and a `navigator.share({ files: [pngFile] })` button for one-tap saving in mobile Safari and Chrome.

## Deliverable
Provide the complete, modular React + Tailwind codebase (`package.json` dependencies, `src/` components, Cloudinary helper, Konva templates, and `.env.example`) with clean error handling for camera permissions, in-app WebViews, missing Cloudinary environment variables, and CORS image preloading.