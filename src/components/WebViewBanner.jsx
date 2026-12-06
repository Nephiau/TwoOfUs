/* In-app browser (WebView) banner — TwoOfUs.
 *
 * WhatsApp / Instagram / Facebook / LINE / TikTok in-app browsers often block
 * the camera, the clipboard, or the share sheet, so the app asks the user to
 * reopen it in Chrome or Safari. The banner renders `null` outside an embedded
 * browser.
 *
 * Treatment: a butter notice taped to the top of the page — a strip of tape over
 * the top edge, a punched left margin and one mono eyebrow, rather than another
 * rounded card floating on the content. It drops in once (`anim-drop`), which is
 * the single authored moment on any screen that shows it.
 *
 * Dismissal is per-mount only (a module-level memo, never localStorage) so the
 * screen does not steal focus or space again during the same session.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { SpeechBubble } from "./Doodles.jsx";
import { MonoLabel } from "./ui.jsx";

export const EMBEDDED_UA_RE = /WhatsApp|Instagram|FBAN|FBAV|Line|TikTok/i;

/** Pure UA check — exported so the banner and its tests share one rule. */
export function isEmbeddedBrowser(userAgent) {
  const ua = typeof userAgent === "string" ? userAgent : "";
  return EMBEDDED_UA_RE.test(ua);
}

/** The friendly name of the app that is holding the page. */
export function embeddedAppName(userAgent) {
  const ua = typeof userAgent === "string" ? userAgent : "";
  if (/WhatsApp/i.test(ua)) return "WhatsApp";
  if (/Instagram/i.test(ua)) return "Instagram";
  if (/FBAN|FBAV/i.test(ua)) return "Facebook";
  if (/TikTok/i.test(ua)) return "TikTok";
  if (/Line/i.test(ua)) return "LINE";
  return "this app";
}

let dismissedThisSession = false;

export default function WebViewBanner({ onCopy }) {
  const [embedded, setEmbedded] = useState(false);
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const cardRef = useRef(null);
  const copyTimer = useRef(0);

  useEffect(() => {
    if (typeof navigator === "undefined") return;
    const ua = navigator.userAgent || "";
    if (isEmbeddedBrowser(ua) && !dismissedThisSession) {
      setEmbedded(true);
      setVisible(true);
    }
  }, []);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const dismiss = useCallback(() => {
    dismissedThisSession = true;
    setVisible(false);
  }, []);

  const handleCopy = useCallback(async () => {
    setCopyFailed(false);
    try {
      if (onCopy) {
        await onCopy();
      } else if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(
          typeof window !== "undefined" ? window.location.href : "",
        );
      } else {
        throw new Error("clipboard-unavailable");
      }
      setCopied(true);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopyFailed(true);
    }
  }, [onCopy]);

  /* Esc dismisses, and focus is kept inside the card while it is open. */
  const onKeyDown = useCallback(
    (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        dismiss();
        return;
      }
      if (event.key !== "Tab" || !cardRef.current) return;
      const nodes = Array.from(
        cardRef.current.querySelectorAll('button:not([disabled]), a[href]'),
      );
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    },
    [dismiss],
  );

  if (!embedded || !visible) return null;

  const app = embeddedAppName(navigator.userAgent || "");

  return (
    <div className="fixed inset-x-0 top-0 z-40 flex justify-center px-2 pt-3 sm:px-4 sm:pt-5">
      <div
        ref={cardRef}
        role="region"
        aria-label="Open in a full browser"
        onKeyDown={onKeyDown}
        className="anim-drop relative w-full max-w-md rounded-[6px] border-2 border-ink bg-butter text-ink shadow-[3px_3px_0_#1E1E1E]"
      >
        {/* tape over the top edge — the thing that makes it a notice, not a card */}
        <span
          aria-hidden="true"
          className="tape absolute -top-2.5 left-1/2 h-5 w-24 -translate-x-1/2 -rotate-2 bg-cream/85"
        />

        <div className="flex items-start gap-3 px-3 pb-3 pt-4">
          <span
            aria-hidden="true"
            className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-[8px] border-2 border-ink bg-cream"
          >
            <SpeechBubble size={20} />
          </span>

          <div className="min-w-0 flex-1">
            <MonoLabel className="text-ink/60">notice · {app}</MonoLabel>
            <p className="mt-1 font-body text-[15px] font-bold leading-tight tracking-[-0.01em]">
              You&rsquo;re in {app}&rsquo;s built-in browser
            </p>
            <p className="mt-1 font-body text-xs leading-snug text-ink/75">
              Cameras and downloads often fail here. Tap <span className="font-semibold">•••</span> or{" "}
              <span className="font-semibold">Share</span>, then choose{" "}
              <span className="font-semibold">Open in Chrome</span> or{" "}
              <span className="font-semibold">Safari</span>.
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-11 items-center gap-2 rounded-[8px] border-2 border-ink bg-cream px-3 font-body text-sm font-semibold shadow-[3px_3px_0_#1E1E1E] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
              >
                {copied ? "Copied" : "Copy link"}
              </button>
              <button
                type="button"
                onClick={dismiss}
                className="inline-flex min-h-11 items-center px-1 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-ink/70 underline decoration-[2px] underline-offset-4 [@media(hover:hover)]:hover:text-ink"
              >
                Dismiss
              </button>
            </div>

            <p className="mt-1.5 min-h-[1rem] font-mono text-[11px] leading-snug" aria-live="polite">
              {copied ? "Link copied — paste it into Chrome or Safari." : null}
              {copyFailed ? "Copy didn't work. Long-press the address bar to copy the link." : null}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
