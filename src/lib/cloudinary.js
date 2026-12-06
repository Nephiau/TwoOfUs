/**
 * TwoOfUs — Cloudinary client (WS1).
 *
 * Credentials come from build-time env only:
 *   1. an explicit `{ cloud, preset }` passed by the caller (the invite link)
 *   2. import.meta.env.VITE_CLOUDINARY_CLOUD_NAME / _UPLOAD_PRESET
 *
 * Reads never need a preset; only writes do. Failures are `Error`s carrying a
 * `.code` from the §10 matrix: CLOUDINARY_MISSING | CLOUDINARY_REJECTED |
 * UPLOAD_NETWORK | PHOTO_LOAD_FAILED.
 */

const API_ROOT = "https://api.cloudinary.com/v1_1";
const RES_ROOT = "https://res.cloudinary.com";

/* ------------------------------------------------------------------ */
/* Credentials                                                         */
/* ------------------------------------------------------------------ */

function env(name) {
  try {
    const bag = import.meta && import.meta.env;
    const value = bag && bag[name];
    return typeof value === "string" ? value.trim() : "";
  } catch {
    return "";
  }
}

function str(value) {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * @returns {{cloud: string, preset: string}} trimmed, "" when absent
 */
export function getCreds() {
  return {
    cloud: env("VITE_CLOUDINARY_CLOUD_NAME"),
    preset: env("VITE_CLOUDINARY_UPLOAD_PRESET"),
  };
}

/* ------------------------------------------------------------------ */
/* Upload                                                              */
/* ------------------------------------------------------------------ */

function fail(code, message, extra) {
  const error = new Error(message);
  error.code = code;
  if (extra) error.detail = extra;
  return error;
}

function resolveWrite(cloud, preset) {
  const fallback = getCreds();
  const resolvedCloud = str(cloud) || fallback.cloud;
  const resolvedPreset = str(preset) || fallback.preset;
  if (!resolvedCloud || !resolvedPreset) {
    throw fail(
      "CLOUDINARY_MISSING",
      "Cloudinary cloud name and upload preset are required to upload.",
    );
  }
  return { cloud: resolvedCloud, preset: resolvedPreset };
}

async function post(blob, folder, cloud, preset) {
  if (typeof Blob === "undefined" || !(blob instanceof Blob) || blob.size === 0) {
    throw fail("CLOUDINARY_REJECTED", "Nothing to upload.");
  }

  const form = new FormData();
  form.append("file", blob);
  form.append("upload_preset", preset);
  form.append("folder", folder);

  let response;
  try {
    response = await fetch(`${API_ROOT}/${encodeURIComponent(cloud)}/image/upload`, {
      method: "POST",
      body: form,
    });
  } catch (cause) {
    throw fail("UPLOAD_NETWORK", "Upload failed — check your connection.", cause);
  }

  if (!response.ok) {
    let detail = "";
    try {
      const body = await response.json();
      detail = body && body.error && body.error.message ? String(body.error.message) : "";
    } catch {
      /* Cloudinary sometimes answers with an empty body */
    }
    const code = response.status >= 400 && response.status < 500
      ? "CLOUDINARY_REJECTED"
      : "UPLOAD_NETWORK";
    throw fail(
      code,
      code === "CLOUDINARY_REJECTED"
        ? "Upload was rejected — check the upload preset."
        : "Upload failed — try again.",
      detail,
    );
  }

  let body;
  try {
    body = await response.json();
  } catch (cause) {
    throw fail("UPLOAD_NETWORK", "Upload response was unreadable.", cause);
  }

  if (!body || typeof body.public_id !== "string" || !body.public_id) {
    throw fail("CLOUDINARY_REJECTED", "Upload was rejected — check the upload preset.", body);
  }

  return { public_id: body.public_id, secure_url: str(body.secure_url) };
}

/**
 * Upload one partner frame.
 * @returns {Promise<{public_id: string, secure_url: string}>}
 */
export async function uploadImage(blob, { folder = "twoofus/in", cloud, preset } = {}) {
  const resolved = resolveWrite(cloud, preset);
  return post(blob, folder, resolved.cloud, resolved.preset);
}

/**
 * Upload the optional finished strip (v3 §4.1).
 * @returns {Promise<{public_id: string, secure_url: string}>}
 */
export async function uploadStrip(blob, { folder = "twoofus/out", cloud, preset } = {}) {
  const resolved = resolveWrite(cloud, preset);
  return post(blob, folder, resolved.cloud, resolved.preset);
}

/* ------------------------------------------------------------------ */
/* Delivery URLs                                                       */
/* ------------------------------------------------------------------ */

function cleanCloud(cloud) {
  const value = str(cloud);
  if (!/^[a-z0-9-]{1,64}$/.test(value)) {
    throw fail("CLOUDINARY_MISSING", "A valid Cloudinary cloud name is required.");
  }
  return value;
}

/** `https://res.cloudinary.com/{cloud}/image/upload/f_auto,q_auto,w_{width}/{id}` */
export function deliveryUrl(cloud, id, width = 1200) {
  const name = cleanCloud(cloud);
  const w = Number.isFinite(width) && width > 0 ? Math.round(width) : 1200;
  return `${RES_ROOT}/${name}/image/upload/f_auto,q_auto,w_${w}/${String(id || "").replace(/^\/+/, "")}`;
}

/** `https://res.cloudinary.com/{cloud}/image/upload/fl_attachment/q_auto/{id}` */
export function attachmentUrl(cloud, id) {
  const name = cleanCloud(cloud);
  return `${RES_ROOT}/${name}/image/upload/fl_attachment/q_auto/${String(id || "").replace(/^\/+/, "")}`;
}

/* ------------------------------------------------------------------ */
/* Preloading                                                          */
/* ------------------------------------------------------------------ */

/**
 * Load an image with CORS enabled (required to keep the export canvas clean).
 * `crossOrigin` is set BEFORE `src`, then `decode()` is awaited.
 * @returns {Promise<HTMLImageElement>}
 */
export async function preloadImage(url) {
  if (typeof Image === "undefined") {
    throw fail("PHOTO_LOAD_FAILED", "Images are not available in this environment.");
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // MUST precede src
    img.decoding = "async";

    const onLoad = () => {
      cleanup();
      resolve(img);
    };
    // `decode()` can reject on Safari even for an image that finished loading,
    // so treat a decoded failure as fatal only when there are no pixels.
    const afterLoad = () => {
      if (typeof img.decode !== "function") {
        onLoad();
        return;
      }
      img.decode().then(onLoad).catch(() => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) onLoad();
        else onError();
      });
    };
    const onError = () => {
      cleanup();
      reject(fail("PHOTO_LOAD_FAILED", "A photo couldn't load."));
    };
    const cleanup = () => {
      img.onload = null;
      img.onerror = null;
    };

    img.onload = afterLoad;
    img.onerror = onError;
    img.src = url;
  });
}

/** Preload every URL; rejects on the first failure. */
export async function preloadAll(urls) {
  const list = Array.isArray(urls) ? urls.filter((u) => typeof u === "string" && u) : [];
  return Promise.all(list.map((url) => preloadImage(url)));
}
