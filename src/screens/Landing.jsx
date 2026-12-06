/* Landing / setup screen — TwoOfUs.
 *
 * Controlled: every field reads from `form` and reports through `onChangeForm`.
 *
 * Composition (desktop): the poster is the hero and owns the left column, hung
 * from the top of the page with a single oversized doodle breaking its corner.
 * The form is a *document*, not a stack of cards: one ruled paper panel holds
 * both partners (divided by a punch-rule, not two boxes), one holds the layout,
 * one the pose pack as a printed cue sheet.
 * Small mono numerals ("01 / 03") run down the left edge of each section.
 *
 * On phones the same blocks stay single-column but the rhythm alternates:
 * panel → bare heading → panel, so it never reads as a uniform list.
 *
 * §12 wording is mirrored verbatim where the user first sees it.
 */
import { useEffect, useMemo, useState } from "react";
import { Btn, Field, IconButton, MonoLabel, PaperPanel, Poster, Stamp, cx } from "../components/ui.jsx";
import { Sparkle, PaperPlane, PixelHeart, CityPin, CameraDoodle, Star } from "../components/Doodles.jsx";
import { LAYOUTS, POSE_PACKS, LIMITS, DEFAULT_LAYOUT } from "../lib/constants.js";

const LAYOUT_META = {
  strip: {
    label: "4-Cut Strip",
    blurb: "Two tall photobooth strips, side by side. 4 landscape shots each.",
    tone: "bg-pink",
  },
  split: {
    label: "2×2 Split",
    blurb: "A 2×2 grid each — four portrait shots that slot together.",
    tone: "bg-sky",
  },
};

/* Small illustrated previews. Pure SVG so they scale at 375px. */
function LayoutThumb({ kind }) {
  const fillA = "#FF8FAB";
  const fillB = "#8ECAE6";
  if (kind === "split") {
    const cell = (x, y, fill) => (
      <rect key={`${x}-${y}-${fill}`} x={x} y={y} width="20" height="24" rx="1" fill={fill} stroke="#1E1E1E" strokeWidth="1.6" />
    );
    return (
      <svg viewBox="0 0 108 70" width="96" height="62" aria-hidden="true" className="shrink-0">
        <rect x="1" y="1" width="106" height="68" rx="2" fill="#FFFDF5" stroke="#1E1E1E" strokeWidth="2" />
        {cell(8, 9, fillA)}
        {cell(32, 9, fillA)}
        {cell(8, 37, fillA)}
        {cell(32, 37, fillA)}
        {cell(56, 9, fillB)}
        {cell(80, 9, fillB)}
        {cell(56, 37, fillB)}
        {cell(80, 37, fillB)}
      </svg>
    );
  }
  const strip = (x, fill) => (
    <g key={x}>
      <rect x={x} y="6" width="26" height="58" rx="2" fill="#FFFDF5" stroke="#1E1E1E" strokeWidth="2" />
      {[12, 24, 36, 48].map((y) => (
        <rect key={y} x={x + 4} y={y} width="18" height="9" rx="1" fill={fill} stroke="#1E1E1E" strokeWidth="1.2" />
      ))}
    </g>
  );
  return (
    <svg viewBox="0 0 108 70" width="96" height="62" aria-hidden="true" className="shrink-0">
      {strip(26, fillA)}
      {strip(56, fillB)}
    </svg>
  );
}

/** A section heading with its mono index on the left edge — the running order. */
function SectionHead({ id, title }) {
  return (
    <div className="mb-3 border-b-[3px] border-ink pb-2">
      <h2
        id={id}
        className="font-display text-[22px] font-bold leading-none tracking-[-0.03em] text-ink sm:text-[26px]"
      >
        {title}
      </h2>
    </div>
  );
}

