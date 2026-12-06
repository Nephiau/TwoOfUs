// Caption editor: a positioned <textarea> that sits exactly over the strip's
// footer. It is invisible until focused (the Konva text shows instead), so the
// DOM control and the exported bitmap never disagree.
import { useState } from "react";

/**
 * Props: { board, scale, caption, onChange, maxLength = 48, hidden, disabled,
 *          onEditingChange(boolean) }
 */
export default function CaptionEditor({
  board,
  scale = 1,
  caption,
  onChange,
  maxLength = 48,
  hidden = false,
  disabled = false,
  onEditingChange,
}) {
  const [focused, setFocused] = useState(false);

  if (hidden) return null;

  const top = ((board.boardH - board.footerH) / board.boardH) * 100;
  const height = (board.footerH / board.boardH) * 100;
  const fontPx = Math.max(
    11,
    Math.round(Math.min(44, board.footerH * 0.26) * scale)
  );

  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-10 flex items-center justify-center px-[6%]"
      style={{ top: `${top}%`, height: `${height}%` }}
      aria-hidden={disabled ? "true" : undefined}
    >
      <label htmlFor="studio-caption" className="sr-only">
        Photostrip caption, up to {maxLength} characters
      </label>
      <div className="relative w-full">
        <textarea
          id="studio-caption"
          value={caption}
          onChange={(event) => onChange(event.target.value.slice(0, maxLength))}
          onFocus={() => {
            setFocused(true);
            if (onEditingChange) onEditingChange(true);
          }}
          onBlur={() => {
            setFocused(false);
            if (onEditingChange) onEditingChange(false);
          }}
          maxLength={maxLength}
          rows={1}
          wrap="off"
          spellCheck={false}
          disabled={disabled}
          placeholder="Tap to write a caption…"
          className={`pointer-events-auto w-full resize-none overflow-hidden rounded-lg border-2 bg-transparent text-center font-body font-bold leading-none outline-none transition-colors placeholder:text-transparent focus:bg-cream/95 focus:placeholder:text-ink/40 ${
            focused
              ? "border-ink text-ink caret-ink"
              : "border-transparent text-transparent caret-transparent"
          }`}
          style={{
            fontSize: `${fontPx}px`,
            lineHeight: 1.15,
            height: `${Math.max(34, Math.round(fontPx * 1.9))}px`,
            padding: "4px 8px",
          }}
        />
        {focused ? (
          <span className="absolute -bottom-5 right-1 font-mono text-[11px] text-ink/60">
            {caption.length}/{maxLength}
          </span>
        ) : null}
      </div>
    </div>
  );
}
