// Sticker tray: one button per catalogue entry. The glyphs are tiny inline SVGs
// (no emoji) so the tray stays readable while the board draws Konva vectors.
// 16 entries: a wrap grid from `sm` up, one horizontally scrollable row on
// phones (each tile stays ≥44px so it is a comfortable tap target).
import { STICKERS } from "../studio/stickers.jsx";
import { COLORS } from "../lib/constants.js";

const INK = COLORS.ink;
const PINK = COLORS.pink;
const BUTTER = COLORS.butter;
const MINT = COLORS.mint;
const SKY = COLORS.sky;
const RED = COLORS.red;
const CREAM = COLORS.cream;
const NAVY = COLORS.navy;

// 32×32 viewBox for every glyph, 1.6 ink stroke to match the board's
// illustration language at preview scale.
const common = { stroke: INK, strokeWidth: 1.6, strokeLinejoin: "round" };

const GLYPHS = {
  heart: () => (
    <path
      d="M16 27C7 21 4 16 4 11a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 5-3 10-12 16Z"
      fill={PINK}
      {...common}
    />
  ),
  sparkle: () => (
    <>
      <path
        d="M15 4l2.6 8.4L26 15l-8.4 2.6L15 26l-2.6-8.4L4 15l8.4-2.6Z"
        fill={BUTTER}
        {...common}
      />
      <path
        d="M25 20l1.2 3.3L29.5 24.5l-3.3 1.2L25 29l-1.2-3.3L20.5 24.5l3.3-1.2Z"
        fill={SKY}
        stroke={INK}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </>
  ),
  arrow: () => (
    <>
      <path d="M5 25 26 7" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path
        d="M26 7 17 6M26 7l-3 9"
        stroke={INK}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="5" cy="25" r="3" fill={RED} stroke={INK} strokeWidth="1.4" />
    </>
  ),
  frog: () => (
    <>
      <circle cx="16" cy="18" r="10" fill={MINT} {...common} />
      <circle cx="11" cy="9" r="4.5" fill={CREAM} {...common} />
      <circle cx="21" cy="9" r="4.5" fill={CREAM} {...common} />
      <circle cx="11" cy="9" r="1.6" fill={INK} />
      <circle cx="21" cy="9" r="1.6" fill={INK} />
      <path d="M11 20q5 5 10 0" fill="none" {...common} />
    </>
  ),
  cat: () => (
    <>
      <path d="M7 15 8 5l8 5Z" fill={BUTTER} {...common} />
      <path d="M25 15 24 5l-8 5Z" fill={BUTTER} {...common} />
      <circle cx="16" cy="19" r="9.5" fill={BUTTER} {...common} />
      <circle cx="12.5" cy="18" r="1.4" fill={INK} />
      <circle cx="19.5" cy="18" r="1.4" fill={INK} />
      <path d="M14 22h4l-2 2Z" fill={RED} stroke={INK} strokeWidth="1" />
    </>
  ),
  bubble: () => (
    <>
      <path
        d="M5 5h22a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H17l-7 7 1-7H5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z"
        fill={CREAM}
        {...common}
      />
      <circle cx="10" cy="13" r="1.6" fill={INK} />
      <circle cx="16" cy="13" r="1.6" fill={INK} />
      <circle cx="22" cy="13" r="1.6" fill={INK} />
    </>
  ),
  star: () => (
    <path
      d="m16 3 4 8.4 9 .9-6.8 6 1.9 9L16 22.8 7.9 27.3l1.9-9-6.8-6 9-.9Z"
      fill={BUTTER}
      {...common}
    />
  ),
  paw: () => (
    <>
      <ellipse cx="16" cy="21" rx="8" ry="6.5" fill={PINK} {...common} />
      <ellipse cx="7" cy="11" rx="3" ry="4" fill={PINK} {...common} />
      <ellipse cx="13" cy="7.5" rx="3" ry="4" fill={PINK} {...common} />
      <ellipse cx="19" cy="7.5" rx="3" ry="4" fill={PINK} {...common} />
      <ellipse cx="25" cy="11" rx="3" ry="4" fill={PINK} {...common} />
    </>
  ),
  cloud: () => (
    <path
      d="M7 25C3 25 2 19 6 17.5C6 11 14 8.5 17 13C21 7.5 29 10 28.5 17C31.5 18 31.5 25 27 25Z"
      fill={SKY}
      {...common}
    />
  ),
  flower: () => (
    <>
      {[0, 72, 144, 216, 288].map((degrees) => (
        <ellipse
          key={degrees}
          cx="16"
          cy="9"
          rx="4.4"
          ry="6"
          fill={PINK}
          transform={`rotate(${degrees} 16 16)`}
          {...common}
        />
      ))}
      <circle cx="16" cy="16" r="3.8" fill={BUTTER} {...common} />
    </>
  ),
  cherry: () => (
    <>
      <path
        d="M11 19C12 13 16 9 16 8M22 20C21 13 17 9 16 8"
        fill="none"
        {...common}
      />
      <ellipse cx="22" cy="8" rx="5" ry="2.6" fill={MINT} transform="rotate(-24 22 8)" {...common} />
      <circle cx="10.5" cy="23" r="5" fill={RED} {...common} />
      <circle cx="21.5" cy="23" r="5" fill={RED} {...common} />
      <circle cx="8.5" cy="21" r="1.3" fill="#FFFFFF" opacity="0.8" />
      <circle cx="19.5" cy="21" r="1.3" fill="#FFFFFF" opacity="0.8" />
    </>
  ),
  coffee: () => (
    <>
      <path
        d="M5.8 12.8 7.4 25.2q0 1.6 1.6 1.6h9.4q1.6 0 1.6-1.6l1.4-12.4Z"
        fill={CREAM}
        {...common}
      />
      <path d="M20 15.2c4.4-.6 4.6 6.4-.4 6.2" fill="none" {...common} />
      <ellipse cx="12.8" cy="12.8" rx="7" ry="1.8" fill={BUTTER} {...common} />
      <path
        d="M9.6 9.4c-1.3-2 1.3-3.4 0-5.6M15.4 9.4c-1.3-2 1.3-3.4 0-5.6"
        fill="none"
        {...common}
        strokeLinecap="round"
      />
      <circle cx="12.8" cy="19.4" r="1.8" fill={PINK} stroke={INK} strokeWidth="1.1" />
    </>
  ),
  camera: () => (
    <>
      <rect x="21" y="6" width="5" height="3" rx="1" fill={BUTTER} {...common} />
      <rect x="3" y="10" width="26" height="14" rx="3" fill={CREAM} {...common} />
      <circle cx="15" cy="17" r="5.5" fill={SKY} {...common} />
      <circle cx="15" cy="17" r="2.8" fill={NAVY} />
      <circle cx="13.4" cy="15.4" r="0.9" fill="#FFFFFF" opacity="0.85" />
      <circle cx="24.5" cy="13" r="1.4" fill={RED} />
    </>
  ),
  lightning: () => (
    <path
      d="M18 3 9 17h5l-2.5 12L24 14h-7Z"
      fill={BUTTER}
      {...common}
      strokeWidth="2"
    />
  ),
  rainbow: () => (
    <>
      <path
        d="M1.5 23a14.5 14.5 0 0 1 29 0h-4.7a9.8 9.8 0 0 0-19.6 0Z"
        fill={RED}
        {...common}
        strokeWidth="1.4"
      />
      <path
        d="M6.2 23a9.8 9.8 0 0 1 19.6 0h-4.6a5.2 5.2 0 0 0-10.4 0Z"
        fill={BUTTER}
        {...common}
        strokeWidth="1.4"
      />
      <path
        d="M10.8 23a5.2 5.2 0 0 1 10.4 0h-4.6a0.6 0.6 0 0 0-1.2 0Z"
        fill={SKY}
        {...common}
        strokeWidth="1.4"
      />
    </>
  ),
  envelope: () => (
    <>
      <rect x="3" y="8" width="26" height="18" rx="2" fill={CREAM} {...common} />
      <path d="M4 10 16 19 28 10" fill="none" {...common} />
      <circle cx="16" cy="20.5" r="2.4" fill={BUTTER} stroke={INK} strokeWidth="1.2" />
    </>
  ),
};

