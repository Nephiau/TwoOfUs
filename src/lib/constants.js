/**
 * TwoOfUs — shared vocabulary (WS1).
 *
 * Every module (capture, upload, hydrate, ghost, templates, export) reads this
 * one table. No component invents its own slot mapping.
 *
 * Slot geometry is COMPUTED from the formulas below (v3 §6.1 / §6.2) rather than
 * hard-coded, so a board or slot size change can never silently desync ids from
 * positions. The computed values are asserted against the spec numbers at the
 * bottom of the file in development builds.
 *
 * Slot geometry formulas (both layouts use the same pitch = slot + gap):
 *   strip → col = i % 2, row = floor(i/2);
 *           x = margin + col * (slotW + gap)      → 30, 462
 *           y = headerH + row * (slotH + gap)     → 84, 414, 744, 1074 (pitch 330)
 *   split → p = i % 2, k = floor(i/2); row = floor(k/2); col = (k % 2) + p * 2;
 *           x = margin + col * (slotW + gap)      → 30, 245, 460, 675 (pitch 215)
 *           y = headerH + row * (slotH + gap)     → 84, 348 (pitch 264)
 *   The trailing 30 px margin closes each board:
 *   strip → 84 + 4*306 + 3*24 + 180 + 30 = 1590
 *   split → 84 + 2*244 + 1*20 + 150 + 30 = 772
 */

export const SLOT_ORDER = ["a1", "b1", "a2", "b2", "a3", "b3", "a4", "b4"]; // ids[i] ↔ slot i
export const PARTNER_SLOTS = { a: [0, 2, 4, 6], b: [1, 3, 5, 7] };

/* ------------------------------------------------------------------ */
/* Layout geometry                                                     */
/* ------------------------------------------------------------------ */

const STRIP = {
  id: "strip",
  label: "4-Cut Strip",
  boardW: 900,
  boardH: 1590,
  margin: 30,
  gap: 24,
  headerH: 84,
  footerH: 180,
  slotW: 408,
  slotH: 306,
  aspect: 4 / 3,
};

const SPLIT = {
  id: "split",
  label: "2×2 Split",
  boardW: 900,
  boardH: 772,
  margin: 30,
  gap: 20,
  headerH: 84,
  footerH: 150,
  slotW: 195,
  slotH: 244,
  aspect: 4 / 5,
};

function round2(n) {
  return Math.round(n * 100) / 100;
}

/** Strip board: two 4-cut columns, one slot per row, uniform pitch. */
function stripSlots(layout) {
  const { margin, headerH, slotW, slotH } = layout;
  const pitchX = slotW + layout.gap;
  const pitchY = slotH + layout.gap;
  const slots = [];
  for (let i = 0; i < 8; i += 1) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    slots.push({
      x: round2(margin + col * pitchX),
      y: round2(headerH + row * pitchY),
      w: slotW,
      h: slotH,
    });
  }
  return slots;
}

/** Split board: four columns × two rows, partner-local 2×2 grids interleaved. */
function splitSlots(layout) {
  const { margin, headerH, slotW, slotH } = layout;
  const pitchX = slotW + layout.gap;
  const pitchY = slotH + layout.gap;
  const slots = [];
  for (let i = 0; i < 8; i += 1) {
    const p = i % 2; // partner: 0 = A, 1 = B
    const k = Math.floor(i / 2); // partner-local shot index 0..3
    const row = Math.floor(k / 2);
    const col = (k % 2) + p * 2;
    slots.push({
      x: round2(margin + col * pitchX),
      y: round2(headerH + row * pitchY),
      w: slotW,
      h: slotH,
    });
  }
  return slots;
}

export const LAYOUTS = {
  strip: { ...STRIP, slots: stripSlots(STRIP) },
  split: { ...SPLIT, slots: splitSlots(SPLIT) },
};

/* ------------------------------------------------------------------ */
/* Templates / filters / pose packs / colours / limits                 */
/* ------------------------------------------------------------------ */

