/* Uploading screen — TwoOfUs.
 *
 * Four photo tiles fill in as each frame lands. On a failure the parent hands
 * down `error` ({code,message,hint}); this screen surfaces it inline with a
 * Retry, and keeps Cancel available so a stuck upload is never a dead end.
 *
 * Treatment: a developing tray. The headline is left-aligned at poster scale,
 * the four frames are a horizontal strip of prints (not a centred card), and the
 * progress is a printed gauge with quarter ticks. Failure changes the ink of the
 * gauge and the strip margin to red — the layout does not jump.
 *
 * Progress is aria-live so screen readers hear "2 of 4 uploaded".
 */
import { useMemo } from "react";
import { Btn, MonoLabel, Progress, Spinner } from "../components/ui.jsx";
import { CameraDoodle, Plane, Sparkle, PerforationRule } from "../components/Doodles.jsx";

const PENDING_HINTS = ["shutter click", "mid-flight", "crossing a time zone", "almost there"];

function partnerLabel(role, other) {
  if (role === "b") return other || "your partner";
  return other || "your partner";
}

export default function Uploading({ role = "a", progress = { done: 0, total: 4 }, error, onRetry, onCancel }) {
  const total = Math.max(1, Number(progress?.total) || 4);
  const done = Math.max(0, Math.min(Number(progress?.done) || 0, total));
  const failed = Boolean(error);
  const complete = done >= total && !failed;
  const who = partnerLabel(role);
  const pct = Math.round((done / total) * 100);

  const tiles = useMemo(() => Array.from({ length: total }, (_, i) => i), [total]);
  const stateWord = failed ? "interrupted" : complete ? "complete" : "sending";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col justify-center px-4 py-10 sm:px-6">
      {/* ---------------------------------------------------------- masthead */}
      <div className="flex items-start justify-between gap-4 border-b-[3px] border-ink pb-2">
        <MonoLabel className="text-ink/60">upload · {who}</MonoLabel>
        <MonoLabel className={failed ? "text-red" : "text-ink/60"}>{stateWord}</MonoLabel>
      </div>

      <div className="mt-5 flex items-start gap-4">
        <span
          aria-hidden="true"
          className={`relative mt-1 grid h-14 w-14 shrink-0 place-items-center rounded-[6px] border-2 border-ink ${
            failed ? "bg-red text-cream" : "bg-sky text-ink"
          }`}
        >
          {failed ? <Sparkle size={26} /> : <CameraDoodle size={30} />}
          {!failed && !complete ? (
            <span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-[3px] border-2 border-ink bg-butter text-ink motion-safe:animate-pulse">
              <Plane size={12} />
            </span>
          ) : null}
        </span>

        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[clamp(1.75rem,6vw,2.6rem)] font-bold leading-[0.95] tracking-[-0.045em] text-ink">
            {failed ? "Upload interrupted" : complete ? "All four are up" : "Sending your four shots"}
          </h1>
          <p className="mt-2 max-w-[42ch] font-body text-sm leading-[1.45] text-ink/70" aria-live="polite">
            {failed
              ? error?.message || "One of the four photos didn't make it."
              : complete
                ? "Hang on — building the hand-off."
                : `Uploading straight to Cloudinary. Only ${who} can open these.`}
          </p>
        </div>
      </div>

      <PerforationRule gap={12} height={9} className="mt-5 text-ink/20" />

      {/* ------------------------------------------------------------- gauge */}
      <div className="mt-4">
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-ink/50">frames</span>
          <span className="font-mono text-[11px] font-bold tabular-nums tracking-[0.06em] text-ink/70">
            {String(done).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
        </div>

        <Progress value={done} max={total} label="Photos uploaded" tone={failed ? "navy" : "pink"} />

        <div className="mt-1 flex justify-between font-mono text-[11px] uppercase tracking-[0.1em] text-ink/60">
          <span>0</span>
          <span>50</span>
          <span>100%</span>
        </div>
      </div>

      {/* ------------------------------------------------------- the strip */}
      <ul className="mt-3 grid grid-cols-4 gap-1.5">
        {tiles.map((i) => {
          const filled = i < done;
          const current = i === done && !failed && !complete;
          const isFailed = failed && i >= done;
          return (
            <li key={i} className="flex min-w-0 flex-col">
              <div className="mb-1 flex items-center justify-between border-b-2 border-ink/30 pb-[3px]">
                <span className="font-mono text-[11px] font-bold leading-none tracking-[0.1em] text-ink">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={`font-mono text-[11px] uppercase leading-none tracking-[0.12em] ${
                    isFailed ? "text-red" : "text-ink/55"
                  }`}
                >
                  {filled ? "done" : isFailed ? "fail" : current ? "sending" : "queued"}
                </span>
              </div>

              <div
                className={`relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-[2px] border-2 border-ink ${
                  filled ? "bg-mint" : isFailed ? "bg-red/15" : "bg-cream"
                }`}
              >
                {filled ? (
                  <span className="text-ink">
                    <CameraDoodle size={20} />
                  </span>
                ) : current ? (
                  <Spinner size={16} label={`Uploading photo ${i + 1}`} />
                ) : (
                  <span aria-hidden="true" className="h-px w-5 bg-ink/20" />
                )}
              </div>

              <span className="mt-1 truncate text-center font-mono text-[11px] uppercase leading-tight tracking-[0.08em] text-ink/55">
                {filled ? "landed" : isFailed ? "failed" : current ? "sending" : PENDING_HINTS[i] || "queued"}
              </span>
            </li>
          );
        })}
      </ul>

      <p
        className={`mt-3 min-h-[1rem] font-mono text-[11px] leading-relaxed tracking-[0.03em] ${
          failed ? "text-red" : "text-ink/55"
        }`}
        role="status"
        aria-live="polite"
      >
        {failed
          ? error?.hint || "Check your connection and retry — nothing has been lost."
          : complete
            ? "next up: your invite link."
            : `${pct}% — keep this tab open until all four land.`}
      </p>

      {/* ----------------------------------------------------------- actions */}
      <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse sm:items-center">
        {failed ? (
          <Btn size="lg" onClick={onRetry} icon={<Plane size={18} />} className="sm:flex-1">
            Retry upload
          </Btn>
        ) : null}
        {onCancel ? (
          <Btn
            variant="secondary"
            onClick={onCancel}
            className={failed ? "sm:w-auto" : "w-full sm:ml-auto sm:w-auto"}
          >
            Cancel and start over
          </Btn>
        ) : null}
      </div>

      <div className="mt-8 flex items-end justify-between gap-3 border-t-2 border-dashed border-ink/20 pt-2">
        <p className="font-body text-[11px] leading-snug text-ink/60">
          No account needed — your photos live at unguessable links.
        </p>
        <MonoLabel className="shrink-0 text-ink/55">cloudinary ↗</MonoLabel>
      </div>
    </div>
  );
}