function Glyph({ kind }) {
  const draw = GLYPHS[kind] || GLYPHS.heart;
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      className="h-7 w-7 shrink-0"
    >
      {draw()}
    </svg>
  );
}

/**
 * Props: { onAdd(kind), disabled, count }
 */
export default function StickerTray({ onAdd, disabled = false, count = 0 }) {
  return (
    <section aria-labelledby="sticker-tray-title" className="min-w-0">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2
          id="sticker-tray-title"
          className="font-display text-lg font-bold text-ink"
        >
          Stickers
        </h2>
        <span className="font-mono text-[11px] uppercase tracking-widest text-ink/60">
          {count} on strip
        </span>
      </div>
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-6 sm:gap-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
        {STICKERS.map((sticker) => (
          <button
            key={sticker.id}
            type="button"
            onClick={() => onAdd(sticker.id)}
            disabled={disabled}
            aria-label={`Add ${sticker.label} sticker`}
            className="flex min-h-[68px] w-[76px] shrink-0 snap-start flex-col items-center justify-center gap-1 rounded-[14px] border-2 border-ink bg-cream px-1 py-2 text-ink shadow-[3px_3px_0_#1E1E1E] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 disabled:shadow-none sm:w-auto"
          >
            <Glyph kind={sticker.id} />
            <span className="line-clamp-2 w-full text-center text-[11px] font-semibold leading-tight">
              {sticker.label}
            </span>
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-[11px] leading-snug text-ink/55 sm:hidden">
        Swipe the row for the rest of the stickers.
      </p>
      <p className="mt-2 text-xs leading-snug text-ink/70">
        Tap to add. Drag a sticker to move it; tap it without moving to remove
        it. Keyboard: select, then arrows to nudge, Delete to remove.
      </p>
    </section>
  );
}