/** The saved-invite slip: a note taped to the page, not a card. */
function LastInviteCard({ url, onUseLastInvite, onDismiss }) {
  const stamp = useMemo(() => {
    try {
      const raw = new URL(window.location.href).searchParams.get("ts");
      const ts = Number(raw);
      if (!Number.isFinite(ts) || ts <= 0) return "";
      const ms = ts < 1e12 ? ts * 1000 : ts;
      return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
    } catch {
      return "";
    }
  }, [url]);

  return (
    <PaperPanel tone="sky" taped className="mb-4 p-3 pl-4 pr-12">
      {/* Close sits out of flow so the label row stays one line tall — in flow
          it stretched the row and left a dead gap above the heading. */}
      <IconButton
        label="Dismiss last invite"
        variant="ghost"
        size="sm"
        onClick={onDismiss}
        className="absolute right-1.5 top-1.5 h-9 min-h-0 w-9"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      </IconButton>

      <div className="flex items-start gap-2.5">
        <span aria-hidden="true" className="mt-0.5 shrink-0 text-ink">
          <PaperPlane size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <MonoLabel className="text-ink/60">
            saved slip{stamp ? ` · ${stamp}` : ""}
          </MonoLabel>
          <p className="mt-1 font-body text-[15px] font-semibold leading-tight text-ink">
            You already made an invite
          </p>
          <p className="mt-1 font-body text-xs leading-snug text-ink/70">
            Pick up where you left off instead of shooting four photos again.
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <Btn size="sm" variant="secondary" onClick={onUseLastInvite}>
              Use last invite
            </Btn>
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-11 px-1 font-mono text-[11px] font-bold uppercase tracking-[0.11em] text-ink/55 underline decoration-[1.5px] underline-offset-4 [@media(hover:hover)]:hover:text-ink"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </PaperPanel>
  );
}

