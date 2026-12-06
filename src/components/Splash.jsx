/* Full-screen boot splash — TwoOfUs.
 *
 * Driven entirely by `{ hidden, captionIndex }`: App.jsx owns the timing
 * (fonts.ready + min 1200ms) and the caption rotation, so this file keeps no
 * timers except a cosmetic progress creep.
 *
 * Composition, top to bottom: registration ticks on the page corners, the
 * wordmark printed BIG, one mono status line, and a thin printed gauge. The
 * photo strip on the right is the only illustration — a single object on the
 * page rather than a ring of floating decorations.
 *
 * One authored moment: the last frame of the strip *develops* (a butter blade
 * sweeps down) as the boot work finishes. Everything else is a typed line.
 *
 * Motion uses Tailwind's built-in keyframes plus the app's `tof-*` utilities;
 * `motion-reduce:animate-none` is on every animated element and the global
 * reduced-motion rule collapses the rest.
 */
import { useEffect, useRef, useState } from "react";
import { PaperPlane, PerforationRule } from "./Doodles.jsx";

export const SPLASH_CAPTIONS = [
  "Warming up the flash...",
  "Folding paper airplanes...",
  "Developing film across miles...",
  "Syncing heartbeats...",
];

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(Boolean(mq.matches));
    update();
    if (mq.addEventListener) mq.addEventListener("change", update);
    else if (mq.addListener) mq.addListener(update);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", update);
      else if (mq.removeListener) mq.removeListener(update);
    };
  }, []);
  return reduced;
}

/** The strip is one object; its frames fill in as the boot progresses. */
function PhotoStrip({ filled, reduced }) {
  return (
    <div
      aria-hidden="true"
      className="relative w-[104px] shrink-0 -rotate-[3deg] rounded-[3px] border-2 border-ink bg-cream p-1.5 shadow-[3px_3px_0_#1E1E1E]"
    >
      <div className="flex flex-col gap-1.5">
        {[0, 1, 2, 3].map((i) => {
          const on = i < filled;
          const isNewest = on && i === filled - 1;
          return (
            <div
              key={i}
              className={`relative h-[26px] w-full overflow-hidden rounded-[1px] border-2 border-ink ${
                i % 2 === 0 ? "bg-pink" : "bg-sky"
              } ${isNewest && !reduced ? "anim-pop" : ""}`}
              style={{ opacity: on ? 1 : 0.22 }}
            />
          );
        })}
      </div>
      <div className="mt-1.5 flex items-center justify-between px-0.5">
        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink/60">twoofus</span>
        <span className="font-mono text-[11px] font-bold tracking-[0.14em] text-ink/55">04/04</span>
      </div>
    </div>
  );
}

function Corners() {
  const arm = "absolute h-3 w-3 border-ink/30";
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-4 sm:inset-6">
      <span className={`${arm} left-0 top-0 border-l-2 border-t-2`} />
      <span className={`${arm} right-0 top-0 border-r-2 border-t-2`} />
      <span className={`${arm} bottom-0 left-0 border-b-2 border-l-2`} />
      <span className={`${arm} bottom-0 right-0 border-b-2 border-r-2`} />
    </span>
  );
}

