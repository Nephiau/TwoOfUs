/**
 * TwoOfUs — capture crop, mirror, filter bake, export blob (WS1).
 *
 * Filter rule (v3 §8.3): the bake path is the source of truth for the PNG and
 * must visually match `FILTERS[].css` to ≤ 2 % mean channel difference. It is a
 * single ImageData pass — `ctx.filter` is never used, because iOS Safari < 17
 * silently ignores it. Everything is plain arithmetic: brightness, contrast on
 * pivot 128, saturation against luma, warmth/tint, vignette, grain.
 */

import imageCompression from "browser-image-compression";

/** Long edge of a stored shot, in px (v3 §6.4). */
const LONG_EDGE = 1000;
const JPEG_QUALITY = 0.8;

/* ------------------------------------------------------------------ */
/* Presets                                                             */
/* ------------------------------------------------------------------ */

/**
 * Internal bake parameters. `ops` is the pipeline order and deliberately
 * mirrors the function order in `FILTERS[].css` — CSS filter functions apply
 * left to right, and applying brightness after contrast gives a different
 * result than the reverse, so the order is part of the spec.
 *
 * Fields: brightness (×), contrast (around pivot 128), saturate (luma mix),
 * grayscale (luma), channel ([r,g,b] additive), tint ({color, amount}),
 * vignette (fractional corner darkening), grain (luma σ).
 */
export const FILTER_BAKE = {
  natural: { ops: [] },
  warm: {
    ops: ["brightness", "contrast", "saturate", "channel", "vignette"],
    brightness: 1.02,
    contrast: 1.06,
    saturate: 1.05,
    channel: [12, 4, -10],
    vignette: 0.12,
  },
  noir: {
    ops: ["grayscale", "contrast", "brightness"],
    grayscale: true,
    contrast: 1.18,
    brightness: 0.98,
  },
  peach: {
    ops: ["brightness", "contrast", "saturate", "tint"],
    brightness: 1.05,
    contrast: 0.96,
    saturate: 1.02,
    tint: { color: [255, 217, 192], amount: 0.18 },
  },
  y2k: {
    ops: ["saturate", "contrast", "brightness", "grain"],
    saturate: 1.15,
    contrast: 1.12,
    brightness: 1.03,
    grain: 8,
  },
  chrome: {
    ops: ["contrast", "saturate", "brightness", "channel"],
    contrast: 1.22,
    saturate: 0.88,
    brightness: 1.03,
    channel: [-6, 0, 10],
  },
  faded: {
    ops: ["brightness", "contrast", "saturate", "tint"],
    brightness: 1.08,
    contrast: 0.84,
    saturate: 0.72,
    tint: { color: [255, 246, 224], amount: 0.16 },
  },
  cyber: {
    ops: ["saturate", "contrast", "brightness", "channel", "vignette"],
    saturate: 1.4,
    contrast: 1.18,
    brightness: 0.98,
    channel: [10, -8, 16],
    vignette: 0.2,
  },
  mint: {
    ops: ["brightness", "saturate", "contrast", "tint"],
    brightness: 1.04,
    saturate: 0.94,
    contrast: 1.04,
    tint: { color: [184, 242, 230], amount: 0.14 },
  },
  sunset: {
    ops: ["brightness", "saturate", "contrast", "channel", "vignette"],
    brightness: 1.03,
    saturate: 1.18,
    contrast: 1.1,
    channel: [18, 4, -16],
    vignette: 0.14,
  },
  bluehour: {
    ops: ["brightness", "saturate", "contrast", "channel", "tint"],
    brightness: 0.93,
    saturate: 0.9,
    contrast: 1.12,
    channel: [-8, 0, 16],
    tint: { color: [30, 60, 120], amount: 0.1 },
  },
  sepia: {
    ops: ["grayscale", "tint", "contrast"],
    grayscale: true,
    tint: { color: [222, 184, 135], amount: 0.55 },
    contrast: 1.06,
  },
  lomo: {
    ops: ["saturate", "contrast", "brightness", "vignette", "grain"],
    saturate: 1.3,
    contrast: 1.24,
    brightness: 0.96,
    vignette: 0.34,
    grain: 5,
  },
};