export const TEMPLATES = [
  // order = tray order
  { id: "classic", label: "Classic Arcade" },
  { id: "checker", label: "Y2K Checkerboard" },
  { id: "comic", label: "Comic Panel" },
  { id: "airmail", label: "Air-Mail Postcard" },
  { id: "notebook", label: "Notebook Scrapbook" },
  { id: "ears", label: "Bear & Bunny" },
  { id: "ticket", label: "LDR Express" },
  { id: "starry", label: "Starry Night" },
  { id: "risograph", label: "Riso Overprint" },
  { id: "vhs", label: "VHS Tape" },
  { id: "polaroid", label: "Instant Polaroid" },
  { id: "confetti", label: "Confetti Party" },
];

export const FILTERS = [
  { id: "natural", label: "Natural", css: "none" },
  { id: "warm", label: "Warm Film", css: "brightness(1.02) contrast(1.06) saturate(1.05)" },
  { id: "noir", label: "B&W Noir", css: "grayscale(1) contrast(1.18) brightness(0.98)" },
  { id: "peach", label: "Soft Peach", css: "brightness(1.05) contrast(0.96) saturate(1.02)" },
  { id: "y2k", label: "Y2K", css: "saturate(1.15) contrast(1.12) brightness(1.03)" },
  { id: "chrome", label: "Chrome", css: "contrast(1.22) saturate(0.88) brightness(1.03)" },
  { id: "faded", label: "Faded Print", css: "contrast(0.84) brightness(1.08) saturate(0.72)" },
  { id: "cyber", label: "Cyber", css: "saturate(1.4) contrast(1.18) brightness(0.98)" },
  { id: "mint", label: "Mint Cool", css: "brightness(1.04) saturate(0.94) contrast(1.04)" },
  { id: "sunset", label: "Sunset", css: "brightness(1.03) saturate(1.18) contrast(1.1)" },
  { id: "bluehour", label: "Blue Hour", css: "brightness(0.93) saturate(0.9) contrast(1.12)" },
  { id: "sepia", label: "Sepia", css: "grayscale(1) sepia(0.55) contrast(1.06)" },
  { id: "lomo", label: "Lomo", css: "saturate(1.3) contrast(1.24) brightness(0.96)" },
];

export const POSE_PACKS = [
  {
    id: "heart",
    label: "Half-Heart",
    cues: ["Hold half a heart…", "…and match it", "Hands up!", "Big smile"],
  },
  {
    id: "screen",
    label: "Across the Screen",
    cues: ["Lean in close", "Wave hello", "Point at them", "Blow a kiss"],
  },
  {
    id: "silly",
    label: "Silly Faces",
    cues: ["Silly face", "Tongue out", "Cross your eyes", "Freeze!"],
  },
  {
    id: "hug",
    label: "Long-Distance Hug",
    cues: ["Arms out", "Hug the air", "Squeeze", "Hold it"],
  },
];

export const COLORS = {
  cream: "#FFFDF5",
  ink: "#1E1E1E",
  butter: "#FFE66D",
  pink: "#FF8FAB",
  sky: "#8ECAE6",
  mint: "#B8F2E6",
  red: "#EF476F",
  blue: "#118AB2",
  navy: "#141B41",
};

export const LIMITS = { nameMax: 24, cityMax: 32, captionMax: 48, maxUploadMB: 10, pngLimitMB: 8 };

export const DEFAULT_TEMPLATE = "classic";
export const DEFAULT_LAYOUT = "strip";
export const DEFAULT_FILTER = "natural";
export const DEFAULT_POSE_PACK = "heart";

/* ------------------------------------------------------------------ */
/* Developer guard — geometry must equal the v3 §6 numbers              */
/* ------------------------------------------------------------------ */

if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.DEV) {
  const eq = (a, b) => Math.abs(a - b) < 1e-9;
  const s = LAYOUTS.strip.slots;
  const p = LAYOUTS.split.slots;
  const problems = [];
  if (!eq(s[0].x, 30) || !eq(s[0].y, 84)) problems.push("strip slot 0");
  if (!eq(s[1].x, 462)) problems.push("strip slot 1 x");
  if (!eq(s[6].y, 1074)) problems.push("strip slot 6 y");
  if (!eq(p[0].x, 30) || !eq(p[0].y, 84)) problems.push("split slot 0");
  if (!eq(p[7].x, 675) || !eq(p[7].y, 348)) problems.push("split slot 7");
  if (problems.length) {
    // eslint-disable-next-line no-console
    console.warn("TwoOfUs: slot geometry drifted from spec:", problems.join(", "));
  }
}
