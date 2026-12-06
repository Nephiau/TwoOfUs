// Final screen: the finished strip, and one action — save it.
//
// Composition: the strip is the *print*, mounted on a mat with crop marks and a
// printed caption rule; the only other lifted object is the Save button. There
// is nothing else to decide here, so nothing else is offered.
import { getLayout } from "../studio/slots.js";
import { MonoLabel, Stamp } from "../components/ui.jsx";

function nameOf(person) {
  if (!person) return "";
  if (typeof person === "string") return person;
  return person.n || "";
}

export default function Export({ exported, layout, names, onDownload }) {
  const board = getLayout(layout);
  const a = nameOf(names && names.a);
  const b = nameOf(names && names.b);
  const pair = a && b ? `${a} ✈ ${b}` : "Your photostrip";
  const hasImage = Boolean(exported && exported.url);

  return (
    <div className="min-h-dvh bg-cream px-4 pb-14 pt-7 text-ink sm:px-6 lg:pb-16 lg:pt-8">
      <div className="mx-auto w-full max-w-xl lg:max-w-5xl">
        {/* --------------------------------------------------------- masthead */}
        <header className="border-b-[3px] border-ink pb-2">
          <div className="flex items-baseline justify-between gap-3">
            <MonoLabel className="text-ink/60">{board.label}</MonoLabel>
            <MonoLabel className="text-ink/55">
              {board.boardW * 2} × {board.boardH * 2} px
            </MonoLabel>
          </div>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <h1 className="font-display text-[clamp(2rem,7vw,3.2rem)] font-bold leading-[0.9] tracking-[-0.05em]">
              You made a thing
            </h1>
            <p className="font-body text-[13px] font-medium leading-none text-ink/55">{pair}</p>
          </div>
        </header>

        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-10">
          {/* ======================================================= the print */}
          <div className="mt-5 lg:col-start-1 lg:row-span-2 lg:mt-6">
            <div className="relative border-2 border-ink bg-cream p-2.5 shadow-[6px_6px_0_#1E1E1E] sm:p-3">
              {/* crop marks in the mat, not on the image */}
              <span aria-hidden="true" className="pointer-events-none absolute inset-1 text-ink/60">
                <span className="absolute left-0 top-0 h-2.5 w-2.5 border-l-2 border-t-2 border-current" />
                <span className="absolute right-0 top-0 h-2.5 w-2.5 border-r-2 border-t-2 border-current" />
                <span className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b-2 border-l-2 border-current" />
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 border-b-2 border-r-2 border-current" />
              </span>

              {hasImage ? (
                <img
                  src={exported.url}
                  alt={`Finished photostrip for ${pair}`}
                  draggable={false}
                  className="mx-auto block h-auto max-h-[56dvh] w-auto max-w-full select-none border-2 border-ink lg:max-h-[64dvh]"
                />
              ) : (
                <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 border-2 border-dashed border-ink/30 px-6 py-10 text-center">
                  <MonoLabel className="text-ink/55">no print</MonoLabel>
                  <p className="font-body text-lg font-bold leading-tight">No export yet</p>
                  <p className="max-w-[26ch] font-body text-sm leading-snug text-ink/65">
                    Head back to the studio and tap Export PNG.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-2 flex items-start justify-between gap-3">
              <p className="font-mono text-[11px] uppercase leading-relaxed tracking-[0.14em] text-ink/55">
                long-press the image
                <br />
                to save it to photos
              </p>
              <Stamp rotate={-2.5} tone="blue" className="shrink-0">
                {hasImage ? "developed" : "blank"}
              </Stamp>
            </div>
          </div>

          {/* ============================================================ save */}
          <div className="mt-6 lg:col-start-2 lg:row-start-1 lg:mt-6">
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <MonoLabel className="text-ink/60">take it with you</MonoLabel>
              <MonoLabel className="text-ink/60">{hasImage ? "ready" : "waiting"}</MonoLabel>
            </div>

            <button
              type="button"
              onClick={onDownload}
              disabled={!hasImage}
              className="inline-flex min-h-14 w-full items-center justify-center rounded-[14px] border-2 border-ink bg-butter px-4 font-body text-base font-bold leading-none text-ink shadow-[3px_3px_0_#1E1E1E] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:pointer-events-none disabled:border-ink/25 disabled:bg-cream disabled:text-ink/60 disabled:shadow-none"
            >
              Save the strip
            </button>

            <p className="mt-2 font-mono text-[11px] uppercase leading-relaxed tracking-[0.1em] text-ink/50">
              PNG · {board.boardW * 2} × {board.boardH * 2}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
