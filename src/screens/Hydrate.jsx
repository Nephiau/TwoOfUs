/* Hydrate screen — TwoOfUs.
 *
 * The splash-like gate shown while Partner B's device preloads Partner A's
 * four photos. Progress is a real count (`loaded` / `total`); on failure it
 * becomes an error card with a retry, never a blank slot (§10
 * PHOTO_LOAD_FAILED).
 *
 * Treatment: a loading docket laid on the page — no centred floating card. One
 * oversized doodle sits off the right edge as punctuation, the headline is left
 * aligned at display scale, and the four frames are printed as a perforated
 * strip that fills left to right. The screen's authored moment is the torn rule
 * drawing itself across the page (`anim-rule`).
 */
import { Btn, MonoLabel, Progress, Spinner } from "../components/ui.jsx";
import { PaperPlane, PixelHeart, Sparkle, Plane } from "../components/Doodles.jsx";

function nameOf(value, fallback) {
  if (!value) return fallback;
  if (typeof value === "string") return value.trim() || fallback;
  return (value.n || "").trim() || fallback;
}

function cityOf(value) {
  if (!value || typeof value === "string") return "";
  return (value.c || "").trim();
}

export default function Hydrate({ names, loaded = 0, total = 4, error, onRetry }) {
  const a = nameOf(names?.a, "Your partner");
  const b = nameOf(names?.b, "you");
  const cityA = cityOf(names?.a);
  const max = Math.max(1, Number(total) || 4);
  const done = Math.max(0, Math.min(Number(loaded) || 0, max));
  const failed = Boolean(error);
  const pct = Math.round((done / max) * 100);

  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-2xl flex-col justify-center px-4 py-10 sm:px-6">
      {/* punctuation, off the right edge — never centred behind a heading */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-6 top-16 hidden rotate-12 text-pink/35 sm:block"
      >
        <PixelHeart size={96} />
      </span>

      <div className="flex items-start justify-between gap-4 border-b-[3px] border-ink pb-2">
        <MonoLabel className="text-ink/60">loading · from {a}</MonoLabel>
        <MonoLabel className={failed ? "text-red" : "text-ink/60"}>{failed ? "stalled" : "preflight"}</MonoLabel>
      </div>

      <div className="relative mt-5 flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[clamp(1.75rem,6vw,2.6rem)] font-bold leading-[0.95] tracking-[-0.045em] text-ink">
            {failed ? (
              "Your partner's photos stalled"
            ) : (
              <>
                Loading
                <br />
                <span className="break-words">{a}&rsquo;s four shots</span>
              </>
            )}
          </h1>
          <p className="mt-2 max-w-[44ch] font-body text-sm leading-[1.45] text-ink/70" aria-live="polite">
            {failed
              ? error?.message || "A photo from your partner couldn't load."
              : `${a}${cityA ? ` is in ${cityA}` : ""} — getting everything ready for your ghost.`}
          </p>
        </div>

        <span
          aria-hidden="true"
          className={`mt-1 hidden shrink-0 text-ink/70 sm:block ${failed ? "" : "motion-safe:animate-pulse"}`}
        >
          {failed ? <Sparkle size={34} /> : <PaperPlane size={34} />}
        </span>
      </div>

      <span
        aria-hidden="true"
        className="anim-rule mt-5 block h-[3px] w-full bg-ink/15 motion-reduce:animate-none"
        style={{
          backgroundImage: "repeating-linear-gradient(90deg, currentColor 0 8px, transparent 8px 14px)",
          color: "#1E1E1E33",
        }}
      />

      {/* ------------------------------------------------------------- gauge */}
      <div className="mt-4">
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-ink/50">
            {failed ? "stopped" : "downloading"}
          </span>
          <span className="font-mono text-[11px] font-bold tabular-nums tracking-[0.06em] text-ink/70">
            {String(done).padStart(2, "0")} / {String(max).padStart(2, "0")}
          </span>
        </div>
        <Progress value={done} max={max} label="Partner photos loaded" tone={failed ? "navy" : "sky"} />
      </div>

      {/* --------------------------------------------------- perforated strip */}
      <div className="mt-3 flex items-stretch gap-1.5" aria-hidden="true">
        {Array.from({ length: max }).map((_, i) => {
          const filled = i < done;
          return (
            <span
              key={i}
              className={`flex h-9 flex-1 items-center justify-center rounded-[2px] border-2 border-ink font-mono text-[11px] font-bold leading-none ${
                filled ? "bg-mint text-ink" : "bg-cream text-ink/55"
              }`}
            >
              {String(i + 1).padStart(2, "0")}
            </span>
          );
        })}
      </div>

      <p
        className={`mt-3 min-h-[1.1rem] font-mono text-[11px] leading-relaxed tracking-[0.03em] ${
          failed ? "text-red" : "text-ink/55"
        }`}
        role="status"
        aria-live="polite"
      >
        {failed
          ? error?.hint || "Retry — a flaky connection is usually all it is."
          : done >= max
            ? "got them all. opening the camera…"
            : `${pct}% — this takes a few seconds on mobile data.`}
      </p>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        {failed ? (
          <Btn size="lg" onClick={onRetry} icon={<Plane size={18} />} className="sm:w-auto">
            Retry
          </Btn>
        ) : (
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink/60">
            <Spinner size={13} label={null} />
            keeping the booth warm
          </div>
        )}
      </div>

      <div className="mt-8 flex items-end justify-between gap-3 border-t-2 border-dashed border-ink/20 pt-2">
        <p className="font-body text-[11px] leading-snug text-ink/60">
          No account needed — your photos live at unguessable links.
        </p>
        <MonoLabel className="shrink-0 text-ink/55">
          {b} &amp; {a}
        </MonoLabel>
      </div>
    </div>
  );
}
