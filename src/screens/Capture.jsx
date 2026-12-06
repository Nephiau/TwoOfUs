/**
 * TwoOfUs — the capture screen (WS3).
 *
 * One screen serves both partners: `role="a"` shoots the four source frames,
 * `role="b"` shoots four frames over a ghost of Partner A's matching shot.
 * Every rule that matters here comes from the build contract:
 *
 *  • Crop at capture time to the layout's slot aspect (§6.4) — the studio never
 *    re-crops a face. The viewfinder is locked to the very same aspect and uses
 *    `object-fit: cover`, so what you frame is what lands in the slot.
 *  • The ghost is a DOM-only overlay of Partner A's k-th photo. It is never
 *    composited into the capture — `captureFromVideo(video)` only reads the
 *    `<video>` element — so a ghost can never leak into B's shot (§15.5).
 *  • The CSS filter on the preview is cosmetic; `captureFromVideo` bakes the
 *    matching pixel math (§8.3). Inline style only, never a CSS file.
 *  • Camera cleanup is explicit on unmount *and* on Back: no live track may
 *    survive leaving this screen.
 *  • Every failure is reported as `{ code, message, hint }`; the card UI lives
 *    in App's ErrorCard, not here (§10).
 *  • Reduced motion: no countdown scale, no shutter flash.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CameraView from "../camera/CameraView.jsx";
import { useCountdown } from "../camera/useCountdown.js";
import { playShutter, primeShutter } from "../camera/shutter.js";
import { captureFromVideo } from "../lib/image.js";
import { DEFAULT_POSE_PACK, FILTERS, LAYOUTS, POSE_PACKS } from "../lib/constants.js";
import ShotStepper from "../components/ShotStepper.jsx";
import PhotoFrame from "../components/PhotoFrame.jsx";

const SHOT_COUNT = 4;
const FLASH_MS = 140;

/**
 * Human half of the §10 error object for every camera code. CameraView has
 * already mapped the DOMException to a code; this supplies message + hint.
 */
const CAM_ERRORS = {
  CAM_PERMISSION_DENIED: {
    message: "Camera is blocked",
    hint: "Tap the lock icon in the address bar, allow Camera, then try again.",
  },
  CAM_NOT_FOUND: {
    message: "No camera found",
    hint: "This device has no camera available. Try another device or a different browser.",
  },
  CAM_INSECURE_CONTEXT: {
    message: "Camera needs a secure connection",
    hint: "Open this page over https:// (or on localhost) to use the camera.",
  },
  CAM_BUSY: {
    message: "Camera is in use by another app",
    hint: "Close the other app or tab that is using the camera, then retry.",
  },
  CAM_UNSUPPORTED: {
    message: "This browser can't use a camera",
    hint: "Try the latest Chrome, Safari, or Firefox.",
  },
};

const CAPTURE_FAILED = {
  code: "CAPTURE_FAILED",
  message: "That shot didn't save",
  hint: "Try again",
};

function cameraError(code) {
  const known = Object.prototype.hasOwnProperty.call(CAM_ERRORS, code);
  const copy = known ? CAM_ERRORS[code] : CAM_ERRORS.CAM_UNSUPPORTED;
  return { code: known ? code : "CAM_UNSUPPORTED", message: copy.message, hint: copy.hint };
}

/** Stop every track on a MediaStream. Silent for null/partial streams. */
function stopStream(stream) {
  if (!stream || typeof stream.getTracks !== "function") return;
  try {
    stream.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {
        /* already stopped */
      }
    });
  } catch {
    /* stream torn down already */
  }
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(Boolean(query.matches));
    sync();
    if (typeof query.addEventListener === "function") {
      query.addEventListener("change", sync);
      return () => query.removeEventListener("change", sync);
    }
    if (typeof query.addListener === "function") {
      query.addListener(sync);
      return () => query.removeListener(sync);
    }
    return undefined;
  }, []);

  return reduced;
}

function ShutterIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M3.5 8.5h3l1.4-2h8.2l1.4 2h3v10.5h-17V8.5Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="13.5" r="3.6" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  );
}

