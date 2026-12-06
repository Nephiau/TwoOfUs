/* Cartoon error card — TwoOfUs.
 *
 * One card, one primary action (spec §10). The card is a fixed overlay so a
 * failure can never leave a half-rendered screen underneath; `onPrimary` is the
 * only escape hatch, and every error in the matrix has exactly one.
 *
 * Treatment: a torn docket, not a dialog. The top band is a solid ink rule with
 * the error code stamped into it rotated, a punched left margin down the body,
 * and the primary action sits *outside* the paper on the page edge — so the
 * escape hatch reads as a physical thing you press, not a form submit.
 *
 * `code` drives the doodle + optional per-browser hint copy for the camera
 * family; `message`/`hint` from the error object always win when present.
 */
import { useEffect, useId, useRef } from "react";
import { Btn, IconButton, MonoLabel } from "./ui.jsx";
import { CameraDoodle, SpeechBubble, Sparkle, CityPin } from "./Doodles.jsx";

const CAMERA_CODES = new Set([
  "CAM_PERMISSION_DENIED",
  "CAM_NOT_FOUND",
  "CAM_INSECURE_CONTEXT",
  "CAM_BUSY",
  "CAM_UNSUPPORTED",
]);

const FALLBACK_HINTS = {
  CAM_PERMISSION_DENIED:
    "Tap the lock icon in the address bar, allow camera access, then retry.",
  CAM_NOT_FOUND: "No camera on this device — try another device or browser.",
  CAM_INSECURE_CONTEXT: "Open the app over https:// or on localhost, then retry.",
  CAM_BUSY: "Close the app that is using the camera — video calls usually hold it.",
  CAM_UNSUPPORTED: "This browser can't use a camera. Open the link in Chrome or Safari.",
  CLOUDINARY_MISSING: "Add your Cloudinary cloud name and upload preset in settings.",
  CLOUDINARY_REJECTED: "The upload preset rejected the file. Check its allowed formats and size.",
  UPLOAD_NETWORK: "The upload didn't reach the network. Check your connection and retry.",
  PHOTO_LOAD_FAILED: "A photo from your partner couldn't load. Retry — if it keeps failing, ask for a new link.",
  BAD_LINK: "This invite link looks broken. Ask your partner to resend it, or start a new session.",
  SHARE_UNSUPPORTED: "Sharing files isn't available in this browser — download the strip instead.",
  EXPORT_FAILED: "The image couldn't be built. Retry at a lower resolution.",
  OUTPUT_UPLOAD_FAILED: "Couldn't send it back — your image is still saved on this device.",
  STRIP_LINK_BAD: "This strip link doesn't work. It may have been cut short by the chat app.",
  TAMPERED_CANVAS: "Images were blocked by the browser. Retry the load.",
  WEBVIEW: "Open this page in Chrome or Safari for the camera to work.",
};

function DoodleFor({ code }) {
  if (CAMERA_CODES.has(code)) return <CameraDoodle size={34} />;
  if (code === "STRIP_LINK_BAD" || code === "PHOTO_LOAD_FAILED") return <CityPin size={34} />;
  if (code === "SHARE_UNSUPPORTED" || code === "OUTPUT_UPLOAD_FAILED") return <SpeechBubble size={34} />;
  return <Sparkle size={34} />;
}

export default function ErrorCard({
  code = "GENERIC",
  message,
  hint,
  primary = "Retry",
  onPrimary,
  secondary,
  onSecondary,
  onClose,
  dismissLabel = "Close error",
}) {
  const primaryRef = useRef(null);
  const uid = useId().replace(/[:]/g, "");
  const titleId = `error-title-${uid}`;
  const detailId = `error-detail-${uid}`;

  useEffect(() => {
    primaryRef.current?.focus?.();
  }, [code]);

  const title = message || "Something went wrong";
  const detail = hint || FALLBACK_HINTS[code] || "Try again, or start a new session.";

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/40 p-3 sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && onClose) onClose();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-live="assertive"
        aria-labelledby={titleId}
        aria-describedby={detailId}
        className="anim-pop relative w-full max-w-[26rem] overflow-hidden rounded-[6px] border-2 border-ink bg-cream text-ink shadow-[6px_6px_0_#1E1E1E]"
      >
        {/* masthead: code + doodle on a red band, stamped, not centred */}
        <div className="relative flex items-start gap-3 border-b-[3px] border-ink bg-red/90 px-4 pb-3 pt-4">
          <span
            aria-hidden="true"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[8px] border-2 border-ink bg-cream text-ink"
          >
            <DoodleFor code={code} />
          </span>
          <div className="min-w-0 flex-1">
            <span className="inline-flex -rotate-[2deg] items-center rounded-[3px] border-[2px] border-dashed border-ink/70 px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase leading-none tracking-[0.11em] text-ink/85">
              {code}
            </span>
            <h2
              id={titleId}
              className="mt-1.5 font-display text-[22px] font-bold leading-[1.02] tracking-[-0.03em] text-ink"
            >
              {title}
            </h2>
          </div>
          {onClose ? (
            <IconButton
              label={dismissLabel}
              size="sm"
              variant="ghost"
              onClick={onClose}
              className="-mr-1 -mt-1 shrink-0"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </IconButton>
          ) : null}
        </div>

        <div className="flex">
          {/* punched margin — the docket spine: a row of ink punch holes */}
          <span
            aria-hidden="true"
            className="punch-edge w-3 shrink-0 border-r-[2px] border-dashed border-ink/25 text-ink/60"
          />
          <div className="min-w-0 flex-1 px-4 py-4">
            <MonoLabel>what happened</MonoLabel>
            <p id={detailId} className="mt-1.5 font-body text-sm leading-relaxed text-ink/80">
              {detail}
            </p>

            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row">
              {secondary && onSecondary ? (
                <Btn variant="secondary" onClick={onSecondary} className="w-full sm:w-auto">
                  {secondary}
                </Btn>
              ) : null}
              <Btn
                ref={primaryRef}
                variant="primary"
                onClick={onPrimary}
                disabled={!onPrimary}
                className="w-full sm:ml-auto sm:w-auto"
              >
                {primary}
              </Btn>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
