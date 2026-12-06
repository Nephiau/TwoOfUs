/**
 * TwoOfUs — localStorage wrappers (WS1).
 *
 * Everything is JSON-safe and swallowed: private mode, quota errors, and
 * corrupted values all degrade to `null` instead of throwing. The UI treats a
 * missing value as "never happened", so a broken store can never block a flow.
 */

const KEY_INVITE = "twoofus.lastInvite";
const KEY_STRIP = "twoofus.lastStrip";

/** 7 days — v3 §16 "last invite card" window. */
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function store() {
  try {
    if (typeof localStorage === "undefined" || !localStorage) return null;
    return localStorage;
  } catch {
    // Safari can throw merely on property access in some privacy modes.
    return null;
  }
}

function readRaw(key) {
  const db = store();
  if (!db) return null;
  try {
    return db.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key, value) {
  const db = store();
  if (!db) return false;
  try {
    db.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function readJson(key) {
  const raw = readRaw(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function nowSeconds() {
  return Math.floor(Date.now() / 1000);
}

/**
 * Normalise a stored entry. Accepts `{ url, ts }`; `ts` may be seconds or ms
 * (older writes) and is returned in seconds.
 */
function readEntry(key) {
  const value = readJson(key);
  if (!value) return null;
  const url = typeof value.url === "string" ? value.url.trim() : "";
  if (!url) return null;
  let ts = Number(value.ts);
  if (!Number.isFinite(ts) || ts <= 0) ts = nowSeconds();
  if (ts > 1e12) ts = Math.floor(ts / 1000); // ms → s
  return { url, ts: Math.floor(ts) };
}

/** Drop the entry once it is older than the 7-day window. */
function fresh(entry) {
  if (!entry) return null;
  if (nowSeconds() - entry.ts > MAX_AGE_MS / 1000) return null;
  return entry;
}

function writeEntry(key, url) {
  if (typeof url !== "string" || !url.trim()) return;
  try {
    writeRaw(key, JSON.stringify({ url: url.trim(), ts: nowSeconds() }));
  } catch {
    /* unserialisable — nothing to save */
  }
}

export const storage = {
  /** @returns {{url: string, ts: number} | null} ts in seconds */
  getLastInvite() {
    return fresh(readEntry(KEY_INVITE));
  },

  /** @param {string} url */
  setLastInvite(url) {
    writeEntry(KEY_INVITE, url);
  },

  /** @returns {{url: string, ts: number} | null} ts in seconds */
  getLastStrip() {
    return fresh(readEntry(KEY_STRIP));
  },

  /** @param {string} url */
  setLastStrip(url) {
    writeEntry(KEY_STRIP, url);
  },

  /**
   * Drop the session entries. Credentials are owned by `cloudinary.js` and
   * deliberately survive — "start over" must not force re-entering settings.
   */
  clear() {
    const db = store();
    if (!db) return;
    for (const key of [KEY_INVITE, KEY_STRIP]) {
      try {
        db.removeItem(key);
      } catch {
        /* keep going */
      }
    }
  },
};

export default storage;
