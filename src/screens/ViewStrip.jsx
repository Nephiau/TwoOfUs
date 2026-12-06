/* Strip viewer (?r=) — TwoOfUs.
 *
 * Renders a finished strip full-bleed on cream from the return payload, with a
 * forced download (attachment URL) and a "make your own" CTA. A missing or
 * broken strip is `STRIP_LINK_BAD` (§10), never a blank page.
 *
 * Treatment: the strip is a print, mounted on a mat with crop marks, and the
 * date is a real postmark pressed onto it — `anim-press` is this screen's
 * authored motion. The failure path is the same docket as the error card: a red
 * band, the code, one primary action.
 *
 * `strip` is `{ cn, id, l, t, a, b, ts }`. `onNewSession` is the only action on
 * the failure path, so the card always has exactly one primary.
 */
import { useMemo, useState } from "react";
import { Btn, MonoLabel, PaperPanel, Stamp } from "../components/ui.jsx";
import { attachmentUrl, deliveryUrl } from "../lib/cloudinary.js";
import { PixelHeart, PaperPlane, Sparkle, Plane, Postmark } from "../components/Doodles.jsx";

function displayName(value, fallback) {
  if (!value) return fallback;
  if (typeof value === "string") return value.trim() || fallback;
  return (value.n || "").trim() || fallback;
}

function formatStamp(ts) {
  if (!ts) return "";
  const ms = Number(ts) < 1e12 ? Number(ts) * 1000 : Number(ts);
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

export default function ViewStrip({ strip, onNewSession }) {
  const [broken, setBroken] = useState(false);

  const url = useMemo(() => {
    if (!strip?.cn || !strip?.id) return "";
    try {
      return deliveryUrl(strip.cn, strip.id, 1800);
    } catch {
      return "";
    }
  }, [strip]);

  const downloadHref = useMemo(() => {
    if (!strip?.cn || !strip?.id) return "";
    try {
      return attachmentUrl(strip.cn, strip.id);
    } catch {
      return "";
    }
  }, [strip]);

  const a = displayName(strip?.a, "Partner A");
  const b = displayName(strip?.b, "Partner B");
  const stamp = formatStamp(strip?.ts);
  const bad = broken || !url;

  /* ------------------------------------------------------------- failure */
  if (bad) {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center bg-cream px-4 py-8">
        <div className="w-full max-w-[26rem]">
          <div className="anim-pop overflow-hidden rounded-[6px] border-2 border-ink bg-cream shadow-[6px_6px_0_#1E1E1E]">
            <div className="flex items-start gap-3 border-b-[3px] border-ink bg-red/90 px-4 pb-3 pt-4">
              <span
                aria-hidden="true"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-[8px] border-2 border-ink bg-cream"
              >
                <Sparkle size={26} />
              </span>
              <div className="min-w-0 flex-1">
                <span className="inline-flex -rotate-[2deg] items-center rounded-[3px] border-[2px] border-dashed border-ink/70 px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase leading-none tracking-[0.11em] text-ink/85">
                  STRIP_LINK_BAD
                </span>
                <h1 className="mt-1.5 font-display text-[22px] font-bold leading-[1.02] tracking-[-0.03em]">
                  This strip link doesn&rsquo;t work
                </h1>
              </div>
            </div>

            <div className="px-4 py-4">
              <MonoLabel>what happened</MonoLabel>
              <p className="mt-1.5 font-body text-sm leading-relaxed text-ink/80">
                The link may have been cut short by your chat app, or the strip was moved. You can
                always make a fresh one.
              </p>

              <Btn size="lg" full className="mt-4" onClick={onNewSession} icon={<PixelHeart size={18} />}>
                Make your own
              </Btn>

              {strip?.cn && strip?.id ? (
                <a
                  href={downloadHref || url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-3 inline-flex min-h-11 items-center px-1 font-mono text-[11px] font-bold uppercase tracking-[0.11em] text-ink/55 underline decoration-[1.5px] underline-offset-4 [@media(hover:hover)]:hover:text-ink"
                >
                  try the original file
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ----------------------------------------------------------- the strip */
  return (
    <div className="min-h-dvh bg-cream">
      <div className="mx-auto w-full max-w-lg px-4 pb-24 pt-6 sm:px-6 sm:pb-16">
        {/* --------------------------------------------------------- masthead */}
        <header className="border-b-[3px] border-ink pb-2">
          <div className="flex items-baseline justify-between gap-3">
            <MonoLabel className="text-ink/60">a twoofus strip</MonoLabel>
            <MonoLabel className="text-ink/55">{stamp || "no date"}</MonoLabel>
          </div>
          <h1 className="mt-1 break-words font-display text-[clamp(1.7rem,6.5vw,2.6rem)] font-bold leading-[0.94] tracking-[-0.05em]">
            {a} <span aria-hidden="true" className="text-ink/55">✈</span> {b}
          </h1>
        </header>

        {/* ------------------------------------------------------------ print */}
        <div className="relative mt-4 border-2 border-ink bg-cream p-2.5 shadow-[6px_6px_0_#1E1E1E]">
          <span aria-hidden="true" className="pointer-events-none absolute inset-1 text-ink/60">
            <span className="absolute left-0 top-0 h-2.5 w-2.5 border-l-2 border-t-2 border-current" />
            <span className="absolute right-0 top-0 h-2.5 w-2.5 border-r-2 border-t-2 border-current" />
            <span className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b-2 border-l-2 border-current" />
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 border-b-2 border-r-2 border-current" />
          </span>

          <img
            src={url}
            alt={`TwoOfUs photo strip: ${a} and ${b}${stamp ? `, ${stamp}` : ""}`}
            onError={() => setBroken(true)}
            className="block h-auto w-full border-2 border-ink bg-cream"
            decoding="async"
            loading="eager"
          />

          {/* the postmark is pressed onto the print, overlapping its corner */}
          {stamp ? (
            <span
              aria-hidden="true"
              className="anim-press pointer-events-none absolute -bottom-5 -right-3 hidden text-ink/60 sm:block"
            >
              <Postmark cityA={a} cityB={b} date={stamp} size={78} />
            </span>
          ) : null}
        </div>

        <div className="mt-2 flex items-start justify-between gap-3">
          <p className="font-mono text-[11px] uppercase leading-relaxed tracking-[0.14em] text-ink/55">
            saved as a file
            <br />
            nothing here lists other strips
          </p>
          <Stamp rotate={-2} tone="red" className="shrink-0">
            delivered
          </Stamp>
        </div>

        {/* ---------------------------------------------------------- actions */}
        <div className="mt-5 flex flex-col gap-2">
          <Btn as="a" href={downloadHref} download rel="noreferrer noopener" size="lg" full icon={<Plane size={18} />}>
            Download the strip
          </Btn>
          <Btn variant="secondary" full onClick={onNewSession} icon={<PixelHeart size={16} />}>
            Make your own
          </Btn>
        </div>

        <PaperPanel taped className="mt-5 px-3 py-2.5">
          <div className="flex items-start gap-2">
            <span aria-hidden="true" className="mt-px shrink-0 text-ink/60">
              <PaperPlane size={14} />
            </span>
            <p className="font-body text-[11px] leading-relaxed text-ink/50">
              No account needed — the strip is one unguessable file. Anyone you forward the link to
              can open it.
            </p>
          </div>
        </PaperPanel>
      </div>
    </div>
  );
}