export default function Splash({ hidden = false, captionIndex }) {
  const reduced = useReducedMotion();
  const [creep, setCreep] = useState(6);
  const [ownIndex, setOwnIndex] = useState(0);
  const started = useRef(Date.now());

  const total = SPLASH_CAPTIONS.length;
  const driven = typeof captionIndex === "number" && Number.isFinite(captionIndex);
  const raw = driven ? captionIndex : ownIndex;
  const idx = ((Number(raw) || 0) % total + total) % total;
  const caption = SPLASH_CAPTIONS[idx];

  /* `captionIndex` is the contract; when the parent doesn't drive it (App passes
   * only `hidden`), rotate locally so the screen never freezes on one line. */
  useEffect(() => {
    if (driven || hidden) return undefined;
    const id = window.setInterval(() => setOwnIndex((i) => (i + 1) % total), 900);
    return () => window.clearInterval(id);
  }, [driven, hidden, total]);

  /* Cosmetic creep toward 92% so the bar never looks dead while boot work runs.
   * Purely visual — the real gate is `hidden`. */
  useEffect(() => {
    if (hidden) return undefined;
    started.current = Date.now();
    const id = window.setInterval(() => {
      const elapsed = Date.now() - started.current;
      const target = Math.min(92, 14 + elapsed / 22);
      setCreep((v) => (v < target ? Math.min(target, v + 2.5) : v));
    }, 180);
    return () => window.clearInterval(id);
  }, [hidden]);

  const progress = hidden ? 100 : Math.max(creep, ((idx + 1) / total) * 45);
  const filled = hidden ? 4 : Math.min(4, 1 + Math.floor(progress / 30));

  return (
    <div
      aria-hidden={hidden ? "true" : undefined}
      className={`fixed inset-0 z-[60] flex flex-col justify-between overflow-hidden bg-cream px-6 py-10 transition-[opacity,transform] duration-500 ease-out sm:px-10 ${
        hidden ? "pointer-events-none scale-[1.03] opacity-0" : "scale-100 opacity-100"
      } motion-reduce:duration-100`}
    >
      {/* paper speckle */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "radial-gradient(#1E1E1E 1px, transparent 1px), radial-gradient(#1E1E1E 1px, transparent 1px)",
          backgroundSize: "22px 22px, 22px 22px",
          backgroundPosition: "0 0, 11px 11px",
        }}
      />
      <Corners />

      {/* masthead ------------------------------------------------------- */}
      <div className="relative flex items-start justify-between gap-4">
        <p className="font-mono text-[11px] font-bold uppercase leading-none tracking-[0.3em] text-ink/60">
          long-distance
          <br />
          photobooth
        </p>
        <p className="hidden font-mono text-[11px] font-bold uppercase leading-none tracking-[0.14em] text-ink/55 sm:block">
          est. anywhere
        </p>
      </div>

      {/* wordmark ------------------------------------------------------- */}
      <div className="relative">
        <div className="flex items-end gap-5 sm:gap-8">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[clamp(2.75rem,13vw,6.5rem)] font-bold leading-[0.86] tracking-[-0.055em] text-ink">
              Two
              <span className="relative inline-block">
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-[0.1em] h-[0.3em] -rotate-1 bg-pink"
                />
                <span className="relative">Of</span>
              </span>
              Us
            </h1>
            <PerforationRule
              gap={12}
              height={9}
              className="mt-4 max-w-[280px] text-ink/55 anim-rule motion-reduce:animate-none"
            />
          </div>
          <div className="hidden shrink-0 pb-2 sm:block">
            <PhotoStrip filled={filled} reduced={reduced} />
          </div>
        </div>
      </div>

      {/* footer: gauge + status ----------------------------------------- */}
      <div className="relative w-full max-w-xl">
        <div className="flex items-baseline justify-between gap-3 pb-1.5">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-ink/50">
            loading
          </span>
          <span className="font-mono text-[11px] font-bold tabular-nums tracking-[0.1em] text-ink/50">
            {String(Math.round(progress)).padStart(2, "0")}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Loading TwoOfUs"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          className="relative h-[14px] w-full overflow-hidden rounded-[3px] border-2 border-ink bg-cream"
        >
          <div
            className="h-full bg-pink transition-[width] duration-300 ease-out motion-reduce:transition-none"
            style={{ width: `${Math.min(100, progress)}%` }}
          />
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex justify-evenly">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="h-full w-px bg-ink/20" />
            ))}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <span className="text-ink motion-safe:animate-pulse" aria-hidden="true">
            <PaperPlane size={16} />
          </span>
          <p
            className="min-h-[1.1rem] font-mono text-[11px] leading-tight tracking-[0.02em] text-ink/75"
            aria-live="polite"
            aria-atomic="true"
          >
            {caption}
          </p>
        </div>

        <p className="mt-6 font-body text-[11px] leading-snug text-ink/60">
          no account needed — your photos live at unguessable links
        </p>
      </div>
    </div>
  );
}
