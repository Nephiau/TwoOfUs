// The Konva board: four layers exactly as §8.1 requires.
//   1 background (paper, patterns, destination-out holes)  listening=false
//   2 photos (8 × <Group clip> → <KonvaImage>)             listening=false
//   3 chrome + stickers + caption                          interactive
//   4 empty guide layer (reserved for export-only marks)
// The stage is rendered at its display size and Konva owns the scale, so the
// exported pixel ratio stays screen-independent (Studio divides pixelRatio by
// the same scale). See the <Stage> comment below.
import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import {
  Group,
  Image as KonvaImage,
  Layer,
  Rect,
  Stage,
  Text,
} from "react-konva";
import { COLORS } from "../lib/constants.js";
import { getLayout, photosToSlotMap } from "./slots.js";
import { getTemplate } from "./templates/index.js";
import { StickerNode } from "./stickers.jsx";

const INK = COLORS.ink;

function useSlotImages(photos) {
  const urls = useMemo(() => photosToSlotMap(photos), [photos]);
  const key = urls
    .map((url) => {
      if (typeof url === "string") return url;
      if (url && (url.currentSrc || url.src)) return url.currentSrc || url.src;
      return url ? "element" : "";
    })
    .join("|");
  const [images, setImages] = useState(() => Array(8).fill(null));

  useEffect(() => {
    let cancelled = false;
    setImages(Array(8).fill(null));
    if (typeof window === "undefined") return undefined;

    urls.forEach((url, index) => {
      if (!url) return;
      if (url instanceof window.HTMLImageElement) {
        setImages((previous) => {
          const next = previous.slice();
          next[index] = url;
          return next;
        });
        return;
      }
      if (typeof url !== "string") return;

      const image = new window.Image();
      // Must be set before src: a late crossOrigin taints the export canvas.
      image.crossOrigin = "anonymous";
      image.onload = () => {
        if (cancelled) return;
        setImages((previous) => {
          if (previous[index] === image) return previous;
          const next = previous.slice();
          next[index] = image;
          return next;
        });
      };
      image.onerror = () => {
        // Leave the placeholder in place; Studio surfaces a retryable error.
      };
      image.src = url;
    });

    return () => {
      cancelled = true;
    };
    // `key` is a stable digest of the urls array.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return images;
}

function useFitScale(board, enabled) {
  const wrapRef = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const element = wrapRef.current;
    if (!element) return undefined;

    const measure = () => {
      const width = element.clientWidth;
      if (!width) return;
      setScale(enabled ? Math.min(1, width / board.boardW) : 1);
    };

    measure();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [board.boardW, enabled]);

  return { wrapRef, scale };
}

function captionFont(board, text) {
  const width = board.boardW * 0.56;
  const base = Math.min(board.footerH * 0.26, 44);
  if (!text) return base;
  const fitted = width / (text.length * 0.62);
  return Math.max(14, Math.min(base, fitted));
}

/**
 * Props (per docs/INTERFACES.md §7):
 *   layout        "strip" | "split"
 *   template      template id (or a registry entry)
 *   photos        { a: url[], b: url[] } — 4 each, slot-ready
 *   caption       string (already capped at 48)
 *   stickers      [{ uid, kind, x, y, size, rotation }]
 *   onStickerChange(nextStickers)
 *   sizeMode      "fit" (default) — CSS-fit to the container; "actual" = 1:1
 */
const Board = forwardRef(function Board(
  {
    layout,
    template,
    photos,
    caption,
    stickers = [],
    onStickerChange,
    sizeMode = "fit",
  },
  stageRef
) {
  const board = getLayout(layout);
  const slots = board.slots;
  const templateEntry =
    template && typeof template === "object"
      ? template
      : getTemplate(template);
  const theme = templateEntry.id === "starry" ? "dark" : "light";
  const images = useSlotImages(photos);
  const { wrapRef, scale } = useFitScale(board, sizeMode !== "actual");
  const [selected, setSelected] = useState(null);
  const loadedCount = images.filter(Boolean).length;

  const safeStickers = Array.isArray(stickers) ? stickers : [];

  // Select each newly added sticker so it can be nudged/removed from the
  // keyboard right after being added from the tray.
  const lastStickerUid = safeStickers.length
    ? safeStickers[safeStickers.length - 1].uid
    : null;
  useEffect(() => {
    if (lastStickerUid) setSelected(lastStickerUid);
  }, [lastStickerUid]);

  const moveSticker = (uid, x, y) => {
    if (!onStickerChange) return;
    const nextX = Math.min(Math.max(x, 30), board.boardW - 30);
    const nextY = Math.min(Math.max(y, 30), board.boardH - 30);
    onStickerChange(
      safeStickers.map((sticker) =>
        sticker.uid === uid ? { ...sticker, x: nextX, y: nextY } : sticker
      )
    );
  };

  const deleteSticker = (uid) => {
    setSelected((current) => (current === uid ? null : current));
    if (!onStickerChange) return;
    onStickerChange(safeStickers.filter((sticker) => sticker.uid !== uid));
  };

  // Dragging a sticker is driven by Board, not by <StickerNode> itself.
  //
  // The sticker's artwork lives in a `<Group listening={false}>`, so a Konva
  // node with no listening child has NO entry in the hit graph: pointerdown
  // never reaches the draggable Group and the drag can never start. Each
  // sticker therefore gets a transparent, listening hit rect that shares its
  // exact transform, wrapped in a draggable Group. The drag is committed once
  // on dragend (never per frame), so React state cannot fight the gesture.
  const dragRef = useRef(null);

  const handleStickerPress = (uid) => {
    dragRef.current = { uid, moved: false };
  };

  const handleStickerDragStart = (uid) => {
    if (!dragRef.current || dragRef.current.uid !== uid) {
      dragRef.current = { uid, moved: false };
    }
    setSelected(uid);
  };

  const handleStickerDragMove = (event) => {
    if (!dragRef.current) return;
    const node = event.target;
    if (Math.abs(node.x()) + Math.abs(node.y()) > 4) dragRef.current.moved = true;
  };

  const handleStickerDragEnd = (event, sticker) => {
    const node = event.target;
    const drag = dragRef.current;
    if (drag && drag.moved) {
      moveSticker(drag.uid, sticker.x + node.x(), sticker.y + node.y());
    }
    // The wrapper only carries the gesture delta; the node's real position
    // lives in state, so always snap the wrapper back to the origin.
    node.position({ x: 0, y: 0 });
  };

  const handleStickerTap = (sticker) => {
    // Konva cancels the click of a real drag; a surviving click on an unmoved
    // press is the delete gesture. `moved` is kept until the next press.
    const drag = dragRef.current;
    if (drag && drag.moved) return;
    deleteSticker(sticker.uid);
  };

  const handleKeyDown = (event) => {
    if (!selected || !onStickerChange) return;
    const sticker = safeStickers.find((item) => item.uid === selected);
    if (!sticker) return;

    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      deleteSticker(selected);
      return;
    }

    const step = event.shiftKey ? 10 : 2;
    const deltas = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const delta = deltas[event.key];
    if (!delta) return;
    event.preventDefault();
    moveSticker(selected, sticker.x + delta[0], sticker.y + delta[1]);
  };

  const text = (caption || "").slice(0, 48);
  const captionSize = captionFont(board, text);
  const captionWidth = board.boardW * 0.56;
  const captionTop =
    board.boardH - board.footerH + (board.footerH - captionSize) / 2;
  const summary = `${templateEntry.label} template, ${board.label}, ${
    loadedCount
  } of 8 photos, caption "${text || "none"}", ${safeStickers.length} sticker${
    safeStickers.length === 1 ? "" : "s"
  }.`;

  return (
    <div
      ref={wrapRef}
      role="application"
      tabIndex={0}
      aria-label="Photostrip canvas: drag a sticker to move it, press it without moving to remove it. Use arrow keys to nudge the selected sticker and Delete to remove it."
      onKeyDown={handleKeyDown}
      className="relative w-full outline-none focus-visible:ring-[3px] focus-visible:ring-ink focus-visible:ring-offset-2"
      data-stickers={JSON.stringify(
        safeStickers.map((sticker) => ({
          uid: sticker.uid,
          x: sticker.x,
          y: sticker.y,
        }))
      )}
      data-stage-scale={scale}
      style={{
        height: board.boardH * scale,
      }}
    >
      <div
        className="absolute left-0 top-0"
        style={{
          width: board.boardW * scale,
          height: board.boardH * scale,
          // Kraft backing sits behind the transparent punch-holes so they read
          // as real cut-outs; it belongs to the board, not to the column.
          backgroundColor: "#CBBE9F",
          // Let the page scroll vertically when the finger starts on the board.
          // A drag that begins on a sticker switches this to "none" (see
          // StickerNode.onDragStart) so the sticker wins that gesture.
          touchAction: "pan-y",
        }}
      >
        {/* Scale lives in Konva, not in a CSS transform: the stage is already
            laid out at its displayed size, so pointer coordinates, hit-testing
            and `toDataURL` all agree. Studio compensates the export pixelRatio
            by this same `scale` to keep the PNG at exactly 1800 px wide. */}
        <Stage
          width={board.boardW * scale}
          height={board.boardH * scale}
          scaleX={scale}
          scaleY={scale}
          style={{ touchAction: "pan-y" }}
          ref={stageRef}
        >
          {/* 1 — background + punched holes */}
          <Layer listening={false}>
            <templateEntry.Background
              layout={layout}
              board={board}
              slots={slots}
            />
          </Layer>

          {/* 2 — photos, each clipped to its slot rect */}
          <Layer listening={false}>
            {slots.map((slot, index) =>
              images[index] ? (
                <Group
                  key={`slot-${index}`}
                  clipX={slot.x}
                  clipY={slot.y}
                  clipWidth={slot.w}
                  clipHeight={slot.h}
                >
                  <KonvaImage
                    name="slot-image"
                    image={images[index]}
                    x={slot.x}
                    y={slot.y}
                    width={slot.w}
                    height={slot.h}
                  />
                </Group>
              ) : (
                <Group
                  key={`slot-${index}`}
                  clipX={slot.x}
                  clipY={slot.y}
                  clipWidth={slot.w}
                  clipHeight={slot.h}
                >
                  <Rect
                    x={slot.x}
                    y={slot.y}
                    width={slot.w}
                    height={slot.h}
                    fill="#E9E3D5"
                  />
                  <Text
                    x={slot.x}
                    y={slot.y + slot.h / 2 - 9}
                    width={slot.w}
                    align="center"
                    text={`0${(Math.floor(index / 2) % 4) + 1}`}
                    fontFamily="DM Mono, monospace"
                    fontStyle="bold"
                    fontSize={18}
                    fill="#B7AE97"
                  />
                </Group>
              )
            )}
          </Layer>

          {/* 3 — chrome, caption, stickers */}
          <Layer>
            <templateEntry.Chrome
              layout={layout}
              board={board}
              slots={slots}
            />
            {text ? (
              <Text
                x={(board.boardW - captionWidth) / 2}
                y={captionTop}
                width={captionWidth}
                align="center"
                text={text}
                fontFamily="Bricolage Grotesque, system-ui, sans-serif"
                fontStyle="bold"
                fontSize={captionSize}
                lineHeight={1.1}
                fill={theme === "dark" ? COLORS.cream : INK}
                listening={false}
              />
            ) : null}
            {safeStickers.map((sticker) => {
              const size = sticker.size || 60;
              const rotation = sticker.rotation || 0;
              return (
                // The wrapper owns the gesture; it starts at the origin and
                // only ever holds the drag delta.
                <Group
                  key={sticker.uid}
                  name="sticker-drag"
                  draggable
                  onMouseDown={() => handleStickerPress(sticker.uid)}
                  onTouchStart={() => handleStickerPress(sticker.uid)}
                  onDragStart={() => handleStickerDragStart(sticker.uid)}
                  onDragMove={handleStickerDragMove}
                  onDragEnd={(event) => handleStickerDragEnd(event, sticker)}
                  onClick={() => handleStickerTap(sticker)}
                  onTap={() => handleStickerTap(sticker)}
                >
                  {/* Invisible hit area: this is what makes the sticker a drag
                      target at all, since <StickerNode> draws only inert art. */}
                  <Rect
                    name="sticker-hit"
                    x={sticker.x}
                    y={sticker.y}
                    offsetX={size / 2}
                    offsetY={size / 2}
                    width={size}
                    height={size}
                    rotation={rotation}
                    fill="rgba(0,0,0,0)"
                  />
                  {/* <StickerNode> keeps its own draggable Group for the
                      standalone component, but Board owns this gesture: keep
                      it out of the hit graph so the two can never both drag. */}
                  <Group listening={false}>
                    <StickerNode
                      sticker={sticker}
                      selected={selected === sticker.uid}
                      onSelect={setSelected}
                      onMove={moveSticker}
                      onDelete={deleteSticker}
                    />
                  </Group>
                </Group>
              );
            })}
          </Layer>

          {/* 4 — visit-progress / export-only guide layer, empty by design */}
          <Layer listening={false} />
        </Stage>
      </div>
      <p className="sr-only">{summary}</p>
    </div>
  );
});

export default Board;
