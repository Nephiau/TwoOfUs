/* Inline SVG doodles — TwoOfUs.
 *
 * Every shape is hand-drawn-looking, uses `currentColor` for its strokes so the
 * surrounding text token drives its colour, and scales from `size` (or `width` /
 * `height`). Decorative by default (`aria-hidden`); pass `label` to make one an
 * `img` with an accessible name.
 *
 * These are PUNCTUATION, not wallpaper: use one or two per screen, large, at the
 * edge of a block — never shrunk to 14px and sprinkled down a column.
 *
 * `PerforationRule` and `TornEdge` are the printed-object marks; they are drawn
 * with CSS-only repeats so they stay razor sharp and cost one element.
 */

function svgProps({ size, width, height, label, className, ...rest }) {
  const w = width ?? size ?? 24;
  const h = height ?? size ?? 24;
  return {
    svg: {
      viewBox: "0 0 24 24",
      width: w,
      height: h,
      fill: "none",
      focusable: "false",
      ...(label ? { role: "img", "aria-label": label } : { "aria-hidden": "true" }),
      className: `shrink-0 ${className || ""}`.trim(),
      ...rest,
    },
    label,
  };
}

/* ------------------------------------------------------------- PixelHeart */

const HEART_PIXELS = [
  [1, 0], [2, 0], [4, 0], [5, 0],
  [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1],
  [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2],
  [1, 3], [2, 3], [3, 3], [4, 3], [5, 3],
  [2, 4], [3, 4], [4, 4],
  [3, 5],
];

/** Chunky 7×6 pixel heart. Filled with currentColor; `outline` swaps to a stroke. */
export function PixelHeart({ size, width, height, label, className, outline = false, ...rest }) {
  const { svg, label: name } = svgProps({ size, width, height, label, className, ...rest });
  return (
    <svg {...svg}>
      {name ? <title>{name}</title> : null}
      {HEART_PIXELS.map(([x, y]) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={3 + y}
          width="1"
          height="1"
          fill={outline ? "none" : "currentColor"}
          stroke={outline ? "currentColor" : "none"}
          strokeWidth={outline ? 0.16 : 0}
        />
      ))}
    </svg>
  );
}

/* ---------------------------------------------------------------- Sparkle */

