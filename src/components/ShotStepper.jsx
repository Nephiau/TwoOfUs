/**
 * TwoOfUs — 4-shot progress badge (WS3 capture).
 *
 * Controlled and dumb: the screen owns shot state, this component only renders
 * it. `current` is the 1-based slot being captured *now* (a retake points back
 * at the slot being refilled), `count` is how many shots are accepted.
 *
 * Treatment: a contact sheet, not a row of badges. The counter is a stamped mono
 * fraction with a hairline rule under it; the slots are square sprocket holes
 * that fill solid as they are exposed, and the live one carries an ink corner
 * bracket — the same "next frame" mark a contact sheet uses. Square corners and
 * mono digits keep it mechanical next to the round countdown button.
 *
 * Accessibility (v3 §11): progress is announced through a polite live region so
 * a screen reader hears "Shot 2 of 4. 1 captured." when the step changes; the
 * numbered slots themselves are decorative (aria-hidden), because colour alone
 * must never be the only signal — the mono "2 / 4" badge carries the same fact
 * as text.
 *
 * Reduced motion: every state change is colour/shadow only, with the pulse and
 * the transition suppressed under `prefers-reduced-motion`.
 */

const MAX_TOTAL = 12;

function clampInt(value, min, max, fallback) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function CheckIcon() {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <path
        d="M4 12.5l5 5L20 6.5"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

/**
 * @param {{count?: number, total?: number, current?: number}} props
 *   count   number of accepted shots (0..total)
 *   total   slots per partner (4)
 *   current 1-based slot in focus; defaults to the next empty slot
 */
export default function ShotStepper({ count = 0, total = 4, current } = {}) {
  const safeTotal = clampInt(total, 1, MAX_TOTAL, 4);
  const done = clampInt(count, 0, safeTotal, 0);
  const complete = done >= safeTotal;
  // A full set has no "current" slot; a retake still passes the slot it is
  // refilling, so `current` wins when it is supplied.
  const fallbackCurrent = Math.min(done + 1, safeTotal);
  const active = clampInt(current, 1, safeTotal, fallbackCurrent);

  return (
    <div className="flex min-w-0 items-center gap-3" role="group" aria-label="Shot progress">
      <ol className="flex min-w-0 items-center gap-1.5" aria-hidden="true">
        {Array.from({ length: safeTotal }, (_, i) => {
          const step = i + 1;
          const filled = step <= done;
          const isActive = step === active && done < safeTotal;
          return (
            <li key={step} className="shrink-0">
              <span
                className={[
                  "grid h-[30px] w-[34px] place-items-center rounded-lg border-2 border-ink",
                  "font-mono text-[11px] font-bold leading-none",
                  "transition-[background-color] duration-150 motion-reduce:transition-none",
                  filled
                    ? "bg-ink text-cream"
                    : isActive
                      ? "bg-butter text-ink shadow-[2px_2px_0_#1E1E1E]"
                      : "bg-cream text-ink/35",
                ].join(" ")}
              >
                {filled ? <CheckIcon /> : String(step).padStart(2, "0")}
              </span>
            </li>
          );
        })}
      </ol>

      <span
        aria-hidden="true"
        className="font-mono text-[13px] font-bold tabular-nums tracking-[-0.02em] text-ink"
      >
        {String(done).padStart(2, "0")}
        <span className="text-ink/35">/{String(safeTotal).padStart(2, "0")}</span>
      </span>

      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {complete ? `All ${safeTotal} shots captured.` : `Shot ${active} of ${safeTotal}. ${done} captured.`}
      </span>
    </div>
  );
}
