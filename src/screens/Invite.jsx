/* Invite hand-off — TwoOfUs.
 *
 * The one screen Partner A must not get wrong: a huge selectable link, Copy and
 * Share, the "send it to {b}" instruction, and the §12 privacy notice verbatim.
 * Copy is reported by the parent when it passes `copied`; otherwise this screen
 * tracks its own short-lived confirmation so it is also usable standalone.
 *
 * Treatment: an addressed envelope. The poster is the address block — big name,
 * a postmark stamped over the corner (the screen's one authored motion), and the
 * link on a ruled line below it. Everything after that is a `PaperPanel` or bare
 * type, so there is exactly one lifted object on the page.
 *
 * `names` accepts either the App form shape ({ a: {n,c}, b: {n,c} }) or plain
 * strings, because both are easy to hand in by accident.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Btn, IconButton, MonoLabel, PaperPanel, Poster, Stamp, cx } from "../components/ui.jsx";
import { PaperPlane, Plane, PixelHeart, Sparkle, CityPin, Postmark } from "../components/Doodles.jsx";

function nameOf(value, fallback) {
  if (!value) return fallback;
  if (typeof value === "string") return value.trim() || fallback;
  return (value.n || "").trim() || fallback;
}

function cityOf(value) {
  if (!value || typeof value === "string") return "";
  return (value.c || "").trim();
}

export default function Invite({ url = "", names, onCopy, onShare, onStartOver, copied }) {
  const inputRef = useRef(null);
  const [localCopied, setLocalCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const timer = useRef(0);
  const controlled = typeof copied === "boolean";

  const a = useMemo(() => nameOf(names?.a, "You"), [names]);
  const b = useMemo(() => nameOf(names?.b, "your person"), [names]);
  const cityA = useMemo(() => cityOf(names?.a), [names]);
  const cityB = useMemo(() => cityOf(names?.b), [names]);
  const isCopied = controlled ? copied : localCopied;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const handleCopy = async () => {
    try {
      await onCopy?.();
    } catch {
      /* parent surfaces its own error card */
    }
    if (!controlled) {
      setLocalCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setLocalCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    if (!canShare) {
      await handleCopy();
      setManual(true);
      return;
    }
    try {
      await onShare?.();
    } catch {
      /* user cancelled */
    }
  };

  const selectAll = () => {
    const node = inputRef.current;
    if (!node) return;
    node.focus();
    node.select();
    node.setSelectionRange?.(0, url.length);
    setManual(true);
  };

  return (
    <div className="mx-auto w-full max-w-lg px-4 pb-16 pt-8 sm:px-6 lg:pb-20 lg:pt-12">
      {/* ================================================== the addressed poster */}
      <Poster tone="cream" className="anim-pop px-4 pb-4 pt-3.5 sm:px-6 sm:pb-5 sm:pt-4">
        <div className="flex items-start justify-between gap-3">
          <MonoLabel className="text-ink/60">step 4 of 4 · hand-off</MonoLabel>
          <MonoLabel className="text-ink/55">{url.length} char link</MonoLabel>
        </div>

        <div className="relative mt-1 flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-body text-[13px] font-medium leading-none text-ink/55">Send it to</p>
            <h1 className="mt-1.5 font-display text-[clamp(2.1rem,8.5vw,3.4rem)] font-bold leading-[0.92] tracking-[-0.05em] text-ink">
              <span className="relative inline-block max-w-full break-words">
                <span className="relative z-10">{b}</span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-[0.06em] z-0 h-[0.26em] -rotate-[0.6deg] bg-pink"
                />
              </span>
            </h1>
          </div>

          {/* One big postmark, stamped over the corner of the envelope. */}
          <span aria-hidden="true" className="relative -mr-1 mt-1 hidden shrink-0 sm:block">
            <span className="anim-press inline-block text-ink/55">
              <Postmark cityA={cityA || a} cityB={cityB || b} date="two of us" size={86} />
            </span>
          </span>
        </div>

        <p className="mt-2.5 max-w-[38ch] font-body text-sm leading-[1.45] text-ink/70">
          They open the link, take their four shots on top of your ghost, and the strip gets built on
          their device.
        </p>

        {/* the address line: the link itself, ruled, not boxed */}
        <div className="mt-4 border-t-[2px] border-dashed border-ink/30 pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="invite-url" className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink/50">
              your invite link
            </label>
            <IconButton
              label="Select the whole link"
              onClick={selectAll}
              variant="ghost"
              size="sm"
              className="h-8 min-h-0 w-8 shrink-0"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M8 4H4v4M16 20h4v-4M20 8V4h-4M4 16v4h4" stroke="currentColor" strokeWidth="2.8" strokeLinecap="square" />
              </svg>
            </IconButton>
          </div>

          <input
            ref={inputRef}
            id="invite-url"
            type="text"
            readOnly
            value={url}
            aria-describedby="invite-url-note"
            onFocus={(e) => e.currentTarget.select()}
            onClick={selectAll}
            className="min-h-11 w-full min-w-0 truncate rounded-[3px] border-b-[3px] border-dashed border-ink/45 bg-transparent px-0 py-1 font-mono text-[11px] leading-snug tracking-[0.01em] text-ink/80 transition-colors focus-visible:border-solid focus-visible:border-ink focus-visible:bg-butter/25"
          />

          <p id="invite-url-note" className="mt-1 font-mono text-[11px] leading-snug tracking-[0.04em] text-ink/55">
            paste it whole — chat apps love to wrap it
          </p>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Btn onClick={handleCopy} full icon={<Plane size={17} />} className="sm:flex-1">
            {isCopied ? "Copied" : "Copy link"}
          </Btn>
          <Btn
            variant="secondary"
            onClick={handleShare}
            full
            className="sm:flex-1"
            icon={
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 3v12M12 3L8 7M12 3l4 4" stroke="currentColor" strokeWidth="2.8" strokeLinecap="square" />
                <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" stroke="currentColor" strokeWidth="2.8" strokeLinecap="square" />
              </svg>
            }
          >
            Share
          </Btn>
        </div>

        <p className="mt-2 min-h-[1rem] font-mono text-[11px] leading-snug tracking-[0.03em] text-ink/60" aria-live="polite">
          {isCopied ? `copied — now paste it to ${b}.` : null}
          {!isCopied && manual ? "long-press the field to copy it by hand." : null}
        </p>
      </Poster>

      {/* ================================================== what happens next */}
      <section aria-labelledby="next-heading" className="mt-7">
        <div className="mb-2 flex items-baseline justify-between gap-2 border-b-2 border-ink/15 pb-1.5">
          <h2 id="next-heading" className="font-display text-lg font-bold leading-none tracking-[-0.025em]">
            What happens next
          </h2>
          <MonoLabel className="text-ink/55">3 steps</MonoLabel>
        </div>

        <ol className="flex flex-col">
          {[
            { icon: <CityPin size={14} />, text: `${b} opens the link and sees your four shots as a ghost.` },
            { icon: <Sparkle size={14} />, text: "They take their four, the board builds itself, they keep the strip." },
            { icon: <PaperPlane size={14} />, text: "You only see the finished strip if they send it back." },
          ].map((step, i) => (
            <li
              key={i}
              className={cx(
                "flex items-start gap-3 py-2",
                i > 0 && "border-t border-dashed border-ink/20",
              )}
            >
              <span aria-hidden="true" className="mt-px w-4 shrink-0 font-mono text-[11px] font-bold text-ink/55">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span aria-hidden="true" className="mt-0.5 shrink-0 text-ink/70">
                {step.icon}
              </span>
              <p className="min-w-0 font-body text-[13px] leading-[1.4] text-ink/75">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ======================================================= privacy notice */}
      <PaperPanel tone="cream" ruled className="mt-5 py-3 pl-[18px] pr-3.5">
        <div className="flex items-start gap-2.5">
          <span aria-hidden="true" className="mt-0.5 shrink-0 text-ink">
            <PixelHeart size={16} />
          </span>
          <p className="font-body text-[12px] leading-[1.5] text-ink/70">
            <span className="font-bold text-ink">Anyone with this link can view the photos.</span> The
            link contains your names and cities. No account needed — your photos live at unguessable
            links.
          </p>
        </div>
      </PaperPanel>

      {/* ============================================================ actions */}
      <div className="mt-6 flex flex-col items-center gap-2">
        <Btn variant="secondary" full onClick={onCopy} disabled={!url}>
          Copy again
        </Btn>
        <button
          type="button"
          onClick={onStartOver}
          className="min-h-11 px-3 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-ink/50 underline decoration-[1.5px] underline-offset-4 [@media(hover:hover)]:hover:text-ink"
        >
          Start over
        </button>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2">
        <Stamp rotate={1.5} className="text-ink/55">
          {a} ✈ {b}
        </Stamp>
        <span aria-hidden="true" className="hatch h-[3px] flex-1 text-ink/15" />
      </div>
    </div>
  );
}