function bakeFor(filter) {
  return FILTER_BAKE[filter] || FILTER_BAKE.natural;
}

/* ------------------------------------------------------------------ */
/* Canvas helpers                                                      */
/* ------------------------------------------------------------------ */

function makeCanvas(w, h) {
  if (typeof document === "undefined") throw new Error("No DOM canvas available.");
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return canvas;
}

function ctxOf(canvas) {
  // `willReadFrequently` keeps the frame in CPU memory — we always read it back
  // for the filter bake, so this avoids a GPU→CPU readback per capture.
  const ctx =
    canvas.getContext("2d", { willReadFrequently: true }) || canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");
  return ctx;
}

function release(canvas) {
  // iOS keeps the backing store alive until the dimensions are zeroed.
  try {
    canvas.width = 0;
    canvas.height = 0;
  } catch {
    /* nothing to do */
  }
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    const done = (blob) => {
      if (blob) resolve(blob);
      else {
        const error = new Error("Couldn't encode the image.");
        error.code = "EXPORT_FAILED";
        reject(error);
      }
    };
    try {
      if (typeof canvas.toBlob === "function") {
        canvas.toBlob(done, type, quality);
      } else {
        const url = canvas.toDataURL(type, quality);
        done(dataUrlToBlobSync(url, type));
      }
    } catch (cause) {
      const error = new Error("Couldn't encode the image.");
      error.code = cause && cause.name === "SecurityError" ? "TAMPERED_CANVAS" : "EXPORT_FAILED";
      reject(error);
    }
  });
}

/* ------------------------------------------------------------------ */
/* Filter bake — one pass over the pixel buffer                        */
/* ------------------------------------------------------------------ */

