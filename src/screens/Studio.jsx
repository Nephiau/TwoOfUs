// The studio screen: centred Konva board, template tray, sticker tray, caption
// overlay and a guarded high-resolution export.
import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import Board from "../studio/Board.jsx";
import { getLayout } from "../studio/slots.js";
import templates from "../studio/templates/index.js";
import {
  DEFAULT_TEMPLATE,
  LIMITS,
  POSE_PACKS,
} from "../lib/constants.js";
import CaptionEditor from "../components/CaptionEditor.jsx";
import StickerTray from "../components/StickerTray.jsx";

const CONFETTI_COLORS = ["#FF8FAB", "#FFE66D", "#8ECAE6", "#B8F2E6", "#FFFDF5"];

function nameOf(person) {
  if (!person) return "";
  if (typeof person === "string") return person;
  return person.n || "";
}

function defaultCaptionFor(names) {
  const a = nameOf(names && names.a);
  const b = nameOf(names && names.b);
  if (!a || !b) return "";
  const line = `${a} ✈ ${b}`;
  return line.length <= LIMITS.captionMax ? line : "";
}

function dataUrlToBlob(dataUrl) {
  if (typeof dataUrl !== "string") return null;
  const comma = dataUrl.indexOf(",");
  if (comma < 0) return null;
  const head = dataUrl.slice(0, comma);
  const body = dataUrl.slice(comma + 1);
  const mimeMatch = /data:([^;]+)/.exec(head);
  const mime = mimeMatch ? mimeMatch[1] : "image/png";

  if (!/;base64/i.test(head)) {
    return new Blob([decodeURIComponent(body)], { type: mime });
  }

  const binary = window.atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function exportErrorFor(error) {
  const name = error && error.name;
  const message = error && error.message ? String(error.message) : "";
  if (
    name === "SecurityError" ||
    /taint/i.test(message) ||
    /insecure/i.test(message)
  ) {
    return {
      code: "TAMPERED_CANVAS",
      message: "Images blocked by the browser",
      hint: "A photo was loaded without CORS permission. Reload the studio and try again.",
    };
  }
  return {
    code: "EXPORT_FAILED",
    message: "Couldn't build the image",
    hint: "Try exporting once more. If it keeps failing, reload the page.",
  };
}

function preferredReducedMotion() {
  try {
    return Boolean(
      window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  } catch {
    return false;
  }
}

/**
 * Props (docs/INTERFACES.md §7):
 * layout, template, photos {a:url[],b:url[]}, names {a,b}, posePack,
 * onTemplate(id), onExported({blob,url}), onBack()
 */
export default function Studio({
  layout,
  template,
  photos,
  names,
  posePack,
  onTemplate,
  onExported,
  onBack,
}) {
  const board = getLayout(layout);
  const stageRef = useRef(null);
  const canvasColRef = useRef(null);
  const stickerSeq = useRef(0);

  const [templateId, setTemplateId] = useState(template || DEFAULT_TEMPLATE);
  const [caption, setCaption] = useState(() => defaultCaptionFor(names));
  const [stickers, setStickers] = useState([]);
  const [captionEditing, setCaptionEditing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [photosReady, setPhotosReady] = useState(false);
  const [canvasScale, setCanvasScale] = useState(1);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (template && template !== templateId) setTemplateId(template);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template]);

  // Confetti on entry, unless the user prefers reduced motion.
  useEffect(() => {
    if (preferredReducedMotion()) return;
    try {
      confetti({
        particleCount: 90,
        spread: 70,
        startVelocity: 34,
        gravity: 0.9,
        ticks: 150,
        origin: { x: 0.5, y: 0.62 },
        colors: CONFETTI_COLORS,
        disableForReducedMotion: true,
      });
    } catch {
      // Confetti is decoration; never let it break the studio.
    }
  }, []);

  // Track the rendered size so the caption textarea lines up with the board, and
  // on desktop cap the scale by viewport height so the whole strip is visible.
  useEffect(() => {
    const element = canvasColRef.current;
    if (!element) return undefined;
    const measure = () => {
      const width = element.clientWidth;
      if (!width) return;
      let scale = Math.min(1, width / board.boardW);
      if (typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches) {
        const available = Math.max(320, window.innerHeight - 190);
        scale = Math.min(scale, available / board.boardH);
      }
      setCanvasScale(scale);
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [board.boardW, board.boardH]);

  // Enable Export only once all eight decoded images are on the canvas.
  useEffect(() => {
    let cancelled = false;
    const check = () => {
      const stage = stageRef.current;
      if (!stage) return;
      // Board renders a named image node only once a photo has decoded.
      const loaded = stage.find(".slot-image").length;
      if (!cancelled && loaded >= 8) setPhotosReady(true);
    };
    check();
    const interval = setInterval(check, 250);
    const fallback = setTimeout(() => {
      if (!cancelled) setPhotosReady(true);
    }, 7000);
    return () => {
      cancelled = true;
      clearInterval(interval);
      clearTimeout(fallback);
    };
  }, [layout, photos]);

  const chooseTemplate = (id) => {
    setTemplateId(id);
    if (onTemplate) onTemplate(id);
  };

  const addSticker = (kind) => {
    stickerSeq.current += 1;
    const safeWidth = board.boardW - 120;
    const safeHeight = board.boardH - board.headerH - board.footerH - 80;
    const sticker = {
      uid: `st-${Date.now()}-${stickerSeq.current}`,
      kind,
      x: Math.round(60 + Math.random() * safeWidth),
      y: Math.round(
        board.headerH + 40 + Math.random() * Math.max(40, safeHeight)
      ),
      size: 64,
      rotation: Math.round((Math.random() - 0.5) * 18),
    };
    setStickers((previous) => [...previous, sticker]);
  };

  const handleExport = async () => {
    const stage = stageRef.current;
    if (!stage || exporting) return;

    setError(null);
    setExporting(true);
    setCaptionEditing(false);

    const stageGuides = stage.find(".selection-guides");
    stageGuides.forEach((node) => node.hide());
    stage.batchDraw();

    try {
      // Let React commit the hidden caption/selection state before drawing.
      await new Promise((resolve) => {
        window.requestAnimationFrame(() =>
          window.requestAnimationFrame(resolve)
        );
      });

      let dataUrl;
      try {
        // The board is laid out at `scale` and Konva owns that transform, so the
        // export must divide by the same scale to stay 1800 px wide. Derive it
        // from the live stage width (Konva floors bitmaps) and nudge by an ulp
        // so floor() can never shave a pixel off at fractional scales.
        const exportRatio =
          stage.width() > 0
            ? ((2 * board.boardW) / stage.width()) * (1 + 1e-12)
            : 2;
        dataUrl = stage.toDataURL({
          pixelRatio: exportRatio,
          mimeType: "image/png",
        });
      } catch (caught) {
        throw caught;
      }

      const blob = dataUrlToBlob(dataUrl);
      if (!blob || blob.size === 0) {
        const empty = new Error("Empty export");
        empty.code = "EXPORT_FAILED";
        throw empty;
      }

      const url = URL.createObjectURL(blob);
      if (onExported) onExported({ blob, url });
    } catch (caught) {
      setError(exportErrorFor(caught));
    } finally {
      setExporting(false);
      try {
        stage.find(".selection-guides").forEach((node) => node.show());
        stage.batchDraw();
      } catch {
        // Stage may have unmounted after onExported; nothing to restore.
      }
    }
  };

  const poseLabel = posePack
    ? (POSE_PACKS.find((pack) => pack.id === posePack) || {}).label || "Pose pack"
    : "";

  const activeTemplate = templates.find((entry) => entry.id === templateId) || templates[0];

  return (
    <div className="min-h-dvh bg-cream px-4 pb-12 pt-5 text-ink sm:px-6">
      <div className="mx-auto w-full max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] rounded-[14px] border-2 border-ink bg-cream px-4 py-2 text-sm font-semibold shadow-[3px_3px_0_#1E1E1E] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            ← Back
          </button>
          <div className="text-center">
            <h1 className="font-display text-2xl font-bold leading-tight sm:text-3xl">
              The Studio
            </h1>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.15em] text-ink/60">
              {board.label} · 8 photos · {activeTemplate.label}
            </p>
          </div>
          <span className="rounded-full border-2 border-ink px-3 py-1 font-mono text-[11px] uppercase tracking-widest">
            {poseLabel || "Pose pack"}
          </span>
        </header>

        <div className="mt-6 grid gap-7 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)] lg:items-start">
          <div className="min-w-0">
            <div
              ref={canvasColRef}
              className="studio-board relative mx-auto w-full max-w-[460px] lg:max-w-none"
              style={{ "--board-ar": board.boardW / board.boardH }}
            >
              <Board
                ref={stageRef}
                layout={layout}
                template={templateId}
                photos={photos}
                caption={captionEditing ? "" : caption}
                stickers={stickers}
                onStickerChange={setStickers}
              />
              <CaptionEditor
                board={board}
                scale={canvasScale}
                caption={caption}
                onChange={setCaption}
                maxLength={LIMITS.captionMax}
                hidden={exporting}
                disabled={exporting}
                onEditingChange={setCaptionEditing}
              />
            </div>
            <p className="mx-auto mt-3 max-w-[460px] text-center text-xs leading-snug text-ink/65">
              Tap the caption on the strip to edit it ({caption.length}/
              {LIMITS.captionMax}). Drag a sticker with a finger or mouse; press
              it without moving to remove it.
            </p>
          </div>

          <aside className="min-w-0 space-y-6">
            <section aria-labelledby="template-tray-title">
              <div className="mb-2 flex items-baseline justify-between gap-3">
                <h2
                  id="template-tray-title"
                  className="font-display text-lg font-bold"
                >
                  Templates
                </h2>
                <span className="font-mono text-[11px] uppercase tracking-widest text-ink/60">
                  {templates.length} looks
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {templates.map((entry) => {
                  const active = entry.id === templateId;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => chooseTemplate(entry.id)}
                      aria-pressed={active}
                      className={`min-h-[52px] rounded-[14px] border-2 border-ink px-2 py-2 text-xs font-semibold leading-tight shadow-[3px_3px_0_#1E1E1E] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${
                        active
                          ? "bg-ink text-cream shadow-none"
                          : "bg-cream text-ink hover:bg-butter/40"
                      }`}
                    >
                      {entry.label}
                    </button>
                  );
                })}
              </div>
            </section>

            <StickerTray
              onAdd={addSticker}
              disabled={exporting}
              count={stickers.length}
            />

            <section
              aria-labelledby="export-title"
              className="rounded-[18px] border-2 border-ink bg-cream p-4 shadow-[3px_3px_0_#1E1E1E]"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="export-title" className="font-display text-lg font-bold">
                  Export
                </h2>
                <span className="font-mono text-[11px] uppercase tracking-widest text-ink/60">
                  PNG @2×
                </span>
              </div>
              <p className="mt-1 text-xs leading-snug text-ink/70">
                {board.boardW * 2} × {board.boardH * 2} px. Stickers, caption and
                all eight photos are baked in.
              </p>

              {error ? (
                <div
                  role="alert"
                  className="mt-3 rounded-[14px] border-2 border-ink bg-pink/25 p-3"
                >
                  <p className="font-body text-sm font-bold">{error.message}</p>
                  <p className="mt-1 text-xs leading-snug text-ink/75">
                    {error.hint}
                  </p>
                  <button
                    type="button"
                    onClick={handleExport}
                    className="mt-2 min-h-[40px] rounded-lg border-2 border-ink bg-cream px-3 py-1.5 text-xs font-bold shadow-[2px_2px_0_#1E1E1E] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                  >
                    Try again
                  </button>
                </div>
              ) : null}

              <button
                type="button"
                onClick={handleExport}
                disabled={exporting || !photosReady}
                className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border-2 border-ink bg-pink px-5 py-3 font-body text-base font-bold shadow-[3px_3px_0_#1E1E1E] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-wait disabled:opacity-60"
              >
                {exporting ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin rounded-full border-2 border-ink border-t-transparent"
                    />
                    Building PNG…
                  </>
                ) : photosReady ? (
                  "Export PNG"
                ) : (
                  "Loading photos…"
                )}
              </button>
              <p aria-live="polite" className="sr-only">
                {exporting
                  ? "Building the PNG export"
                  : error
                  ? `${error.message}. ${error.hint}`
                  : photosReady
                  ? "Ready to export"
                  : "Loading photos"}
              </p>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
