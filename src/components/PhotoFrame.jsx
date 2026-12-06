/**
 * TwoOfUs — one captured shot, framed and retakeable (WS3 capture).
 *
 * The component owns its preview URL: it creates an object URL from the blob and
 * revokes the previous one on every blob change and on unmount, so scrubbing
 * through retakes cannot leak the 1000 px bitmaps (v3 §6.4 memory note).
 *
 * Treatment: a contact-sheet frame. A printed slot number sits in the paper
 * margin above the image (mono, stamped, not a floating badge), the image is
 * flush under a hairline rule, and Retake is typed underneath as small mono
 * text rather than a second bordered button — so four frames in a row read as a
 * strip of prints instead of four mini cards.
 *
 * The Retake control is a real `<button>` with a text label — never a bare icon
 * or a colour change — because "retake" is the one destructive action in the
 * stepper (v3 §11: colour is never the only signal). Its tap target is >= 44 px.
 */
import { useEffect, useState } from "react";
import { objectUrl, revoke } from "../lib/image.js";

const SIZES = {
  sm: "w-[78px]",
  md: "w-[92px]",
  lg: "w-[108px]",
};

function RetakeIcon() {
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
        d="M20 11a8 8 0 1 0-2.6 6.9M20 4v7h-7"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

/**
 * @param {{blob?: Blob|null, index: number, onRetake?: (i: number) => void,
 *          size?: "sm"|"md"|"lg"}} props
 *   index 0-based shot index; the badge shows index + 1
 */
export default function PhotoFrame({ blob, index = 0, onRetake, size = "md" }) {
  const [url, setUrl] = useState("");
  const [broken, setBroken] = useState(false);
  const [fresh, setFresh] = useState(false);

  useEffect(() => {
    setBroken(false);
    const next = blob ? objectUrl(blob) : "";
    setUrl(next);
    if (blob) setFresh(true);
    return () => {
      if (next) revoke(next);
    };
  }, [blob]);

  const shotNo = String((Number(index) || 0) + 1).padStart(2, "0");
  const label = `shot ${Number(index) + 1}`;
  const empty = !blob;

  return (
    <figure className={["relative shrink-0", SIZES[size] || SIZES.md].join(" ")}>
      {/* paper margin with the printed slot number */}
      <div className="mb-1 flex items-center justify-between border-b-2 border-ink pb-[3px]">
        <span aria-hidden="true" className="font-mono text-[11px] font-bold leading-none tracking-[0.1em] text-ink">
          {shotNo}
        </span>
        <span aria-hidden="true" className="font-mono text-[11px] uppercase leading-none tracking-[0.14em] text-ink/55">
          {empty ? "open" : broken ? "void" : "shot"}
        </span>
      </div>

      <div className="relative aspect-square overflow-hidden rounded-[2px] border-2 border-ink bg-ink/[0.08]">
        {url && !broken ? (
          <img
            src={url}
            alt={`Captured ${label}`}
            className={`h-full w-full object-cover ${fresh ? "anim-pop" : ""}`}
            draggable="false"
            onLoad={() => setFresh(false)}
            onError={() => {
              setBroken(true);
              setFresh(false);
            }}
          />
        ) : (
          <div
            className="grid h-full w-full place-items-center font-mono text-sm text-ink/55"
            aria-hidden="true"
          >
            {empty ? "—" : "!"}
          </div>
        )}
      </div>

      <figcaption className="mt-1">
        <button
          type="button"
          onClick={() => onRetake?.(index)}
          disabled={typeof onRetake !== "function"}
          aria-label={`Retake ${label}`}
          className={[
            "inline-flex min-h-11 w-full items-center justify-center gap-1 leading-none",
            "font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink/65",
            "underline decoration-ink/25 decoration-[1.5px] underline-offset-[3px]",
            "[@media(hover:hover)]:hover:bg-butter hover:text-ink hover:decoration-ink",
            "focus-visible:bg-butter focus-visible:text-ink",
            "transition-colors duration-100 motion-reduce:transition-none",
            "disabled:pointer-events-none disabled:opacity-35 disabled:no-underline",
          ].join(" ")}
        >
          <RetakeIcon />
          retake
        </button>
      </figcaption>
    </figure>
  );
}