/** Deterministic PRNG so repeated exports of the same shot are identical. */
function makeRandom(seed) {
  let s = seed >>> 0 || 0x9e3779b9;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

/**
 * Apply a preset to an ImageData in place. Returns the same object.
 * @param {ImageData} imageData
 * @param {object} preset one of FILTER_BAKE
 * @param {number} seed grain seed
 */
export function bakePixels(imageData, preset, seed = 1) {
  const p = preset || {};
  const ops = Array.isArray(p.ops) ? p.ops : [];
  if (!ops.length || !imageData || !imageData.data) return imageData;

  const data = imageData.data;
  const width = imageData.width;
  const height = imageData.height;

  const brightness = p.brightness == null ? 1 : p.brightness;
  const contrast = p.contrast == null ? 1 : p.contrast;
  const saturation = p.saturate == null ? 1 : p.saturate;
  const grayscale = Boolean(p.grayscale);
  const channel = Array.isArray(p.channel) ? p.channel : null;
  const tint = p.tint || null;
  const tintAmount = tint ? tint.amount : 0;
  const invTint = 1 - tintAmount;
  const vignette = p.vignette || 0;
  const grain = p.grain || 0;
  const rand = grain ? makeRandom(seed) : null;

  const cx = width / 2;
  const cy = height / 2;
  const maxDist = Math.sqrt(cx * cx + cy * cy) || 1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      for (let o = 0; o < ops.length; o += 1) {
        const op = ops[o];
        if (op === "brightness") {
          if (brightness !== 1) {
            r *= brightness;
            g *= brightness;
            b *= brightness;
          }
        } else if (op === "contrast") {
          if (contrast !== 1) {
            r = (r - 128) * contrast + 128;
            g = (g - 128) * contrast + 128;
            b = (b - 128) * contrast + 128;
          }
        } else if (op === "saturate") {
          if (saturation !== 1) {
            const luma = 0.299 * r + 0.587 * g + 0.114 * b;
            r = luma + (r - luma) * saturation;
            g = luma + (g - luma) * saturation;
            b = luma + (b - luma) * saturation;
          }
        } else if (op === "grayscale") {
          if (grayscale) {
            const luma = 0.299 * r + 0.587 * g + 0.114 * b;
            r = luma;
            g = luma;
            b = luma;
          }
        } else if (op === "channel") {
          if (channel) {
            r += channel[0];
            g += channel[1];
            b += channel[2];
          }
        } else if (op === "tint") {
          if (tint) {
            r = r * invTint + tint.color[0] * tintAmount;
            g = g * invTint + tint.color[1] * tintAmount;
            b = b * invTint + tint.color[2] * tintAmount;
          }
        } else if (op === "vignette") {
          if (vignette) {
            const dx = x - cx;
            const dy = y - cy;
            const d = Math.sqrt(dx * dx + dy * dy) / maxDist;
            const factor = 1 - vignette * d * d;
            r *= factor;
            g *= factor;
            b *= factor;
          }
        } else if (op === "grain") {
          if (rand) {
            // Three uniforms sum to ≈ gaussian (σ ≈ 0.5); scale to the preset σ.
            const n = (rand() + rand() + rand() - 1.5) * (grain / 0.5);
            r += n;
            g += n;
            b += n;
          }
        }
      }

      data[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      data[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
      // alpha untouched
    }
  }

  return imageData;
}

/* ------------------------------------------------------------------ */
/* Capture                                                             */
/* ------------------------------------------------------------------ */

/** Center-crop source rect (`object-fit: cover`) for a target aspect (w/h). */
export function coverCrop(srcW, srcH, aspect) {
  const target = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const srcAspect = srcW / srcH;
  let sw = srcW;
  let sh = srcH;
  if (srcAspect > target) {
    // source is wider — trim the sides
    sw = srcH * target;
    sh = srcH;
  } else {
    sw = srcW;
    sh = srcW / target;
  }
  return {
    sx: Math.max(0, (srcW - sw) / 2),
    sy: Math.max(0, (srcH - sh) / 2),
    sw: Math.max(1, sw),
    sh: Math.max(1, sh),
  };
}

/** Fit a crop of `aspect` into a LONG_EDGE-long box. */
function outputSize(aspect) {
  const a = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  return a >= 1
    ? { w: LONG_EDGE, h: Math.round(LONG_EDGE / a) }
    : { w: Math.round(LONG_EDGE * a), h: LONG_EDGE };
}

/**
 * Grab one slot-ready frame from the live <video>.
 *
 * Center-crops to `aspect`, mirrors horizontally, downsizes so the long edge is
 * 1000 px, bakes the filter in one ImageData pass, and resolves a JPEG blob.
 *
 * @param {HTMLVideoElement} video
 * @param {{aspect?: number, filter?: string}} options
 * @returns {Promise<Blob>}
 */
export async function captureFromVideo(video, { aspect = 4 / 3, filter = "natural" } = {}) {
  const srcW = video && (video.videoWidth || video.width || 0);
  const srcH = video && (video.videoHeight || video.height || 0);
  if (!srcW || !srcH) {
    const error = new Error("The camera frame isn't ready yet.");
    error.code = "CAM_NOT_FOUND";
    throw error;
  }

  const { sx, sy, sw, sh } = coverCrop(srcW, srcH, aspect);
  const { w, h } = outputSize(aspect);

  const canvas = makeCanvas(w, h);
  try {
    const ctx = ctxOf(canvas);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // Mirror: translate by the width then scale -1 in x. The crop stays the
    // same, so the result is the user's view as they see it in the mirror.
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, w, h);
    ctx.restore();

    const preset = bakeFor(filter);
    if (preset !== FILTER_BAKE.natural && typeof ctx.getImageData === "function") {
      try {
        const frame = ctx.getImageData(0, 0, w, h);
        bakePixels(frame, preset, 7);
        ctx.putImageData(frame, 0, 0);
      } catch {
        /* getImageData can fail on a tainted or exhausted canvas — ship unfiltered */
      }
    }

    const blob = await canvasToBlob(canvas, "image/jpeg", JPEG_QUALITY);
    return blob;
  } finally {
    release(canvas);
  }
}

