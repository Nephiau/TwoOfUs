/**
 * TwoOfUs — payload encode/decode/validate (WS1).
 *
 * CORRECTION vs twoofus.md §5: the invite payload carries **Partner A's 4 ids
 * only**. B's photos do not exist when the invite link is made; the studio
 * assembles the full 8-slot array from the canonical SLOT_ORDER. ids[]
 * therefore holds A's shots in capture order (a1..a4) and is 4 long, not 8.
 *
 * Validation is total: nothing here throws. Every failure is
 * `{ ok: false, code }` with code === "BAD_LINK" for invites and
 * "STRIP_LINK_BAD" for return links.
 */

import LZString from "lz-string";
import { TEMPLATES, SLOT_ORDER, PARTNER_SLOTS } from "./constants.js";

const INVITE_VERSION = 3;
const STRIP_VERSION = 1;

/** Hard ceiling on the decompressed JSON (v3 §5.1). */
const MAX_JSON = 4096;

const CLOUD_RE = /^[a-z0-9-]{1,64}$/;
const PRESET_RE = /^[A-Za-z0-9_-]{1,64}$/;
const ID_RE = /^[A-Za-z0-9_\-/]{1,80}$/;
const LAYOUT_IDS = ["strip", "split"];
const TEMPLATE_IDS = TEMPLATES.map((t) => t.id);

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function isPlainObject(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Trim, strip control characters (C0 + DEL + C1), and clamp to `max` chars.
 * Returns "" for anything that is not a string/number.
 */
function cleanText(value, max) {
  if (typeof value !== "string") return "";
  // eslint-disable-next-line no-control-regex
  const stripped = value.replace(/[\u0000-\u001F\u007F-\u009F]/g, " ");
  const trimmed = stripped.trim().replace(/\s+/g, " ");
  return trimmed.slice(0, max);
}

function pickLayout(value, fallback) {
  return LAYOUT_IDS.includes(value) ? value : fallback;
}

function pickTemplate(value, fallback) {
  return TEMPLATE_IDS.includes(value) ? value : fallback;
}

/** Matches the charset used by every Cloudinary public_id we emit. */
export function isValidId(value) {
  return typeof value === "string" && ID_RE.test(value);
}

/* ------------------------------------------------------------------ */
/* URL plumbing                                                        */
/* ------------------------------------------------------------------ */

/** `${origin}${pathname}?<key>=<lz>`, falling back to a relative URL. */
function buildUrl(key, lz) {
  const origin = typeof window !== "undefined" && window.location ? window.location.origin : "";
  const path =
    typeof window !== "undefined" && window.location && window.location.pathname
      ? window.location.pathname
      : "/";
  // file:// origins serialise as "null" — a relative URL is the only usable form.
  const base = origin && origin !== "null" ? `${origin}${path}` : path || "/";
  const joiner = base.includes("?") ? "&" : "?";
  return `${base}${joiner}${key}=${lz}`;
}

/* ------------------------------------------------------------------ */
/* Invite (?s=)                                                        */
/* ------------------------------------------------------------------ */

/**
 * Build the full invite URL.
 * @param {{a?:{n?:string,c?:string}, b?:{n?:string,c?:string}, layout?:string,
 *          template?:string, cloud?:string, preset?:string, ids?:string[]}} input
 * @returns {string} full URL, or "" if there is nothing valid to encode
 */
export function encodeInvite(input) {
  const src = isPlainObject(input) ? input : {};
  const a = isPlainObject(src.a) ? src.a : {};
  const b = isPlainObject(src.b) ? src.b : {};

  const ids = (Array.isArray(src.ids) ? src.ids : [])
    .filter(isValidId)
    .slice(0, PARTNER_SLOTS.a.length);

  // A link without a cloud name can never load photos, and a link with fewer
  // than A's 4 shots can never decode — refuse to emit either.
  const cloud = typeof src.cloud === "string" ? src.cloud.trim() : "";
  if (!CLOUD_RE.test(cloud) || ids.length !== PARTNER_SLOTS.a.length) return "";

  const payload = {
    v: INVITE_VERSION,
    cn: cloud,
    l: pickLayout(src.layout, "strip"),
    t: pickTemplate(src.template, "classic"),
    a: { n: cleanText(a.n, 24), c: cleanText(a.c, 32) },
    b: { n: cleanText(b.n, 24), c: cleanText(b.c, 32) },
    ids,
  };

  const preset = typeof src.preset === "string" ? src.preset.trim() : "";
  if (PRESET_RE.test(preset)) payload.ps = preset;

  try {
    const lz = LZString.compressToEncodedURIComponent(JSON.stringify(payload));
    if (!lz) return "";
    return buildUrl("s", lz);
  } catch {
    return "";
  }
}

/** @returns {{ok:true, payload:object} | {ok:false, code:"BAD_LINK"}} */
export function decodeInvite(sParam) {
  const bad = { ok: false, code: "BAD_LINK" };
  if (typeof sParam !== "string" || sParam.length === 0) return bad;
  // A compressed URL component is never this long; bail before inflating.
  if (sParam.length > MAX_JSON) return bad;

  let json;
  try {
    json = LZString.decompressFromEncodedURIComponent(sParam);
  } catch {
    return bad;
  }
  if (!json || typeof json !== "string" || json.length > MAX_JSON) return bad;

  let raw;
  try {
    raw = JSON.parse(json);
  } catch {
    return bad;
  }
  if (!isPlainObject(raw)) return bad;

  if (raw.v !== INVITE_VERSION) return bad;
  if (typeof raw.cn !== "string" || !CLOUD_RE.test(raw.cn)) return bad;
  if (!LAYOUT_IDS.includes(raw.l)) return bad;

  const idsRaw = Array.isArray(raw.ids) ? raw.ids : [];
  if (idsRaw.length !== PARTNER_SLOTS.a.length) return bad;
  if (!idsRaw.every(isValidId)) return bad;

  const a = isPlainObject(raw.a) ? raw.a : {};
  const b = isPlainObject(raw.b) ? raw.b : {};
  const aName = cleanText(a.n, 24);
  const aCity = cleanText(a.c, 32);
  const bName = cleanText(b.n, 24);
  const bCity = cleanText(b.c, 32);
  if (!aName || !bName) return bad;

  const payload = {
    v: INVITE_VERSION,
    cn: raw.cn,
    l: raw.l,
    t: pickTemplate(raw.t, "classic"),
    a: { n: aName, c: aCity },
    b: { n: bName, c: bCity },
    ids: idsRaw.slice(),
  };
  if (typeof raw.ps === "string" && PRESET_RE.test(raw.ps)) payload.ps = raw.ps;

  return { ok: true, payload };
}

/**
 * Expand the invite's 4 A-ids into the canonical 8-slot array, leaving B's
 * slots null. The studio fills B after Partner B uploads.
 * @param {string[]} aIds ids in capture order (a1..a4)
 * @returns {(string|null)[]} index-aligned with SLOT_ORDER
 */
export function aIdsToSlots(aIds) {
  const out = new Array(SLOT_ORDER.length).fill(null);
  const list = Array.isArray(aIds) ? aIds : [];
  PARTNER_SLOTS.a.forEach((slotIndex, k) => {
    const id = list[k];
    if (isValidId(id)) out[slotIndex] = id;
  });
  return out;
}

/* ------------------------------------------------------------------ */
/* Return strip (?r=)                                                  */
/* ------------------------------------------------------------------ */

/**
 * Build the full viewer URL.
 * @param {{cloud?:string, id?:string, layout?:string, template?:string,
 *          a?:{n?:string}, b?:{n?:string}, ts?:number}} input
 * @returns {string} full URL, or "" if invalid
 */
export function encodeStrip(input) {
  const src = isPlainObject(input) ? input : {};
  const a = isPlainObject(src.a) ? src.a : {};
  const b = isPlainObject(src.b) ? src.b : {};

  const cloud = typeof src.cloud === "string" ? src.cloud.trim() : "";
  const id = typeof src.id === "string" ? src.id.trim() : "";
  if (!CLOUD_RE.test(cloud) || !isValidId(id)) return "";

  // `ts` is seconds since the epoch (v3 §5.2). Callers pass `Date.now()` often
  // enough that ms input is normalised here rather than rejected.
  let ts = Number(src.ts);
  if (!Number.isFinite(ts) || ts <= 0) ts = Date.now();
  ts = ts > 1e12 ? Math.floor(ts / 1000) : Math.floor(ts);

  const payload = {
    v: STRIP_VERSION,
    cn: cloud,
    id,
    l: pickLayout(src.layout, "strip"),
    t: pickTemplate(src.template, "classic"),
    a: { n: cleanText(a.n, 24) },
    b: { n: cleanText(b.n, 24) },
    ts,
  };

  try {
    const lz = LZString.compressToEncodedURIComponent(JSON.stringify(payload));
    if (!lz) return "";
    return buildUrl("r", lz);
  } catch {
    return "";
  }
}

/** @returns {{ok:true, payload:object} | {ok:false, code:"STRIP_LINK_BAD"}} */
export function decodeStrip(rParam) {
  const bad = { ok: false, code: "STRIP_LINK_BAD" };
  if (typeof rParam !== "string" || rParam.length === 0) return bad;
  if (rParam.length > MAX_JSON) return bad;

  let json;
  try {
    json = LZString.decompressFromEncodedURIComponent(rParam);
  } catch {
    return bad;
  }
  if (!json || typeof json !== "string" || json.length > MAX_JSON) return bad;

  let raw;
  try {
    raw = JSON.parse(json);
  } catch {
    return bad;
  }
  if (!isPlainObject(raw)) return bad;

  if (raw.v !== STRIP_VERSION) return bad;
  if (typeof raw.cn !== "string" || !CLOUD_RE.test(raw.cn)) return bad;
  if (!isValidId(raw.id)) return bad;

  const a = isPlainObject(raw.a) ? raw.a : {};
  const b = isPlainObject(raw.b) ? raw.b : {};
  const aName = cleanText(a.n, 24);
  const bName = cleanText(b.n, 24);
  if (!aName || !bName) return bad;

  const ts = Number.isFinite(raw.ts) ? Math.max(0, Math.floor(raw.ts)) : 0;

  return {
    ok: true,
    payload: {
      v: STRIP_VERSION,
      cn: raw.cn,
      id: raw.id,
      l: pickLayout(raw.l, "strip"),
      t: pickTemplate(raw.t, "classic"),
      a: { n: aName },
      b: { n: bName },
      ts,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Query string                                                        */
/* ------------------------------------------------------------------ */

/**
 * Read `?s=` and `?r=` from window.location.search. Node-safe: with no window
 * this returns `{ s: null, r: null }` without touching the DOM.
 * @returns {{s: string|null, r: string|null}}
 */
export function readQuery() {
  if (typeof window === "undefined" || !window.location) return { s: null, r: null };
  let params;
  try {
    params = new URLSearchParams(window.location.search || "");
  } catch {
    return { s: null, r: null };
  }
  const read = (key) => {
    const value = params.get(key);
    return typeof value === "string" && value.length > 0 ? value : null;
  };
  return { s: read("s"), r: read("r") };
}