function Spinner({ label = null, size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : "true"}
      focusable="false"
      className="shrink-0 animate-spin motion-reduce:animate-none"
    >
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path
        d="M20.5 12a8.5 8.5 0 0 0-8.5-8.5"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * @param {{
 *   role?: "a"|"b",
 *   layout?: "strip"|"split",
 *   partnerName?: string,
 *   ghostSrc?: (k: number) => string|null,
 *   shots?: Blob[],
 *   filter?: string,
 *   posePack?: "heart"|"screen"|"silly"|"hug",
 *   onFilter?: (id: string) => void,
 *   onShot?: (blob: Blob) => void,
 *   onRetake?: (index: number) => void,
 *   onContinue?: () => void,
 *   onCancel?: () => void,
 *   onError?: (err: {code:string,message:string,hint:string}) => void,
 * }} props
 */
export default function Capture({
  role = "a",
  layout = "strip",
  partnerName = "",
  ghostSrc,
  shots = [],
  filter = "natural",
  posePack = DEFAULT_POSE_PACK,
  onFilter,
  onShot,
  onRetake,
  onContinue,
  onCancel,
  onError,
}) {
  const camRef = useRef(null);
  const streamRef = useRef(null);
  const shutterRef = useRef(null);
  const mountedRef = useRef(true);
  const flashTimer = useRef(0);
  const reducedMotion = usePrefersReducedMotion();

  const list = Array.isArray(shots) ? shots : [];
  const layoutDef = LAYOUTS[layout] || LAYOUTS.strip;
  const aspect = layoutDef.aspect || 4 / 3;

  const [seconds, setSeconds] = useState(3);
  const [filterId, setFilterId] = useState(filter || "natural");
  const [camError, setCamError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(false);
  const [retakeSlot, setRetakeSlot] = useState(null); // 0-based slot re-armed
  const [ghostOn, setGhostOn] = useState(true);
  const [ghostOpacity, setGhostOpacity] = useState(40);
  const [camKey, setCamKey] = useState(0); // bumping remounts CameraView for a retry

  const { count, running, start, cancel } = useCountdown(seconds);

  // Follow App when it resets/changes the filter (e.g. start over).
  useEffect(() => {
    if (filter && filter !== filterId) setFilterId(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  // Unmount: never leave a live track behind. react-webcam stops its own stream,
  // but the contract makes this screen responsible, so we stop it explicitly.
  // The stream is also cached in `streamRef` because React may null `camRef`
  // before this cleanup runs.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (flashTimer.current) clearTimeout(flashTimer.current);
      const node = camRef.current;
      const video = node && typeof node === "object" ? node.video : null;
      const stream =
        (node && typeof node === "object" ? node.stream : null) ||
        streamRef.current ||
        (video && video.srcObject) ||
        null;
      stopStream(stream);
      streamRef.current = null;
      cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleReady = useCallback(() => {
    const node = camRef.current;
    const video = node && typeof node === "object" ? node.video : null;
    streamRef.current =
      (node && typeof node === "object" ? node.stream : null) || (video && video.srcObject) || null;
    setCamError(null);
  }, []);

  const shotTotal = Math.min(list.length, SHOT_COUNT);
  const full = shotTotal >= SHOT_COUNT;
  // 0-based slot in focus: the re-armed retake slot, or the next empty slot.
  const focusSlot = Math.min(retakeSlot !== null ? retakeSlot : list.length, SHOT_COUNT - 1);
  const activeSlot = focusSlot + 1; // 1-based, for the stepper + copy

  const pack = useMemo(
    () => POSE_PACKS.find((p) => p.id === (posePack || DEFAULT_POSE_PACK)) || POSE_PACKS[0],
    [posePack],
  );
  const cue = (pack && Array.isArray(pack.cues) && pack.cues[focusSlot]) || "";

  const ghostUrl =
    role === "b" && ghostOn && typeof ghostSrc === "function" && !full
      ? ghostSrc(activeSlot) || null
      : null;

  const activeFilter = FILTERS.find((f) => f.id === filterId) || FILTERS[0];
  const previewFilter = activeFilter.css === "none" ? undefined : activeFilter.css;

  const canShoot = !busy && !full && !camError;
  // Only states that carry information get a line; the idle "tap the button"
  // hint was noise, so it shows nothing until something is actually happening.
  const helperText = camError
    ? "Camera unavailable — allow access, then retry."
    : running
      ? "Hold still…"
      : retakeSlot !== null
        ? `Retaking shot ${retakeSlot + 1} of ${SHOT_COUNT}`
        : full
          ? "All four shots are in. Retake one to swap it."
          : "";

  const emitError = useCallback(
    (err) => {
      if (typeof onError === "function") onError(err);
    },
    [onError],
  );

  const handleCameraError = useCallback(
    (code) => {
      const next = typeof code === "string" ? code : "CAM_UNSUPPORTED";
      setCamError(next);
      cancel();
      emitError(cameraError(next));
    },
    [cancel, emitError],
  );

  /* ------------------------------------------------------------------ shot */

  const takeShot = useCallback(async () => {
    if (!canShoot || !mountedRef.current) return;

    playShutter();
    if (!reducedMotion) {
      setFlash(true);
      if (flashTimer.current) clearTimeout(flashTimer.current);
      flashTimer.current = setTimeout(() => {
        if (mountedRef.current) setFlash(false);
      }, FLASH_MS);
    }

    const video = camRef.current && camRef.current.video;
    setBusy(true);
    try {
      const blob = await captureFromVideo(video, { aspect, filter: filterId });
      if (!blob) throw new Error("empty capture");
      if (!mountedRef.current) return;
      setRetakeSlot(null);
      if (typeof onShot === "function") onShot(blob);
    } catch {
      if (mountedRef.current) emitError({ ...CAPTURE_FAILED });
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  }, [aspect, canShoot, emitError, filterId, onShot, reducedMotion]);

  const handleShutter = useCallback(() => {
    if (camError) return;
    if (running) {
      cancel();
      return;
    }
    if (!canShoot) return;
    // Unlock WebAudio inside this gesture; the countdown fires outside it.
    primeShutter();
    start(() => {
      takeShot();
    });
  }, [camError, canShoot, cancel, running, start, takeShot]);

  const handleFilter = useCallback(
    (id) => {
      setFilterId(id);
      if (typeof onFilter === "function") onFilter(id);
    },
    [onFilter],
  );

  const handleRetake = useCallback(
    (index) => {
      if (busy) return;
      // The slot is already empty and armed — a second tap would delete a
      // second shot from the parent's array.
      if (retakeSlot === index) return;
      cancel();
      setRetakeSlot(index);
      if (typeof onRetake === "function") onRetake(index);
      // Re-arm the camera for that slot and put focus on the shutter so a
      // one-handed retake is a single tap.
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => {
          if (shutterRef.current && typeof shutterRef.current.focus === "function") {
            shutterRef.current.focus();
          }
        });
      }
    },
    [busy, cancel, onRetake],
  );

  const handleContinue = useCallback(() => {
    if (!full || busy) return;
    if (typeof onContinue === "function") onContinue();
  }, [busy, full, onContinue]);

  const handleBack = useCallback(() => {
    cancel();
    const node = camRef.current;
    const video = node && typeof node === "object" ? node.video : null;
    const stream =
      (node && typeof node === "object" ? node.stream : null) ||
      streamRef.current ||
      (video && video.srcObject) ||
      null;
    stopStream(stream);
    streamRef.current = null;
    if (typeof onCancel === "function") onCancel();
  }, [cancel, onCancel]);

  const chooseDuration = useCallback(
    (value) => {
      cancel();
      setSeconds(value);
    },
    [cancel],
  );

  // Remount CameraView after a permission grant — React's ref/stream may be
  // stale once the track died, and a fresh mount re-runs getUserMedia.
  const retryCamera = useCallback(() => {
    stopStream(streamRef.current);
    streamRef.current = null;
    setCamError(null);
    setCamKey((k) => k + 1);
  }, []);

  /* ------------------------------------------------------------------ view */

  return (
    <div className="flex min-h-dvh w-full flex-col bg-cream text-ink lg:justify-center lg:pb-4">
      <header className="mx-auto grid w-full max-w-md grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 pt-4 lg:max-w-5xl lg:px-0 lg:pt-0">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 justify-self-start rounded-full border-2 border-ink bg-cream px-3.5 font-body text-sm font-semibold shadow-[3px_3px_0_#1E1E1E] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
        >
          <span aria-hidden="true" className="text-base leading-none">
            &larr;
          </span>
          Back
        </button>
        <div className="min-w-0 text-center">
          <h1 className="truncate font-display text-[26px] font-bold leading-[0.95] tracking-[-0.03em] lg:text-[2rem]">
            {role === "b" ? "Match the ghost" : "Your four shots"}
          </h1>
          <p className="mt-1.5 truncate font-mono text-[11px] uppercase tracking-[0.14em] text-ink/55">
            {role === "b" && partnerName ? `with ${partnerName}` : "no account — just photos"}
          </p>
        </div>
        <span aria-hidden="true" className="justify-self-end" />
      </header>

      <div className="pb-28 lg:mx-auto lg:grid lg:w-full lg:max-w-5xl lg:grid-cols-[minmax(0,1fr)_360px] lg:h-[calc(100dvh-7rem)] lg:grid-rows-[auto_minmax(0,1fr)_auto] lg:items-start lg:gap-x-8 lg:overflow-hidden lg:gap-y-3 lg:px-4 lg:pb-2 lg:pt-3">
        {/* stepper + countdown — right rail on desktop, first row on phones */}
        <div className="contents lg:col-start-2 lg:row-start-1 lg:block lg:min-w-0">
        <div className="mx-auto flex w-full max-w-md flex-wrap items-center justify-between gap-2 px-4 pt-4 lg:mx-0 lg:max-w-none lg:flex-nowrap lg:px-0 lg:pt-0">
        <ShotStepper count={shotTotal} total={SHOT_COUNT} current={activeSlot} />
        <div className="flex shrink-0 items-center gap-1" role="group" aria-label="Countdown length">
          {[1, 3, 5].map((value) => {
            const selected = seconds === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => chooseDuration(value)}
                aria-pressed={selected}
                aria-label={`${value} second countdown`}
                className={[
                  "min-h-10 min-w-10 rounded-[6px] border-2 border-ink px-1.5 font-mono text-[11px] font-bold leading-none tracking-[0.06em] lg:min-h-11 lg:min-w-11 lg:px-2",
                  selected ? "bg-ink text-cream" : "bg-cream text-ink/50 [@media(hover:hover)]:hover:bg-butter/40",
                  "active:translate-y-[1px]",
                ].join(" ")}
              >
                {value}s
              </button>
            );
          })}
        </div>
        </div>
        </div>

      {/* -------------------------------------------------------- viewfinder */}
      <div className="contents lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:flex lg:min-h-0 lg:min-w-0 lg:self-stretch lg:items-center">
      <div className="mx-auto w-full max-w-md px-4 pt-3 lg:mx-0 lg:max-w-none lg:px-0 lg:pt-0">
        <div
          className="camera-frame relative mx-auto rounded-[18px] border-2 border-ink bg-butter p-2 shadow-[6px_6px_0_#1E1E1E]"
          style={{ "--frame-ar": aspect }}
        >

          <div
            className="relative overflow-hidden rounded-[2px] border-2 border-ink bg-ink"
            style={{ aspectRatio: String(aspect) }}
          >
            <CameraView
              key={camKey}
              ref={camRef}
              className="absolute inset-0 h-full w-full"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                filter: previewFilter,
              }}
              aria-label="Mirrored camera preview"
              onReady={handleReady}
              onError={handleCameraError}
            />

            {/* Ghost guide: A's k-th photo, same box, same cover crop, mirror
                already baked into A's file. Purely visual. */}
            {ghostUrl ? (
              <img
                src={ghostUrl}
                alt=""
                aria-hidden="true"
                draggable="false"
                className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
                style={{ opacity: Math.max(0, Math.min(80, ghostOpacity)) / 100 }}
              />
            ) : null}

            {camError ? (
              <div className="absolute inset-0 grid place-items-center bg-cream/95 px-4 text-center">
                <div className="flex flex-col items-center gap-2">
                  <p className="font-body text-sm font-semibold leading-snug text-ink">
                    {CAM_ERRORS[camError]?.message || "Camera unavailable"}
                  </p>
                  <button
                    type="button"
                    onClick={retryCamera}
                    className="inline-flex min-h-11 items-center rounded-[8px] border-2 border-ink bg-butter px-3 font-body text-sm font-bold shadow-[3px_3px_0_#1E1E1E] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                  >
                    Try camera again
                  </button>
                </div>
              </div>
            ) : null}

            <span
              aria-hidden="true"
              className="absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-[3px] border-2 border-ink bg-cream px-1.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink"
            >
              <span className="h-1.5 w-1.5 bg-red" />
              {ghostOn && ghostUrl ? "ghost" : "live"}
            </span>

            <span
              aria-hidden="true"
              className="absolute bottom-2 left-2 inline-flex items-baseline gap-1 rounded-[3px] border-2 border-ink bg-cream px-1.5 py-1 font-mono text-[11px] font-bold leading-none tracking-[0.08em] text-ink"
            >
              {String(activeSlot).padStart(2, "0")}
              <span className="text-ink/55">/</span>
              {String(SHOT_COUNT).padStart(2, "0")}
            </span>

            {/* Giant chunky countdown badge — readable at arm's length. */}
            {running ? (
              <div className="pointer-events-none absolute inset-0 grid place-items-center">
                <div
                  key={count}
                  aria-hidden="true"
                  className="grid h-36 w-36 place-items-center rounded-full border-[6px] border-ink bg-butter font-body text-8xl font-bold leading-none text-ink shadow-[7px_7px_0_#1E1E1E] motion-safe:animate-pulse"
                >
                  {count > 0 ? count : "!"}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Screen flash — a real flash div, gone when reduced motion is on. */}
      <div
        aria-hidden="true"
        className={[
          "pointer-events-none fixed inset-0 z-30 bg-white transition-opacity duration-150 motion-reduce:hidden",
          flash && !reducedMotion ? "opacity-90" : "opacity-0",
        ].join(" ")}
      />

      </div>

      {/* ---------------------------------------------------------- pose cue */}
      <div className="contents lg:col-start-2 lg:row-start-2 lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col lg:gap-3 lg:overflow-y-auto lg:overscroll-contain lg:pb-1">
      <div className="mx-auto w-full max-w-md px-4 pt-3 lg:mx-0 lg:max-w-none lg:px-0 lg:pt-0">
        <div className="relative rounded-[18px] border-2 border-ink bg-sky px-3.5 py-3 shadow-[3px_3px_0_#1E1E1E]">
          <div className="flex items-start gap-2.5">
            <span
              aria-hidden="true"
              className="mt-0.5 shrink-0 font-mono text-[11px] font-bold uppercase leading-none tracking-[0.1em] text-ink/60"
            >
              cue&nbsp;{String(activeSlot).padStart(2, "0")}/{String(SHOT_COUNT).padStart(2, "0")}
            </span>
            <div className="min-w-0">
              <p className="font-body text-lg font-bold leading-[1.1] tracking-[-0.025em]">{cue}</p>
              <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.11em] text-ink/55">
                {pack ? pack.label : "Pose pack"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ----------------------------------------------------------- filters */}
      <div className="mx-auto w-full max-w-md px-4 pt-4 lg:col-start-2 lg:row-start-3 lg:mx-0 lg:max-w-none lg:px-0 lg:pt-0">
        <p className="mb-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-ink/50">
          filter
        </p>
        <div role="group" aria-label="Photo filter" className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => {
            const selected = f.id === filterId;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => handleFilter(f.id)}
                aria-pressed={selected}
                className={[
                  "min-h-8 shrink-0 rounded-full border-2 border-ink px-2 font-body text-[11px] font-semibold leading-none",
                  selected ? "bg-ink text-cream" : "bg-cream text-ink/70 [@media(hover:hover)]:hover:bg-butter/50",
                  "active:translate-y-[1px]",
                ].join(" ")}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ------------------------------------------------------- ghost guide */}
      {role === "b" ? (
        <div className="mx-auto w-full max-w-md px-4 pt-3 lg:col-start-2 lg:row-start-4 lg:mx-0 lg:max-w-none lg:px-0 lg:pt-0">
          <div className="rounded-[18px] border-2 border-ink bg-mint px-3.5 py-2.5 shadow-[3px_3px_0_#1E1E1E]">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-body text-[13px] font-bold leading-tight tracking-[-0.01em]">
                  {partnerName ? `${partnerName}'s ghost` : "Ghost guide"}
                </p>
                <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-ink/55">
                  guide only
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={ghostOn}
                aria-label="Show ghost guide"
                onClick={() => setGhostOn((v) => !v)}
                className={[
                  "relative inline-flex h-8 w-14 shrink-0 items-center rounded-[6px] border-2 border-ink px-0.5",
                  ghostOn ? "bg-ink" : "bg-cream",
                ].join(" ")}
              >
                <span
                  aria-hidden="true"
                  className={[
                    "h-[22px] w-[22px] rounded-[2px] border-2 border-ink bg-cream transition-transform duration-150 motion-reduce:transition-none",
                    ghostOn ? "translate-x-[22px]" : "translate-x-0",
                  ].join(" ")}
                />
              </button>
            </div>

            {ghostOn ? (
              <div className="mt-2">
                <label
                  htmlFor="ghost-opacity"
                  className="flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink/65"
                >
                  <span>Ghost opacity</span>
                  <span className="tabular-nums">{ghostOpacity}%</span>
                </label>
                <input
                  id="ghost-opacity"
                  type="range"
                  min="0"
                  max="80"
                  step="5"
                  value={ghostOpacity}
                  onChange={(e) => setGhostOpacity(Number(e.target.value) || 0)}
                  aria-valuetext={`${ghostOpacity} percent`}
                  className="h-11 w-full accent-ink"
                />
                {!ghostUrl ? (
                  <p className="font-body text-xs leading-snug text-ink/70">
                    {full
                      ? "All four shots are captured."
                      : partnerName
                        ? `Waiting for ${partnerName}'s shot ${activeSlot}. You can still shoot.`
                        : `Waiting for shot ${activeSlot}. You can still shoot.`}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* ------------------------------------------------------- thumbnails */}
      <div className="mx-auto w-full max-w-md px-4 pb-32 pt-4 lg:mx-0 lg:max-w-none lg:px-0 lg:pb-0 lg:pt-0 lg:min-h-0">
        <div className="grid grid-cols-4 items-start justify-items-center gap-3 lg:mx-auto lg:max-w-[420px]">
          {Array.from({ length: SHOT_COUNT }, (_, i) => {
            const blob = list[i];
            if (blob) {
              return <PhotoFrame key={i} blob={blob} index={i} onRetake={handleRetake} size="sm" />;
            }
            const isActive = i === activeSlot - 1;
            return (
              <div key={i} className="w-full max-w-[96px]">
                <div
                  className={[
                    "grid aspect-[4/3] w-full place-items-center rounded-[14px] border-2",
                    isActive
                      ? "border-ink border-dashed bg-butter/40"
                      : "border-dashed border-ink/30 bg-cream",
                  ].join(" ")}
                  aria-hidden="true"
                >
                  <span
                    className={[
                      "font-mono text-base font-bold leading-none",
                      isActive ? "text-ink/60" : "text-ink/25",
                    ].join(" ")}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        {helperText ? (
          <p className="mt-2 text-center font-body text-xs text-ink/60 lg:mt-3">{helperText}</p>
        ) : null}
      </div>
      </div>

      {/* Sticky action bar on phones; a static footer in the grid on desktop. */}
      <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t-2 border-ink bg-cream/95 px-4 pt-2 backdrop-blur-sm lg:static lg:inset-auto lg:z-auto lg:col-start-2 lg:row-start-3 lg:mt-0 lg:border-t-0 lg:bg-transparent lg:px-0 lg:pt-0 lg:backdrop-blur-none">
        <div className="mx-auto flex w-full max-w-md items-center gap-3 lg:max-w-lg lg:justify-center">
          <button
            ref={shutterRef}
            type="button"
            onClick={handleShutter}
            disabled={!canShoot && !running}
            aria-label={
              running
                ? "Cancel countdown"
                : full
                  ? "All four shots captured"
                  : `Take photo ${activeSlot} of ${SHOT_COUNT}, starts a ${seconds} second countdown`
            }
            aria-busy={busy || undefined}
            className={[
              "relative grid h-[84px] w-[84px] shrink-0 place-items-center rounded-full border-2 border-ink",
              "font-body font-bold shadow-[3px_3px_0_#1E1E1E]",
              "transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
              "disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none",
              busy ? "bg-sky" : running ? "bg-pink" : "bg-butter",
            ].join(" ")}
          >
            <span aria-hidden="true" className="absolute inset-[7px] rounded-full border-2 border-ink/70" />
            {busy ? (
              <Spinner label="Saving shot" size={22} />
            ) : running ? (
              <span aria-hidden="true" className="font-mono text-[11px] font-bold uppercase tracking-[0.14em]">
                stop
              </span>
            ) : (
              <ShutterIcon />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={handleContinue}
              disabled={!full || busy}
              aria-busy={busy || undefined}
              className={[
                "inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-[14px] border-2 border-ink px-4",
                "font-body text-base font-bold leading-none tracking-[-0.015em] text-ink shadow-[3px_3px_0_#1E1E1E]",
                "transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
                "disabled:pointer-events-none disabled:border-ink/25 disabled:bg-cream disabled:text-ink/60 disabled:shadow-none",
                full ? "bg-mint" : "bg-cream",
              ].join(" ")}
            >
              {busy ? <Spinner /> : null}
              {busy
                ? "Saving shot…"
                : full
                  ? "Use these 4 shots"
                  : `Capture ${SHOT_COUNT - shotTotal} more`}
            </button>
          </div>
        </div>
      </div>
      </div>

      {/* Single polite live region for countdown + save state. */}
      <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {running
          ? `Counting down: ${count}`
          : busy
            ? "Saving your shot"
            : `${shotTotal} of ${SHOT_COUNT} shots captured`}
      </span>
    </div>
  );
}