/* ------------------------------------------------------------------ */
/* Post-processing / helpers                                           */
/* ------------------------------------------------------------------ */

/**
 * Shrink a shot for upload. Falls back to the input blob on any failure — a
 * slightly larger file must never block the flow.
 * @param {Blob} blob
 * @returns {Promise<Blob>}
 */
export async function compressShot(blob) {
  if (!blob) return blob;
  try {
    const compressed = await imageCompression(blob, {
      maxSizeMB: 0.25,
      maxWidthOrHeight: 1000,
      fileType: "image/jpeg",
      useWebWorker: false,
    });
    return compressed instanceof Blob ? compressed : blob;
  } catch {
    return blob;
  }
}

/**
 * Normalise a Blob/File (or a data:/blob: URL) into a Blob.
 * @param {Blob|File|string} blobOrFile
 * @returns {Promise<Blob>}
 */
export async function readAsBlob(blobOrFile) {
  if (typeof Blob !== "undefined" && blobOrFile instanceof Blob) return blobOrFile;
  if (typeof blobOrFile === "string" && blobOrFile) {
    const response = await fetch(blobOrFile);
    if (!response.ok) throw new Error("Couldn't read that image.");
    return response.blob();
  }
  throw new Error("Expected a Blob, File, or URL string.");
}

/** Object URL for previews; "" when unsupported. */
export function objectUrl(blob) {
  if (!blob || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return "";
  try {
    return URL.createObjectURL(blob);
  } catch {
    return "";
  }
}

/** Release an object URL. Safe on "", null, and non-object URLs. */
export function revoke(url) {
  if (!url || typeof url !== "string") return;
  if (typeof URL === "undefined" || typeof URL.revokeObjectURL !== "function") return;
  if (!url.startsWith("blob:")) return;
  try {
    URL.revokeObjectURL(url);
  } catch {
    /* already revoked */
  }
}

function dataUrlToBlobSync(dataUrl, fallbackType) {
  const comma = dataUrl.indexOf(",");
  if (comma < 0) throw new Error("Malformed data URL.");
  const header = dataUrl.slice(0, comma);
  const body = dataUrl.slice(comma + 1);
  const type = /data:([^;]+)/.exec(header)?.[1] || fallbackType || "image/png";
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}

/**
 * Export a Konva stage as a PNG Blob at pixelRatio 2 (v3 §6.5).
 * @param {import("konva").Stage} stage
 * @returns {Promise<Blob>}
 */
export async function canvasToPngBlob(stage) {
  if (!stage || typeof stage.toDataURL !== "function") {
    const error = new Error("Nothing to export.");
    error.code = "EXPORT_FAILED";
    throw error;
  }

  let dataUrl;
  try {
    dataUrl = stage.toDataURL({ pixelRatio: 2, mimeType: "image/png" });
  } catch (cause) {
    const error = new Error(
      cause && cause.name === "SecurityError"
        ? "Images were blocked by the browser."
        : "Couldn't build the image.",
    );
    error.code = cause && cause.name === "SecurityError" ? "TAMPERED_CANVAS" : "EXPORT_FAILED";
    throw error;
  }

  if (!dataUrl || typeof dataUrl !== "string") {
    const error = new Error("Couldn't build the image.");
    error.code = "EXPORT_FAILED";
    throw error;
  }

  try {
    return dataUrlToBlobSync(dataUrl, "image/png");
  } catch (cause) {
    const error = new Error("Couldn't build the image.");
    error.code = "EXPORT_FAILED";
    error.cause = cause;
    throw error;
  }
}
