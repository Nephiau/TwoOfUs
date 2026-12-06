// Layout math for the Konva studio. Geometry lives in src/lib/constants.js —
// this module only reads it, never duplicates it.
import {
  DEFAULT_LAYOUT,
  LAYOUTS,
  PARTNER_SLOTS,
  SLOT_ORDER,
} from "../lib/constants.js";

const EMPTY = [];

/**
 * Layout lookup with a safe fallback so a bad `?s=` payload can never blank
 * the studio.
 * @param {string} id
 * @returns {object} a LAYOUTS entry
 */
export function getLayout(id) {
  return LAYOUTS[id] || LAYOUTS[DEFAULT_LAYOUT] || LAYOUTS.strip;
}

/**
 * The rect of slot `i` (canonical SLOT_ORDER index) for a layout id.
 * @param {string} layoutId
 * @param {number} i 0..7
 * @returns {{x:number,y:number,w:number,h:number}|null}
 */
export function slotRect(layoutId, i) {
  const layout = getLayout(layoutId);
  return (layout.slots && layout.slots[i]) || null;
}

/**
 * Turn `{ a: [url×4], b: [url×4] }` into an 8-length array in SLOT_ORDER:
 * a1, b1, a2, b2, a3, b3, a4, b4 → a on even indexes, b on odd indexes.
 * Missing photos become null so the board can render a placeholder.
 * @param {{a?: unknown[], b?: unknown[]} | null | undefined} photos
 * @returns {(unknown|null)[]} length 8
 */
export function photosToSlotMap(photos) {
  const a = (photos && photos.a) || EMPTY;
  const b = (photos && photos.b) || EMPTY;
  return SLOT_ORDER.map((_, i) =>
    i % 2 === 0 ? (a[i / 2] ?? null) : (b[(i - 1) / 2] ?? null)
  );
}

function unionRect(slots, indexes) {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  indexes.forEach((i) => {
    const s = slots[i];
    if (!s) return;
    left = Math.min(left, s.x);
    top = Math.min(top, s.y);
    right = Math.max(right, s.x + s.w);
    bottom = Math.max(bottom, s.y + s.h);
  });
  if (!Number.isFinite(left)) return { x: 0, y: 0, w: 0, h: 0 };
  return { x: left, y: top, w: right - left, h: bottom - top };
}

/**
 * Bounding box of each partner's photo grid, derived from the layout slots.
 * Templates use this to place rails, ears, stamps, etc. without guessing.
 * @param {object} board a LAYOUTS entry
 * @returns {{a:{x:number,y:number,w:number,h:number}, b:{x:number,y:number,w:number,h:number}}}
 */
export function partnerBounds(board) {
  const slots = (board && board.slots) || EMPTY;
  return {
    a: unionRect(slots, PARTNER_SLOTS.a),
    b: unionRect(slots, PARTNER_SLOTS.b),
  };
}

/**
 * Vertical gap between photo rows (24 on strip, 20 on split). Handy for
 * placing numbering in the gutter instead of over a face.
 * @param {object} board
 * @returns {number}
 */
export function rowGap(board) {
  const slots = (board && board.slots) || EMPTY;
  if (slots.length < 5) return 20;
  return Math.max(8, slots[4].y - (slots[2].y + slots[2].h));
}
