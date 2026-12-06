/* Shared UI atoms — TwoOfUs.
 *
 * The world is a cartoon sticker book, but the page is a *printed object*: it is
 * laid out rather than poured. Three container treatments, used by role:
 *
 *  - `Poster`      the hero. Heavy ink frame, deep 8px lift, crop marks, tone
 *                  field, slight tilt on desktop. Once per screen at most.
 *  - `PaperPanel`  form groups and lists. Ink frame, NO shadow, a ruled edge or
 *                  a strip of tape. Sits *on* the cream, not above it.
 *  - `Stamp`       metadata. Rotated, dashed, mono, small. Never a container.
 *
 * `Card` / `cardClasses` remain the backwards-compatible paper-panel base for
 * screens this pass does not own (Studio, Modals).
 *
 * Hard rules baked in here:
 *  - Tailwind utilities only, over the @theme tokens (cream / ink / butter / …).
 *  - 3px ink borders; hard offset shadows only where something should lift.
 *  - Bright tokens are FILLS only; label text stays ink (or cream on navy).
 *  - Every icon-only control goes through `IconButton`, which always carries aria-label.
 *  - Tap targets are >= 44px everywhere.
 */
import { forwardRef, useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";

export function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

const BORDER = "border-2 border-ink";
const HARD_SHADOW = "shadow-[3px_3px_0_#1E1E1E]";
const DEEP_SHADOW = "shadow-[6px_6px_0_#1E1E1E]";
const PRESS = "active:translate-x-[2px] active:translate-y-[2px] active:shadow-none";
/** Hover lift for pointer devices only — touch never sticks in a hover state. */
const HOVER_LIFT = "[@media(hover:hover)]:hover:-translate-y-[1px]";

/** Paper-panel recipe, exported so peers can reuse the exact chrome.
 *  Kept byte-identical to the v1 recipe: `Card` and `Modal` are shared with
 *  screens this design pass does not own, so their chrome must not shift. */
export const cardClasses = cx(BORDER, HARD_SHADOW, "rounded-[18px] bg-cream text-ink");

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/* ------------------------------------------------------- printed objects */

/** Mechanical small caps. The third type level, smaller than a heading ever is. */
export function MonoLabel({ as: As = "p", children, className = "", ...rest }) {
  return (
    <As
      {...rest}
      className={cx(
        "font-mono text-[11px] font-bold uppercase leading-none tracking-[0.15em] text-ink/55",
        className,
      )}
    >
      {children}
    </As>
  );
}

/** Four corner registration ticks. Purely decorative, costs no paint. */
export function CropMarks({ className = "", inset = 5, tone = "text-ink/55" }) {
  const arm = "pointer-events-none absolute h-2.5 w-2.5 border-current";
  return (
    <span aria-hidden="true" className={cx("pointer-events-none absolute inset-0", tone, className)}>
      <span className={cx(arm, "border-l-[2px] border-t-[2px]")} style={{ left: inset, top: inset }} />
      <span className={cx(arm, "border-r-[2px] border-t-[2px]")} style={{ right: inset, top: inset }} />
      <span className={cx(arm, "border-b-[2px] border-l-[2px]")} style={{ left: inset, bottom: inset }} />
      <span className={cx(arm, "border-b-[2px] border-r-[2px]")} style={{ right: inset, bottom: inset }} />
    </span>
  );
}

const POSTER_TONES = {
  cream: "bg-cream text-ink",
  butter: "bg-butter text-ink",
  pink: "bg-pink text-ink",
  sky: "bg-sky text-ink",
  mint: "bg-mint text-ink",
  navy: "bg-navy text-cream",
};

/**
 * The one dominant block on a screen. Never stack two of these — the hero wins
 * and everything else is a `PaperPanel` or a `Stamp`.
 */
export const Poster = forwardRef(function Poster(
  { as: As = "div", tone = "butter", tilt = false, marks = true, className = "", children, ...rest },
  ref,
) {
  return (
    <As
      ref={ref}
      {...rest}
      className={cx(
        "relative rounded-[20px] border-2 border-ink text-ink",
        DEEP_SHADOW,
        POSTER_TONES[tone] || POSTER_TONES.butter,
        tilt && "lg:-rotate-[0.6deg]",
        className,
      )}
    >
      {marks ? <CropMarks tone="text-ink/55" inset={7} /> : null}
      {children}
    </As>
  );
});

const PANEL_TONES = {
  cream: "bg-cream text-ink",
  butter: "bg-butter text-ink",
  pink: "bg-pink text-ink",
  sky: "bg-sky text-ink",
  mint: "bg-mint text-ink",
  navy: "bg-navy text-cream",
};

/**
 * A sheet of paper laid on the cream page: ink frame, no drop shadow.
 * `ruled` draws a hatched edge strip (index-card), `taped` pins a strip of tape
 * to the top-left corner (note). Padding is deliberately NOT set here so the
 * caller owns the block rhythm.
 */
export const PaperPanel = forwardRef(function PaperPanel(
  { as: As = "div", tone = "cream", ruled = false, taped = false, className = "", children, ...rest },
  ref,
) {
  return (
    <As
      ref={ref}
      {...rest}
      className={cx("relative rounded-2xl border-2 border-ink", PANEL_TONES[tone] || PANEL_TONES.cream, className)}
    >
      {ruled ? (
        <span
          aria-hidden="true"
          className={cx(
            "hatch pointer-events-none absolute inset-y-[7px] left-[3px] w-[5px] rounded-full",
            tone === "navy" ? "text-cream/70" : "text-ink/55",
          )}
        />
      ) : null}
      {taped ? (
        <span
          aria-hidden="true"
          className="tape pointer-events-none absolute -left-2 -top-2.5 h-5 w-16 -rotate-[8deg] bg-butter"
        />
      ) : null}
      {children}
    </As>
  );
});

const STAMP_TONES = {
  ink: "text-ink border-ink/70",
  red: "text-red border-red/70",
  blue: "text-blue border-blue/70",
};

/**
 * Metadata as a rubber stamp: rotated, dashed frame, mono, uppercase.
 * `press` plays the single authored motion for a screen (a stamp landing).
 */
export function Stamp({ children, tone = "ink", rotate = -3, press = false, className = "" }) {
  return (
    <span
      className={cx(
        "inline-flex select-none items-center gap-1.5 rounded-[5px] border-[2px] border-dashed px-2 py-1",
        "font-mono text-[11px] font-bold uppercase leading-none tracking-[0.14em]",
        STAMP_TONES[tone] || STAMP_TONES.ink,
        press && "anim-press",
        className,
      )}
      style={{ "--stamp-rot": `${rotate}deg`, transform: press ? undefined : `rotate(${rotate}deg)` }}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ Spinner */

export function Spinner({ size = 18, className = "", label = "Loading", strokeWidth = 3 }) {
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
      className={cx("shrink-0 animate-spin motion-reduce:animate-none", className)}
    >
      {label ? <title>{label}</title> : null}
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeOpacity="0.22" strokeWidth={strokeWidth} />
      <path
        d="M20.5 12a8.5 8.5 0 0 0-8.5-8.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}

/* ----------------------------------------------------------------- Progress */

const PROGRESS_TONES = {
  pink: "bg-pink",
  butter: "bg-butter",
  mint: "bg-mint",
  sky: "bg-sky",
  navy: "bg-navy",
};

export function Progress({ value = 0, max = 4, label = "Progress", tone = "pink", className = "" }) {
  const safeMax = Number(max) > 0 ? Number(max) : 1;
  const safeValue = Math.max(0, Math.min(Number(value) || 0, safeMax));
  const pct = Math.round((safeValue / safeMax) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={safeValue}
      aria-valuetext={`${safeValue} of ${safeMax}`}
      className={cx(
        "relative h-[13px] w-full overflow-hidden rounded-[6px] border-2 border-ink bg-cream",
        className,
      )}
    >
      <div
        className={cx(
          "h-full rounded-[1px] transition-[width] duration-500 ease-out motion-reduce:transition-none",
          PROGRESS_TONES[tone] || PROGRESS_TONES.pink,
        )}
        style={{ width: `${pct}%` }}
      />
      {/* Registration ticks every quarter — reads as a printed gauge. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex justify-evenly"
      >
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="h-full w-px bg-ink/20" />
        ))}
      </span>
    </div>
  );
}

/* --------------------------------------------------------------------- Btn */

const BTN_TONES = {
  primary: "bg-butter text-ink",
  secondary: "bg-cream text-ink",
  pink: "bg-pink text-ink",
  sky: "bg-sky text-ink",
  mint: "bg-mint text-ink",
  navy: "bg-navy text-cream",
  danger: "bg-red text-cream",
  ghost: "border-transparent bg-transparent text-ink shadow-none",
};

const BTN_SIZES = {
  sm: "min-h-11 gap-1.5 px-3 text-sm",
  md: "min-h-11 gap-2 px-4 text-base",
  lg: "min-h-[52px] gap-2.5 px-5 text-lg",
};

export const Btn = forwardRef(function Btn(
  {
    as: As = "button",
    variant = "primary",
    size = "md",
    full = false,
    busy = false,
    disabled = false,
    icon = null,
    iconRight = null,
    label,
    type,
    className = "",
    children,
    ...rest
  },
  ref,
) {
  const native = As === "button";
  const isDisabled = Boolean(disabled || busy);
  return (
    <As
      ref={ref}
      {...(native ? { type: type || "button", disabled: isDisabled, "aria-busy": busy || undefined } : {})}
      {...(label ? { "aria-label": label, title: label } : {})}
      {...(native ? {} : { "aria-disabled": isDisabled || undefined })}
      {...rest}
      className={cx(
        "inline-flex select-none items-center justify-center rounded-[14px] font-body font-semibold leading-none tracking-[-0.01em]",
        BORDER,
        variant === "ghost" ? "shadow-none" : HARD_SHADOW,
        PRESS,
        HOVER_LIFT,
        BTN_SIZES[size] || BTN_SIZES.md,
        BTN_TONES[variant] || BTN_TONES.primary,
        "transition-[transform,box-shadow,background-color] duration-100 motion-reduce:transition-none",
        isDisabled && "pointer-events-none opacity-45 shadow-none",
        full && "w-full",
        className,
      )}
    >
      {busy ? <Spinner size={size === "sm" ? 14 : 18} label={null} /> : icon}
      {children !== undefined && children !== null && children !== false ? (
        <span className="truncate">{children}</span>
      ) : null}
      {iconRight}
    </As>
  );
});

/** Icon-only control. `label` is required and becomes the accessible name. */
export const IconButton = forwardRef(function IconButton(
  { label, variant = "secondary", size = "md", className = "", children, ...rest },
  ref,
) {
  return (
    <Btn
      ref={ref}
      label={label || "Action"}
      variant={variant}
      size={size}
      className={cx("w-11 shrink-0 px-0 sm:w-12", className)}
      {...rest}
    >
      {children}
    </Btn>
  );
});

/* -------------------------------------------------------------------- Card */

const CARD_TONES = {
  cream: "bg-cream text-ink",
  butter: "bg-butter text-ink",
  pink: "bg-pink text-ink",
  sky: "bg-sky text-ink",
  mint: "bg-mint text-ink",
  navy: "bg-navy text-cream",
};

/**
 * Backwards-compatible paper panel. `Card` is kept for screens outside this
 * design pass (Studio) and for modal shells, where a self-contained bordered
 * block is the right answer. New work should reach for `PaperPanel` or `Poster`.
 */
export const Card = forwardRef(function Card(
  { as: As = "div", tone = "cream", className = "", children, ...rest },
  ref,
) {
  return (
    <As ref={ref} {...rest} className={cx(cardClasses, CARD_TONES[tone] || CARD_TONES.cream, "p-4", className)}>
      {children}
    </As>
  );
});

/* -------------------------------------------------------------------- Chip */

export function Chip({ selected = false, as: As = "button", className = "", children, ...rest }) {
  const native = As === "button";
  return (
    <As
      {...(native ? { type: "button", "aria-pressed": Boolean(selected) } : {})}
      {...rest}
      className={cx(
        "inline-flex min-h-9 items-center gap-1.5 rounded-[8px] border-2 border-ink px-3 py-1 font-mono text-[11px] font-bold uppercase leading-tight tracking-[0.12em]",
        selected ? cx("bg-butter", "shadow-[2px_2px_0_#1E1E1E]") : "bg-cream",
        "[@media(hover:hover)]:hover:bg-butter/40",
        "transition-transform active:translate-y-[1px]",
        className,
      )}
    >
      {children}
    </As>
  );
}

/* ------------------------------------------------------------------- Field */

export const Field = forwardRef(function Field(
  {
    label,
    id,
    as: As = "input",
    rows = 3,
    hint,
    error,
    counter = false,
    maxLength,
    required = false,
    disabled = false,
    className = "",
    inputClassName = "",
    children,
    value,
    ...rest
  },
  ref,
) {
  const autoId = useId();
  const inputId = id || `field-${autoId.replace(/[:]/g, "")}`;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  const length = typeof value === "string" ? value.length : 0;

  return (
    <div className={cx("flex w-full min-w-0 flex-col gap-1", className)}>
      {label ? (
        <label
          htmlFor={inputId}
          className="flex items-baseline gap-1 font-body text-[13px] font-semibold leading-none tracking-[-0.01em] text-ink/75"
        >
          {label}
          {required ? (
            <span aria-hidden="true" className="text-red">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <As
        id={inputId}
        ref={ref}
        {...(As === "textarea" ? { rows } : {})}
        value={value}
        maxLength={maxLength}
        required={required}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...rest}
        className={cx(
          "min-h-11 w-full rounded-xl border-2 border-ink bg-cream px-3 py-2.5 font-body text-base font-medium text-ink",
          "shadow-[inset_0_-3px_0_rgba(30,30,30,0.08)] placeholder:font-normal placeholder:text-ink/60",
          "transition-[box-shadow,background-color] duration-100 motion-reduce:transition-none",
          "[@media(hover:hover)]:hover:bg-butter/20",
          "focus-visible:bg-cream focus-visible:shadow-[3px_3px_0_#1E1E1E]",
          error && "bg-pink/15",
          "disabled:cursor-not-allowed disabled:opacity-55",
          inputClassName,
        )}
      >
        {children}
      </As>
      {hint || error || (counter && maxLength) ? (
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            {hint && !error ? (
              <p id={hintId} className="font-mono text-[11px] leading-snug tracking-[0.04em] text-ink/50">
                {hint}
              </p>
            ) : null}
            {error ? (
              <p
                id={errorId}
                className="flex items-start gap-1 font-mono text-[11px] font-bold uppercase leading-snug tracking-[0.06em] text-ink"
              >
                <span aria-hidden="true" className="mt-[3px] inline-block h-2 w-2 shrink-0 bg-red" />
                <span>{error}</span>
              </p>
            ) : null}
          </div>
          {counter && maxLength ? (
            <span className="shrink-0 font-mono text-[11px] leading-snug text-ink/60">
              {length}/{maxLength}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
});

/* ------------------------------------------------------------------ Toggle */

export function Toggle({ checked = false, onChange, label, hint, id, disabled = false, className = "" }) {
  const autoId = useId();
  const baseId = id || `toggle-${autoId.replace(/[:]/g, "")}`;
  const labelId = `${baseId}-label`;
  const hintId = hint ? `${baseId}-hint` : undefined;

  return (
    <div className={cx("flex items-start gap-3", className)}>
      <button
        type="button"
        id={baseId}
        role="switch"
        aria-checked={Boolean(checked)}
        aria-labelledby={labelId}
        {...(hintId ? { "aria-describedby": hintId } : {})}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={cx(
          "relative mt-0.5 inline-flex h-8 w-14 shrink-0 items-center rounded-[8px] border-2 border-ink px-0.5",
          "transition-colors duration-150 active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-45",
          "after:absolute after:-inset-[7px] after:content-['']",
          checked ? "bg-mint" : "bg-cream",
        )}
      >
        <span
          aria-hidden="true"
          className={cx(
            "h-[22px] w-[22px] rounded-[3px] border-2 border-ink bg-cream transition-transform duration-150 motion-reduce:transition-none",
            checked ? "translate-x-[22px]" : "translate-x-0",
          )}
        />
      </button>
      <div className="min-w-0">
        <span id={labelId} className="block font-body text-sm font-semibold leading-snug tracking-[-0.01em] text-ink">
          {label}
        </span>
        {hint ? (
          <p id={hintId} className="mt-1 font-body text-xs leading-snug text-ink/60">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- DoodleBox */

const DOODLE_TONES = {
  butter: "bg-butter text-ink",
  pink: "bg-pink text-ink",
  sky: "bg-sky text-ink",
  mint: "bg-mint text-ink",
  ink: "bg-ink text-cream",
  cream: "bg-cream text-ink",
};

/**
 * A doodle pressed into a square stamp. Kept for compatibility; the design pass
 * prefers bare doodles at the edges of things, so most callers should not need
 * this any more.
 */
export function DoodleBox({ children, tone = "butter", size = "md", className = "", label }) {
  const sizes = {
    sm: "h-9 w-9",
    md: "h-12 w-12",
    lg: "h-16 w-16",
  };
  return (
    <span
      className={cx(
        "inline-flex shrink-0 -rotate-[2deg] items-center justify-center rounded-xl border-2 border-ink",
        "shadow-[2px_2px_0_#1E1E1E]",
        sizes[size] || sizes.md,
        DOODLE_TONES[tone] || DOODLE_TONES.butter,
        className,
      )}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": "true" })}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------- Close */

function CloseIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------- Modal */

/**
 * Accessible dialog: portal, Esc to close, focus trap, focus restore, body
 * scroll lock. `initialFocusRef` wins; otherwise the close button is focused.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  labelledBy,
  className = "",
  panelClassName = "",
  initialFocusRef,
  hideClose = false,
  closeLabel = "Close dialog",
}) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const restoreRef = useRef(null);
  /* Callers pass inline arrows (`onClose={() => …}`); keeping the latest one in
   * a ref stops the trap/scroll-lock effect from tearing down on every render. */
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open || typeof document === "undefined") return undefined;
    restoreRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      const target = initialFocusRef?.current || closeRef.current || panelRef.current;
      target?.focus?.();
    }, 0);

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const nodes = Array.from(panel.querySelectorAll(FOCUSABLE)).filter(
        (node) => node.offsetParent !== null || node === document.activeElement,
      );
      if (nodes.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      const inside = panel.contains(active);
      if (event.shiftKey) {
        if (!inside || active === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (!inside || active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown, true);
      document.body.style.overflow = previousOverflow;
      const restore = restoreRef.current;
      if (restore && typeof restore.focus === "function") restore.focus();
    };
  }, [open, initialFocusRef]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-3 sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCloseRef.current?.();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-labelledby={labelledBy || (title ? titleId : undefined)}
        aria-describedby={description ? descId : undefined}
        className={cx(
          cardClasses,
          "relative flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden focus-visible:outline-none",
          panelClassName,
          className,
        )}
      >
        {title || !hideClose ? (
          <div className="flex items-start justify-between gap-3 border-b-[3px] border-ink px-4 pb-3 pt-4">
            <div className="min-w-0">
              {title ? (
                <h2
                  id={titleId}
                  className="font-display text-2xl font-bold leading-[1.05] tracking-[-0.03em] text-ink"
                >
                  {title}
                </h2>
              ) : null}
              {description ? (
                <p id={descId} className="mt-1 font-body text-sm leading-snug text-ink/70">
                  {description}
                </p>
              ) : null}
            </div>
            {!hideClose ? (
              <IconButton ref={closeRef} label={closeLabel} onClick={onClose} className="shrink-0">
                <CloseIcon />
              </IconButton>
            ) : null}
          </div>
        ) : null}

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">{children}</div>

        {footer ? <div className="border-t-[3px] border-ink px-4 py-3">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}