export default function Landing({
  form,
  onChangeForm,
  onStart,
  lastInvite = null,
  onUseLastInvite,
}) {
  const [inviteDismissed, setInviteDismissed] = useState(false);
  const [touched, setTouched] = useState({ a: false, b: false });

  useEffect(() => {
    setInviteDismissed(false);
  }, [lastInvite]);

  const safeForm = form || {};
  const a = safeForm.a || { n: "", c: "" };
  const b = safeForm.b || { n: "", c: "" };
  const layout = safeForm.layout || DEFAULT_LAYOUT;
  const posePack = safeForm.posePack || POSE_PACKS[0].id;

  const patch = (next) => onChangeForm?.(next);
  const patchPartner = (who, key, value) => patch({ [who]: { ...(who === "a" ? a : b), [key]: value } });

  const nameA = (a.n || "").trim();
  const nameB = (b.n || "").trim();
  const nameAValid = nameA.length >= 1 && nameA.length <= LIMITS.nameMax;
  const nameBValid = nameB.length >= 1 && nameB.length <= LIMITS.nameMax;
  const canStart = nameAValid && nameBValid;


  return (
    <div className="w-full">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-7 px-4 pb-12 pt-6 sm:px-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start lg:gap-16 lg:px-8 lg:pb-16 lg:pt-8">
        {/* ============================================================ poster */}
        <div className="lg:sticky lg:top-8">
          {/* The pop lives on a wrapper: the Poster's own tilt is a static
              transform, and an animation fill would otherwise overwrite it. */}
          <div className="anim-pop motion-reduce:animate-none">
          <Poster
            className="overflow-visible px-5 pb-6 pt-5 sm:px-7 sm:pb-7 lg:px-7 lg:pb-8"
            tone="butter"
            tilt
          >
            {/* One oversized doodle, breaking the top-right corner. Kept inside
                the gutter on phones so it can never widen the page. */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-5 right-1 rotate-[14deg] text-pink drop-shadow-[3px_3px_0_#1E1E1E] sm:-right-7 sm:-top-7"
            >
              <Sparkle size={72} />
            </span>

            <div className="flex items-center justify-between gap-2 pr-6 sm:pr-0">
              <MonoLabel className="text-ink/55">long-distance photobooth</MonoLabel>
              <MonoLabel className="hidden text-ink/55 sm:block">long-distance</MonoLabel>
            </div>

            <h1 className="mt-3 font-display text-[clamp(2.6rem,9.5vw,4.6rem)] font-bold leading-[0.86] tracking-[-0.035em] text-ink">
              Two
              <span className="relative inline-block">
                <span aria-hidden="true" className="absolute inset-x-0 bottom-[0.06em] h-[0.26em] -rotate-1 bg-pink" />
                <span className="relative">Of</span>
              </span>
              Us
            </h1>

            <p className="mt-4 max-w-[34ch] font-body text-[15px] leading-[1.45] text-ink/80">
              Four shots each, one strip, zero shared rooms. Set up below, send the link, and let
              your person line up the ghost.
            </p>

            <div className="mt-5 flex items-center gap-2.5 border-t-[2px] border-dashed border-ink/30 pt-3">
              <CityPin size={17} className="text-blue" />
              <span className="hatch h-[3px] flex-1 text-ink/55" />
              <PaperPlane size={16} className="text-ink" />
              <span className="hatch h-[3px] flex-1 text-ink/55" />
              <CityPin size={17} className="text-pink" />
            </div>

            {/* Desktop-only running order — a printed contents list, not cards. */}
            <ol className="mt-6 hidden flex-col gap-0 lg:flex">
              {[
                ["01", "Set up", "Names, layout, pose pack."],
                ["02", "Send the link", "They open it, you appear as a ghost."],
                ["03", "Keep the strip", "Eight photos, one tall PNG."],
              ].map(([n, title, body], i) => (
                <li
                  key={n}
                  className={cx(
                    "flex items-baseline gap-3 py-2",
                    i > 0 && "border-t border-ink/15",
                  )}
                >
                  <span aria-hidden="true" className="w-5 shrink-0 font-mono text-[11px] font-bold tabular-nums text-ink/55">
                    {n}
                  </span>
                  <span className="w-[104px] shrink-0 font-body text-[13px] font-semibold leading-tight tracking-[-0.01em]">
                    {title}
                  </span>
                  <span className="min-w-0 flex-1 font-body text-[13px] leading-snug text-ink/65">{body}</span>
                </li>
              ))}
            </ol>
          </Poster>
          </div>
        </div>

        {/* ============================================================ document */}
        <div className="min-w-0">
          {lastInvite && !inviteDismissed ? (
            <LastInviteCard
              url={lastInvite}
              onUseLastInvite={onUseLastInvite}
              onDismiss={() => setInviteDismissed(true)}
            />
          ) : null}

          {/* ------------------------------------------------------ partners */}
          <section aria-labelledby="who-heading">
            <SectionHead id="who-heading" index="01" title="Who's in the booth?" note="step 1 / 3" />

            <PaperPanel ruled className="pl-[18px] sm:pl-5">
              <div className="grid grid-cols-1 gap-0 sm:grid-cols-2">
                {[
                  { who: "a", data: a, title: "You", Icon: Sparkle, cityPlaceholder: "Bandung", edge: false },
                  { who: "b", data: b, title: "Your person", Icon: PixelHeart, cityPlaceholder: "Jakarta", edge: true },
                ].map(({ who, data, title, Icon, cityPlaceholder, edge }) => {
                  const value = data.n || "";
                  const trimmed = value.trim();
                  const invalid = touched[who] && trimmed.length === 0;
                  return (
                    <div
                      key={who}
                      className={cx(
                        "flex flex-col gap-3 py-3.5 pr-3.5",
                        edge &&
                          "border-t-[2px] border-dashed border-ink/20 pt-3.5 sm:border-l-[2px] sm:border-t-0 sm:pl-4 sm:pt-3.5",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-1.5 font-display text-[15px] font-bold tracking-[-0.01em] text-ink">
                          <span aria-hidden="true" className="text-ink/70">
                            <Icon size={14} />
                          </span>
                          {title}
                        </h3>
                      </div>

                      <Field
                        id={`name-${who}`}
                        label="Name"
                        value={value}
                        onChange={(e) => patchPartner(who, "n", e.target.value)}
                        onBlur={() => setTouched((t) => ({ ...t, [who]: true }))}
                        maxLength={LIMITS.nameMax}
                        autoComplete="given-name"
                        placeholder={who === "a" ? "Nep" : "Je"}
                        required
                        error={invalid ? "Needed to label the strip" : ""}
                      />

                      <Field
                        id={`city-${who}`}
                        label="City"
                        value={data.c || ""}
                        onChange={(e) => patchPartner(who, "c", e.target.value)}
                        maxLength={LIMITS.cityMax}
                        autoComplete="address-level2"
                        placeholder={cityPlaceholder}
                      />
                    </div>
                  );
                })}
              </div>
            </PaperPanel>
          </section>

          {/* -------------------------------------------------------- layout */}
          <section aria-labelledby="layout-heading" className="mt-8">
            <SectionHead id="layout-heading" index="02" title="Pick a layout" note="step 2 / 3" />

            <div role="radiogroup" aria-labelledby="layout-heading" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {Object.keys(LAYOUTS || LAYOUT_META).map((id) => {
                const meta = LAYOUT_META[id] || { label: LAYOUTS[id]?.label || id, blurb: "", tone: "bg-cream" };
                const selected = layout === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => patch({ layout: id })}
                    className={cx(
                      "group relative flex items-stretch gap-0 overflow-hidden rounded-xl border-2 border-ink text-left transition-transform",
                      selected ? "bg-cream shadow-[3px_3px_0_#1E1E1E]" : "bg-cream/60",
                      "[@media(hover:hover)]:hover:bg-butter/30",
                      "active:translate-x-[1px] active:translate-y-[1px] active:shadow-none",
                    )}
                  >
                    {/* the thumbnail sits in its own printed gutter */}
                    <span
                      aria-hidden="true"
                      className={cx(
                        "grid shrink-0 place-items-center border-r-2 border-ink px-1.5 py-1",
                        meta.tone,
                      )}
                    >
                      <LayoutThumb kind={id} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-2.5 py-2">
                      <span className="flex items-center gap-1.5">
                        <span className="font-body text-sm font-bold leading-none tracking-[-0.015em]">{meta.label}</span>
                        {selected ? (
                          <span aria-hidden="true" className="text-ink">
                            <Star size={11} />
                          </span>
                        ) : null}
                      </span>
                      <span className="font-body text-[11px] leading-[1.35] text-ink/60">{meta.blurb}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* ----------------------------------------------------- pose pack */}
          <section aria-labelledby="pose-heading" className="mt-8">
            <SectionHead id="pose-heading" index="03" title="Pose pack" note="step 3 / 3" />
            <p className="mb-2.5 font-body text-xs leading-snug text-ink/55">
              Four cue cards, one per shot. Both of you see the same prompts.
            </p>

            <div role="radiogroup" aria-labelledby="pose-heading" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {(POSE_PACKS || []).map((pack) => {
                const selected = posePack === pack.id;
                const cues = pack.cues || [];
                return (
                  <button
                    key={pack.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => patch({ posePack: pack.id })}
                    className={cx(
                      "flex flex-col gap-1.5 rounded-[8px] border-2 border-ink p-2 text-left transition-colors",
                      selected
                        ? "bg-ink text-cream shadow-[3px_3px_0_#FF8FAB]"
                        : "bg-cream text-ink [@media(hover:hover)]:hover:bg-mint/40",
                      "active:translate-y-[1px]",
                    )}
                  >
                    <span className="flex items-start justify-between gap-1">
                      <span className="font-body text-[12px] font-bold leading-[1.1] tracking-[-0.01em]">
                        {pack.label}
                      </span>
                      {selected ? (
                        <span aria-hidden="true" className="mt-px text-butter">
                          <Star size={11} />
                        </span>
                      ) : null}
                    </span>
                    <ol className="flex flex-col gap-[3px]">
                      {cues.map((cue, i) => (
                        <li
                          key={i}
                          className={cx(
                            "flex gap-1.5 font-body text-[10.5px] leading-[1.3]",
                            selected ? "text-cream/75" : "text-ink/65",
                          )}
                        >
                          <span
                            className={cx(
                              "shrink-0 font-mono text-[11px] leading-[1.5]",
                              selected ? "text-cream/70" : "text-ink/55",
                            )}
                          >
                            {i + 1}
                          </span>
                          <span className="min-w-0">{cue}</span>
                        </li>
                      ))}
                    </ol>
                  </button>
                );
              })}
            </div>
          </section>

          {/* --------------------------------------------------------- start */}
          <div className="mt-6">
            <Btn
              size="lg"
              full
              onClick={canStart ? onStart : undefined}
              disabled={!canStart}
              icon={<CameraDoodle size={22} />}
              className="tracking-[-0.015em]"
            >
              {canStart ? "Start the photobooth" : "Add both names to start"}
            </Btn>
            <p
              className="mt-2 min-h-[1rem] font-mono text-[11px] leading-relaxed tracking-[0.03em] text-ink/50"
              aria-live="polite"
            >
              {canStart
                ? `you'll get a link to send to ${nameB || "your person"}.`
                : nameAValid
                  ? `still need ${nameBValid ? "something" : "your person's name"}.`
                  : "both names are needed to label the strip."}
            </p>
            <div className="mt-4 flex items-start gap-2 border-t-[2px] border-dashed border-ink/20 pt-3">
              <span aria-hidden="true" className="mt-1 shrink-0 text-ink/50">
                <PixelHeart size={12} />
              </span>
              <p className="font-body text-[11px] leading-relaxed text-ink/50">
                No account needed — your photos live at unguessable links. Anyone with the link can
                view them.
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-end gap-2">
            <Stamp rotate={-2} className="text-ink/55">
              4 shots each · 8 photos
            </Stamp>
          </div>
        </div>
      </div>
    </div>
  );
}