/** Four-point twinkle with a small satellite sparkle. */
export function Sparkle({ size, width, height, label, className, ...rest }) {
  const { svg, label: name } = svgProps({ size, width, height, label, className, ...rest });
  return (
    <svg {...svg} viewBox="0 0 24 24">
      {name ? <title>{name}</title> : null}
      <path
        d="M10 2.5c.55 4.1 1.9 5.45 6 6-4.1.55-5.45 1.9-6 6-.55-4.1-1.9-5.45-6-6 4.1-.55 5.45-1.9 6-6Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path
        d="M17.8 13.4c.32 2.05 1 2.73 3.05 3.05-2.05.32-2.73 1-3.05 3.05-.32-2.05-1-2.73-3.05-3.05 2.05-.32 2.73-1 3.05-3.05Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ------------------------------------------------------------- PaperPlane */

/** Paper plane: one folded wing in fill, one in stroke. */
export function PaperPlane({ size, width, height, label, className, ...rest }) {
  const { svg, label: name } = svgProps({ size, width, height, label, className, ...rest });
  return (
    <svg {...svg} viewBox="0 0 24 24">
      {name ? <title>{name}</title> : null}
      <path
        d="M21.2 3.1 2.9 10.4c-.9.36-.86 1.64.06 1.94l6.4 2.08 2.1 6.3c.3.9 1.57.94 1.93.05L21.2 3.1Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="m9.4 14.4 8.9-8.9M9.4 14.4l.1 4.2"
        stroke="#1E1E1E"
        strokeOpacity="0.55"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ Plane */

/** Side-on jumbo jet, nose to the right. */
export function Plane({ size, width, height, label, className, ...rest }) {
  const { svg, label: name } = svgProps({ size, width, height, label, className, ...rest });
  return (
    <svg {...svg} viewBox="0 0 24 24">
      {name ? <title>{name}</title> : null}
      <path
        d="M22 11.2c0-.6-.5-1-1.1-1l-4.6.2-3.7-5.6c-.2-.3-.5-.5-.9-.5h-1.3c-.5 0-.8.4-.7.9l1.4 5.2-4.4.2-1.6-2.2c-.15-.2-.4-.3-.6-.3H4c-.5 0-.8.5-.6.9l1.2 2.4-1.2 2.4c-.2.4.1.9.6.9h.5c.24 0 .45-.1.6-.3l1.6-2.2 4.4.2-1.4 5.2c-.1.5.2.9.7.9h1.3c.4 0 .7-.2.9-.5l3.7-5.6 4.6.2c.6 0 1.1-.4 1.1-1Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ------------------------------------------------------------ WavyDivider */

export function WavyDivider({
  width = 240,
  height = 16,
  size,
  label,
  className,
  waves = 8,
  strokeWidth = 2.4,
  ...rest
}) {
  const w = width ?? size ?? 240;
  const h = height ?? size ?? 16;
  const step = 100 / (waves * 2);
  let d = `M0 ${h / 2}`;
  for (let i = 0; i < waves * 2; i += 1) {
    const dir = i % 2 === 0 ? -1 : 1;
    d += ` Q${(i + 0.5) * step} ${h / 2 + dir * (h / 2 - strokeWidth)} ${(i + 1) * step} ${h / 2}`;
  }
  return (
    <svg
      viewBox={`0 0 100 ${h}`}
      width={w}
      height={h}
      preserveAspectRatio="none"
      fill="none"
      focusable="false"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": "true" })}
      className={`shrink-0 ${className || ""}`.trim()}
      {...rest}
    >
      {label ? <title>{label}</title> : null}
      <path
        d={d}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/* ----------------------------------------------------------- SpeechBubble */

export function SpeechBubble({ size, width, height, label, className, ...rest }) {
  const { svg, label: name } = svgProps({ size, width, height, label, className, ...rest });
  return (
    <svg {...svg} viewBox="0 0 24 24">
      {name ? <title>{name}</title> : null}
      <path
        d="M4.2 4h15.6c.9 0 1.6.72 1.6 1.6v10.1c0 .88-.7 1.6-1.6 1.6h-8.3l-4.6 3.6c-.5.4-1.2.04-1.2-.6v-3h-1.5c-.9 0-1.6-.72-1.6-1.6V5.6C2.6 4.72 3.3 4 4.2 4Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M6.8 8.6h10.4M6.8 12.2h7"
        stroke="#1E1E1E"
        strokeOpacity="0.5"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* --------------------------------------------------------------- CityPin */

/** Map pin with a little flag on top and a dot in the head. */
export function CityPin({ size, width, height, label, className, ...rest }) {
  const { svg, label: name } = svgProps({ size, width, height, label, className, ...rest });
  return (
    <svg {...svg} viewBox="0 0 24 24">
      {name ? <title>{name}</title> : null}
      <path
        d="M12 21.4c-.42 0-.8-.2-1.05-.55C8.1 16.9 5 13.15 5 9.9 5 6 8.13 3 12 3s7 3 7 6.9c0 3.25-3.1 7-5.95 10.95-.25.35-.63.55-1.05.55Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="9.8" r="2.5" fill="#FFFDF5" stroke="#1E1E1E" strokeOpacity="0.55" strokeWidth="1.1" />
      <path
        d="M12 3V1.2l3.1 1-3.1 1"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="currentColor"
      />
    </svg>
  );
}

/* ------------------------------------------------------------- CameraDoodle */

/** Instant camera: body, lens, viewfinder, top flash and a paper slot. */
export function CameraDoodle({ size, width, height, label, className, ...rest }) {
  const { svg, label: name } = svgProps({ size, width, height, label, className, ...rest });
  return (
    <svg {...svg} viewBox="0 0 24 24">
      {name ? <title>{name}</title> : null}
      <rect x="1.9" y="6.6" width="20.2" height="13.4" rx="2.4" fill="currentColor" stroke="currentColor" strokeWidth="1.3" />
      <rect x="7.2" y="3.2" width="6.4" height="3.6" rx="1.1" fill="currentColor" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="12" cy="13.3" r="4.1" fill="#FFFDF5" stroke="#1E1E1E" strokeOpacity="0.75" strokeWidth="1.3" />
      <circle cx="12" cy="13.3" r="1.9" fill="currentColor" stroke="#1E1E1E" strokeOpacity="0.75" strokeWidth="1" />
      <rect x="16.9" y="8.6" width="3" height="2.2" rx="0.6" fill="#FFFDF5" stroke="#1E1E1E" strokeOpacity="0.55" strokeWidth="0.9" />
      <rect x="3.6" y="8.6" width="2.4" height="2.2" rx="0.6" fill="#FFFDF5" stroke="#1E1E1E" strokeOpacity="0.4" strokeWidth="0.8" />
      <path d="M4.6 20h14.8" stroke="#1E1E1E" strokeOpacity="0.35" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

/* -------------------------------------------------------------------- Star */

export function Star({ size, width, height, label, className, ...rest }) {
  const { svg, label: name } = svgProps({ size, width, height, label, className, ...rest });
  return (
    <svg {...svg} viewBox="0 0 24 24">
      {name ? <title>{name}</title> : null}
      <path
        d="M12 2.6 14.9 9l6.9.6-5.2 4.6 1.5 6.8L12 17.4 5.9 21l1.5-6.8L2.2 9.6 9.1 9 12 2.6Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ Moon */

export function Moon({ size, width, height, label, className, ...rest }) {
  const { svg, label: name } = svgProps({ size, width, height, label, className, ...rest });
  return (
    <svg {...svg} viewBox="0 0 24 24">
      {name ? <title>{name}</title> : null}
      <path
        d="M20.4 15.1A8.7 8.7 0 0 1 9.2 3.5 8.9 8.9 0 1 0 20.4 15.1Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* -------------------------------------------------------- PerforationRule */

/**
 * A punched line — a row of bite-marks on a ticket. Sits between two blocks as a
 * divider, or under a header as a tear line. `tone` colours the punches.
 */
export function PerforationRule({
  width,
  height = 8,
  size,
  label,
  className,
  gap = 10,
  tone = "bg-cream",
  ...rest
}) {
  const w = width ?? size ?? "100%";
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : "true"}
      className={`block shrink-0 ${className || ""}`.trim()}
      style={{
        width: w,
        height,
        backgroundImage: `radial-gradient(circle at 50% 50%, transparent 0 3px, currentColor 3.2px)`,
        backgroundSize: `${gap}px ${gap}px`,
        ...rest.style,
      }}
    >
      {label ? <title>{label}</title> : null}
    </span>
  );
}

/* ---------------------------------------------------------------- TornEdge */

/**
 * A ragged paper edge, drawn as a repeated CSS triangle. Meant to be dropped at
 * the bottom of a panel (`flip` for the top edge) so a block reads as torn out
 * of a notebook instead of floated.
 */
export function TornEdge({ flip = false, className = "", height = 10, tone = "#FFFDF5" }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 block ${flip ? "-top-[1px]" : "-bottom-[1px]"} ${
        className || ""
      }`.trim()}
      style={{
        height,
        backgroundImage: `linear-gradient(135deg, ${tone} 52%, transparent 50%), linear-gradient(225deg, ${tone} 52%, transparent 50%)`,
        backgroundSize: `${height * 2}px ${height * 2}px`,
        backgroundPosition: flip ? "0 100%" : "0 0",
        transform: flip ? "scaleY(-1)" : undefined,
      }}
    />
  );
}

/* ---------------------------------------------------------------- Postmark */

/**
 * A circular postmark: two rings, a pair of city codes and a date line. The one
 * piece of "official-looking" print in the world; use it once per screen.
 */
export function Postmark({ cityA = "", cityB = "", date = "", size = 92, label, className }) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      fill="none"
      focusable="false"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": "true" })}
      className={`shrink-0 ${className || ""}`.trim()}
    >
      {label ? <title>{label}</title> : null}
      <circle cx="50" cy="50" r="47" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="50" cy="50" r="40" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3" />
      <text
        x="50"
        y="34"
        textAnchor="middle"
        fontFamily="DM Mono, monospace"
        fontSize="8.5"
        fontWeight="700"
        letterSpacing="1.6"
        fill="currentColor"
      >
        {String(cityA).slice(0, 11).toUpperCase()}
      </text>
      <path d="M22 50h56" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
      <text
        x="50"
        y="63"
        textAnchor="middle"
        fontFamily="DM Mono, monospace"
        fontSize="8.5"
        fontWeight="700"
        letterSpacing="1.6"
        fill="currentColor"
      >
        {String(cityB).slice(0, 11).toUpperCase()}
      </text>
      <text
        x="50"
        y="76"
        textAnchor="middle"
        fontFamily="DM Mono, monospace"
        fontSize="7"
        letterSpacing="1.1"
        fill="currentColor"
      >
        {String(date).slice(0, 14).toUpperCase()}
      </text>
    </svg>
  );
}

export const DOODLES = {
  Sparkle,
  PaperPlane,
  PixelHeart,
  WavyDivider,
  SpeechBubble,
  CityPin,
  CameraDoodle,
  Plane,
  Star,
  Moon,
  PerforationRule,
  TornEdge,
  Postmark,
};

export default DOODLES;
