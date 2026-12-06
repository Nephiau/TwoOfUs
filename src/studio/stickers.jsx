// Sticker catalogue + the draggable Konva node used by <Board>.
// Everything is drawn with Konva primitives: no emoji, no image assets, so the
// export canvas can never be tainted by a sticker.
import { useRef } from "react";
import { Circle, Ellipse, Group, Line, Path, Rect, Star } from "react-konva";
import { COLORS } from "../lib/constants.js";

const INK = COLORS.ink;
// 3 px at the 48 px nominal size, scaling with the sticker; the lower bound
// keeps the outline readable on the 36 px tray glyph, the cap stops huge
// stickers (72 px+) from turning into blobs.
const strokeFor = (size) => Math.min(4.6, Math.max(2, size * 0.0625));

function heartPath(size) {
  return [
    `M ${size * 0.5} ${size * 0.9}`,
    `C ${size * 0.1} ${size * 0.62} ${size * 0.06} ${size * 0.34} ${size * 0.24} ${size * 0.22}`,
    `C ${size * 0.36} ${size * 0.13} ${size * 0.47} ${size * 0.17} ${size * 0.5} ${size * 0.27}`,
    `C ${size * 0.53} ${size * 0.17} ${size * 0.64} ${size * 0.13} ${size * 0.76} ${size * 0.22}`,
    `C ${size * 0.94} ${size * 0.34} ${size * 0.9} ${size * 0.62} ${size * 0.5} ${size * 0.9} Z`,
  ].join(" ");
}

function sparklePath(size, cx = 0.5, cy = 0.5, r = 0.46) {
  const sx = size * cx;
  const sy = size * cy;
  const rr = size * r;
  const inner = rr * 0.32;
  return [
    `M ${sx} ${sy - rr}`,
    `L ${sx + inner} ${sy - inner}`,
    `L ${sx + rr} ${sy}`,
    `L ${sx + inner} ${sy + inner}`,
    `L ${sx} ${sy + rr}`,
    `L ${sx - inner} ${sy + inner}`,
    `L ${sx - rr} ${sy}`,
    `L ${sx - inner} ${sy - inner}`,
    "Z",
  ].join(" ");
}

function trianglePoints(a, b, c) {
  return [a[0], a[1], b[0], b[1], c[0], c[1]];
}

export const STICKERS = [
  {
    id: "heart",
    label: "Heart",
    render(size) {
      const sw = strokeFor(size);
      return [
        <Path
          key="heart"
          data={heartPath(size)}
          fill={COLORS.pink}
          stroke={INK}
          strokeWidth={sw}
          lineJoin="round"
        />,
        <Circle
          key="shine"
          x={size * 0.33}
          y={size * 0.35}
          radius={size * 0.06}
          fill="#FFFFFF"
          opacity={0.75}
          listening={false}
        />,
      ];
    },
  },
  {
    id: "sparkle",
    label: "Sparkle",
    render(size) {
      const sw = strokeFor(size);
      return [
        <Path
          key="main"
          data={sparklePath(size, 0.5, 0.5, 0.46)}
          fill={COLORS.butter}
          stroke={INK}
          strokeWidth={sw}
          lineJoin="round"
        />,
        <Path
          key="tiny"
          data={sparklePath(size * 0.28, 0.5, 0.5, 0.46)}
          x={size * 0.71}
          y={size * 0.08}
          fill={COLORS.sky}
          stroke={INK}
          strokeWidth={sw * 0.8}
          lineJoin="round"
        />,
      ];
    },
  },
  {
    id: "arrow",
    label: "Arrow",
    render(size) {
      const sw = Math.max(3, size * 0.09);
      return [
        <Line
          key="shaft"
          points={[size * 0.12, size * 0.8, size * 0.82, size * 0.26]}
          stroke={INK}
          strokeWidth={sw}
          lineCap="round"
          lineJoin="round"
        />,
        <Line
          key="head-a"
          points={[size * 0.82, size * 0.26, size * 0.58, size * 0.22]}
          stroke={INK}
          strokeWidth={sw}
          lineCap="round"
          lineJoin="round"
        />,
        <Line
          key="head-b"
          points={[size * 0.82, size * 0.26, size * 0.74, size * 0.5]}
          stroke={INK}
          strokeWidth={sw}
          lineCap="round"
          lineJoin="round"
        />,
        <Circle
          key="tail"
          x={size * 0.14}
          y={size * 0.82}
          radius={size * 0.09}
          fill={COLORS.red}
          stroke={INK}
          strokeWidth={sw * 0.6}
        />,
      ];
    },
  },
  {
    id: "frog",
    label: "Frog",
    render(size) {
      const sw = strokeFor(size);
      const ink = INK;
      return [
        <Circle
          key="face"
          x={size * 0.5}
          y={size * 0.58}
          radius={size * 0.33}
          fill={COLORS.mint}
          stroke={ink}
          strokeWidth={sw}
        />,
        <Circle
          key="eye-l"
          x={size * 0.33}
          y={size * 0.28}
          radius={size * 0.14}
          fill="#FFFFFF"
          stroke={ink}
          strokeWidth={sw * 0.8}
        />,
        <Circle
          key="eye-r"
          x={size * 0.67}
          y={size * 0.28}
          radius={size * 0.14}
          fill="#FFFFFF"
          stroke={ink}
          strokeWidth={sw * 0.8}
        />,
        <Circle
          key="pupil-l"
          x={size * 0.35}
          y={size * 0.29}
          radius={size * 0.05}
          fill={ink}
        />,
        <Circle
          key="pupil-r"
          x={size * 0.65}
          y={size * 0.29}
          radius={size * 0.05}
          fill={ink}
        />,
        <Path
          key="smile"
          data={`M ${size * 0.34} ${size * 0.62} Q ${size * 0.5} ${
            size * 0.78
          } ${size * 0.66} ${size * 0.62}`}
          stroke={ink}
          strokeWidth={sw}
          lineCap="round"
          fill={undefined}
        />,
        <Circle
          key="blush-l"
          x={size * 0.23}
          y={size * 0.62}
          radius={size * 0.05}
          fill={COLORS.pink}
          opacity={0.75}
        />,
        <Circle
          key="blush-r"
          x={size * 0.77}
          y={size * 0.62}
          radius={size * 0.05}
          fill={COLORS.pink}
          opacity={0.75}
        />,
      ];
    },
  },
  {
    id: "cat",
    label: "Cat",
    render(size) {
      const sw = strokeFor(size);
      return [
        <Line
          key="ear-l"
          points={trianglePoints(
            [size * 0.25, size * 0.48],
            [size * 0.29, size * 0.14],
            [size * 0.49, size * 0.34]
          )}
          closed
          fill={COLORS.butter}
          stroke={INK}
          strokeWidth={sw}
          lineJoin="round"
        />,
        <Line
          key="ear-r"
          points={trianglePoints(
            [size * 0.75, size * 0.48],
            [size * 0.71, size * 0.14],
            [size * 0.51, size * 0.34]
          )}
          closed
          fill={COLORS.butter}
          stroke={INK}
          strokeWidth={sw}
          lineJoin="round"
        />,
        <Circle
          key="head"
          x={size * 0.5}
          y={size * 0.6}
          radius={size * 0.32}
          fill={COLORS.butter}
          stroke={INK}
          strokeWidth={sw}
        />,
        <Circle
          key="eye-l"
          x={size * 0.39}
          y={size * 0.56}
          radius={size * 0.038}
          fill={INK}
        />,
        <Circle
          key="eye-r"
          x={size * 0.61}
          y={size * 0.56}
          radius={size * 0.038}
          fill={INK}
        />,
        <Path
          key="nose"
          data={`M ${size * 0.5} ${size * 0.66} l ${size * 0.05} ${
            size * 0.05
          } l ${-size * 0.1} 0 Z`}
          fill={COLORS.red}
          stroke={INK}
          strokeWidth={sw * 0.6}
          lineJoin="round"
        />,
        <Path
          key="mouth"
          data={`M ${size * 0.5} ${size * 0.71} q ${size * 0.05} ${
            size * 0.07
          } ${size * 0.1} 0 M ${size * 0.5} ${size * 0.71} q ${-size * 0.05} ${
            size * 0.07
          } ${-size * 0.1} 0`}
          stroke={INK}
          strokeWidth={sw * 0.7}
          lineCap="round"
        />,
        <Line
          key="whisker-l1"
          points={[size * 0.24, size * 0.63, size * 0.06, size * 0.58]}
          stroke={INK}
          strokeWidth={sw * 0.6}
          lineCap="round"
        />,
        <Line
          key="whisker-l2"
          points={[size * 0.24, size * 0.69, size * 0.06, size * 0.74]}
          stroke={INK}
          strokeWidth={sw * 0.6}
          lineCap="round"
        />,
        <Line
          key="whisker-r1"
          points={[size * 0.76, size * 0.63, size * 0.94, size * 0.58]}
          stroke={INK}
          strokeWidth={sw * 0.6}
          lineCap="round"
        />,
        <Line
          key="whisker-r2"
          points={[size * 0.76, size * 0.69, size * 0.94, size * 0.74]}
          stroke={INK}
          strokeWidth={sw * 0.6}
          lineCap="round"
        />,
      ];
    },
  },
  {
    id: "bubble",
    label: "Speech bubble",
    render(size) {
      const sw = strokeFor(size);
      return [
        <Path
          key="tail"
          data={`M ${size * 0.3} ${size * 0.5} L ${size * 0.22} ${
            size * 0.86
          } L ${size * 0.52} ${size * 0.56} Z`}
          fill={COLORS.cream}
          stroke={INK}
          strokeWidth={sw}
          lineJoin="round"
        />,
        <Rect
          key="body"
          x={size * 0.08}
          y={size * 0.12}
          width={size * 0.84}
          height={size * 0.48}
          cornerRadius={size * 0.16}
          fill={COLORS.cream}
          stroke={INK}
          strokeWidth={sw}
        />,
        <Circle
          key="dot1"
          x={size * 0.31}
          y={size * 0.37}
          radius={size * 0.04}
          fill={INK}
        />,
        <Circle
          key="dot2"
          x={size * 0.5}
          y={size * 0.37}
          radius={size * 0.04}
          fill={INK}
        />,
        <Circle
          key="dot3"
          x={size * 0.69}
          y={size * 0.37}
          radius={size * 0.04}
          fill={INK}
        />,
      ];
    },
  },
  {
    id: "star",
    label: "Star",
    render(size) {
      const sw = strokeFor(size);
      return [
        <Star
          key="star"
          x={size * 0.5}
          y={size * 0.53}
          numPoints={5}
          innerRadius={size * 0.19}
          outerRadius={size * 0.43}
          fill={COLORS.butter}
          stroke={INK}
          strokeWidth={sw}
          lineJoin="round"
        />,
        <Circle
          key="tip"
          x={size * 0.84}
          y={size * 0.16}
          radius={size * 0.05}
          fill={COLORS.sky}
          stroke={INK}
          strokeWidth={sw * 0.6}
        />,
      ];
    },
  },
  {
    id: "paw",
    label: "Paw",
    render(size) {
      const sw = strokeFor(size);
      const pad = (key, x, y, rx, ry) => (
        <Ellipse
          key={key}
          x={x}
          y={y}
          radiusX={rx}
          radiusY={ry}
          fill={COLORS.pink}
          stroke={INK}
          strokeWidth={sw}
        />
      );
      return [
        pad("paw", size * 0.5, size * 0.66, size * 0.27, size * 0.22),
        pad("toe-1", size * 0.24, size * 0.35, size * 0.09, size * 0.12),
        pad("toe-2", size * 0.43, size * 0.25, size * 0.09, size * 0.12),
        pad("toe-3", size * 0.57, size * 0.25, size * 0.09, size * 0.12),
        pad("toe-4", size * 0.76, size * 0.35, size * 0.09, size * 0.12),
      ];
    },
  },
  {
    id: "cloud",
    label: "Cloud",
    render(size) {
      const sw = strokeFor(size);
      // A single silhouette path keeps the bumps from showing seams at 36px.
      const d = [
        `M ${size * 0.19} ${size * 0.79}`,
        `C ${size * 0.07} ${size * 0.79} ${size * 0.05} ${size * 0.6} ${
          size * 0.17
        } ${size * 0.54}`,
        `C ${size * 0.17} ${size * 0.34} ${size * 0.37} ${size * 0.24} ${
          size * 0.49
        } ${size * 0.37}`,
        `C ${size * 0.58} ${size * 0.2} ${size * 0.81} ${size * 0.27} ${
          size * 0.8
        } ${size * 0.47}`,
        `C ${size * 0.93} ${size * 0.51} ${size * 0.92} ${size * 0.79} ${
          size * 0.81
        } ${size * 0.79}`,
        "Z",
      ].join(" ");
      return [
        <Path
          key="cloud"
          data={d}
          fill={COLORS.sky}
          stroke={INK}
          strokeWidth={sw}
          lineJoin="round"
          lineCap="round"
        />,
      ];
    },
  },
  {
    id: "flower",
    label: "Flower",
    render(size) {
      const sw = strokeFor(size);
      const cx = size * 0.5;
      const cy = size * 0.5;
      const ring = size * 0.225;
      const petals = [0, 72, 144, 216, 288].map((degrees, index) => {
        const angle = ((degrees - 90) * Math.PI) / 180;
        return (
          <Ellipse
            key={`petal-${index}`}
            x={cx + Math.cos(angle) * ring}
            y={cy + Math.sin(angle) * ring}
            radiusX={size * 0.125}
            radiusY={size * 0.19}
            rotation={degrees}
            fill={COLORS.pink}
            stroke={INK}
            strokeWidth={sw}
          />
        );
      });
      return [
        ...petals,
        <Circle
          key="core"
          x={cx}
          y={cy}
          radius={size * 0.13}
          fill={COLORS.butter}
          stroke={INK}
          strokeWidth={sw}
        />,
      ];
    },
  },
  {
    id: "cherry",
    label: "Cherries",
    render(size) {
      const sw = strokeFor(size);
      const shine = (key, x, y) => (
        <Circle
          key={key}
          x={x}
          y={y}
          radius={size * 0.045}
          fill="#FFFFFF"
          opacity={0.75}
          listening={false}
        />
      );
      return [
        <Line
          key="stem-l"
          points={[size * 0.3, size * 0.56, size * 0.5, size * 0.22]}
          stroke={INK}
          strokeWidth={sw}
          lineCap="round"
          lineJoin="round"
        />,
        <Line
          key="stem-r"
          points={[size * 0.68, size * 0.58, size * 0.53, size * 0.22]}
          stroke={INK}
          strokeWidth={sw}
          lineCap="round"
          lineJoin="round"
        />,
        <Ellipse
          key="leaf"
          x={size * 0.66}
          y={size * 0.2}
          radiusX={size * 0.15}
          radiusY={size * 0.075}
          rotation={-24}
          fill={COLORS.mint}
          stroke={INK}
          strokeWidth={sw * 0.8}
        />,
        <Circle
          key="fruit-l"
          x={size * 0.3}
          y={size * 0.7}
          radius={size * 0.17}
          fill={COLORS.red}
          stroke={INK}
          strokeWidth={sw}
        />,
        <Circle
          key="fruit-r"
          x={size * 0.68}
          y={size * 0.72}
          radius={size * 0.17}
          fill={COLORS.red}
          stroke={INK}
          strokeWidth={sw}
        />,
        shine("shine-l", size * 0.25, size * 0.64),
        shine("shine-r", size * 0.63, size * 0.66),
      ];
    },
  },
  {
    id: "coffee",
    label: "Coffee",
    render(size) {
      const sw = strokeFor(size);
      const steam = (key, x) => (
        <Path
          key={key}
          data={[
            `M ${size * x} ${size * 0.28}`,
            `C ${size * (x - 0.04)} ${size * 0.22} ${size * (x + 0.04)} ${
              size * 0.18
            } ${size * x} ${size * 0.11}`,
          ].join(" ")}
          stroke={INK}
          strokeWidth={sw * 0.8}
          lineCap="round"
          lineJoin="round"
        />
      );
      return [
        <Path
          key="cup"
          data={[
            `M ${size * 0.18} ${size * 0.4}`,
            `L ${size * 0.23} ${size * 0.78}`,
            `Q ${size * 0.23} ${size * 0.82} ${size * 0.28} ${size * 0.82}`,
            `L ${size * 0.55} ${size * 0.82}`,
            `Q ${size * 0.6} ${size * 0.82} ${size * 0.6} ${size * 0.78}`,
            `L ${size * 0.62} ${size * 0.4}`,
            "Z",
          ].join(" ")}
          fill={COLORS.cream}
          stroke={INK}
          strokeWidth={sw}
          lineJoin="round"
        />,
        <Path
          key="handle"
          data={[
            `M ${size * 0.62} ${size * 0.47}`,
            `C ${size * 0.78} ${size * 0.44} ${size * 0.79} ${size * 0.66} ${
              size * 0.59
            } ${size * 0.66}`,
          ].join(" ")}
          stroke={INK}
          strokeWidth={sw}
          lineCap="round"
          lineJoin="round"
        />,
        <Ellipse
          key="brew"
          x={size * 0.4}
          y={size * 0.4}
          radiusX={size * 0.22}
          radiusY={size * 0.055}
          fill={COLORS.butter}
          stroke={INK}
          strokeWidth={sw * 0.85}
        />,
        steam("steam-l", 0.3),
        steam("steam-r", 0.48),
        <Circle
          key="mark"
          x={size * 0.4}
          y={size * 0.6}
          radius={size * 0.055}
          fill={COLORS.pink}
          stroke={INK}
          strokeWidth={sw * 0.7}
        />,
      ];
    },
  },
  {
    id: "camera",
    label: "Camera",
    render(size) {
      const sw = strokeFor(size);
      return [
        <Rect
          key="flash"
          x={size * 0.67}
          y={size * 0.2}
          width={size * 0.18}
          height={size * 0.1}
          cornerRadius={size * 0.03}
          fill={COLORS.butter}
          stroke={INK}
          strokeWidth={sw * 0.8}
        />,
        <Rect
          key="body"
          x={size * 0.08}
          y={size * 0.3}
          width={size * 0.84}
          height={size * 0.48}
          cornerRadius={size * 0.1}
          fill={COLORS.cream}
          stroke={INK}
          strokeWidth={sw}
        />,
        <Circle
          key="lens"
          x={size * 0.48}
          y={size * 0.54}
          radius={size * 0.19}
          fill={COLORS.sky}
          stroke={INK}
          strokeWidth={sw}
        />,
        <Circle
          key="aperture"
          x={size * 0.48}
          y={size * 0.54}
          radius={size * 0.09}
          fill={COLORS.navy}
        />,
        <Circle
          key="glint"
          x={size * 0.43}
          y={size * 0.49}
          radius={size * 0.032}
          fill="#FFFFFF"
          opacity={0.8}
          listening={false}
        />,
        <Circle
          key="shutter"
          x={size * 0.79}
          y={size * 0.41}
          radius={size * 0.045}
          fill={COLORS.red}
        />,
      ];
    },
  },
  {
    id: "lightning",
    label: "Lightning",
    render(size) {
      const sw = strokeFor(size);
      const d = [
        `M ${size * 0.62} ${size * 0.06}`,
        `L ${size * 0.24} ${size * 0.54}`,
        `L ${size * 0.45} ${size * 0.54}`,
        `L ${size * 0.34} ${size * 0.94}`,
        `L ${size * 0.78} ${size * 0.42}`,
        `L ${size * 0.55} ${size * 0.42}`,
        "Z",
      ].join(" ");
      return [
        <Path
          key="bolt"
          data={d}
          fill={COLORS.butter}
          stroke={INK}
          strokeWidth={sw}
          lineJoin="round"
          lineCap="round"
        />,
      ];
    },
  },
  {
    id: "rainbow",
    label: "Rainbow",
    render(size) {
      const sw = strokeFor(size);
      const cx = size * 0.5;
      const cy = size * 0.725;
      // Each band is a filled half-ring, so bands share one inked seam and the
      // silhouette stays inside the sticker box at any size.
      const band = (outer, inner) =>
        [
          `M ${cx - size * outer} ${cy}`,
          `A ${size * outer} ${size * outer} 0 0 1 ${cx + size * outer} ${cy}`,
          `L ${cx + size * inner} ${cy}`,
          `A ${size * inner} ${size * inner} 0 0 0 ${cx - size * inner} ${cy}`,
          "Z",
        ].join(" ");
      const bands = [
        { key: "red", outer: 0.46, inner: 0.313, fill: COLORS.red },
        { key: "butter", outer: 0.313, inner: 0.166, fill: COLORS.butter },
        { key: "sky", outer: 0.166, inner: 0.02, fill: COLORS.sky },
      ];
      return bands.map((entry) => (
        <Path
          key={entry.key}
          data={band(entry.outer, entry.inner)}
          fill={entry.fill}
          stroke={INK}
          strokeWidth={sw}
          lineJoin="round"
          lineCap="round"
        />
      ));
    },
  },
  {
    id: "envelope",
    label: "Envelope",
    render(size) {
      const sw = strokeFor(size);
      return [
        <Rect
          key="body"
          x={size * 0.09}
          y={size * 0.2}
          width={size * 0.82}
          height={size * 0.58}
          cornerRadius={size * 0.06}
          fill={COLORS.cream}
          stroke={INK}
          strokeWidth={sw}
        />,
        <Path
          key="flap"
          data={`M ${size * 0.11} ${size * 0.24} L ${size * 0.5} ${
            size * 0.54
          } L ${size * 0.89} ${size * 0.24}`}
          stroke={INK}
          strokeWidth={sw}
          lineJoin="round"
          lineCap="round"
        />,
        <Circle
          key="seal"
          x={size * 0.5}
          y={size * 0.6}
          radius={size * 0.065}
          fill={COLORS.butter}
          stroke={INK}
          strokeWidth={sw * 0.7}
        />,
      ];
    },
  },
];

const STICKER_BY_ID = new Map(STICKERS.map((s) => [s.id, s]));

export function getSticker(id) {
  return STICKER_BY_ID.get(id) || STICKERS[0];
}

/**
 * One draggable, tap-to-delete sticker on the board.
 * Props:
 *   sticker   { uid, kind, x, y, size, rotation }  (x/y are the sticker centre)
 *   selected  boolean
 *   onSelect(uid) / onMove(uid, x, y) / onDelete(uid)
 */
export function StickerNode({
  sticker,
  selected = false,
  onSelect,
  onMove,
  onDelete,
}) {
  const movedRef = useRef(false);
  const definition = getSticker(sticker.kind);
  const size = sticker.size || 60;
  const rotation = sticker.rotation || 0;

  // Konva cancels the click/tap for a node once a drag starts, so this only
  // fires for a press that never moved.
  const handleTap = () => {
    if (!movedRef.current && onDelete) onDelete(sticker.uid);
  };

  return (
    <Group
      name="sticker"
      x={sticker.x}
      y={sticker.y}
      rotation={rotation}
      offsetX={size / 2}
      offsetY={size / 2}
      draggable
      onDragStart={(event) => {
        movedRef.current = false;
        // The board allows vertical page panning so the studio can be scrolled
        // from the photo. Once a drag actually starts on a sticker, take the
        // gesture away from the browser for its duration.
        try {
          const stage = event.target.getStage();
          const container = stage && stage.container();
          if (container) container.style.touchAction = "none";
        } catch {
          /* no stage (SSR/tests) — nothing to lock */
        }
        if (onSelect) onSelect(sticker.uid);
      }}
      onDragMove={(event) => {
        const node = event.target;
        const dx = Math.abs(node.x() - sticker.x);
        const dy = Math.abs(node.y() - sticker.y);
        if (dx + dy > 4) movedRef.current = true;
      }}
      onDragEnd={(event) => {
        const node = event.target;
        try {
          const stage = node.getStage();
          const container = stage && stage.container();
          if (container) container.style.touchAction = "pan-y";
        } catch {
          /* no stage (SSR/tests) — nothing to restore */
        }
        if (movedRef.current) {
          if (onMove) onMove(sticker.uid, node.x(), node.y());
        } else {
          // Restore the exact position; an unmoved press is a delete gesture.
          node.position({ x: sticker.x, y: sticker.y });
        }
        movedRef.current = false;
      }}
      onTap={handleTap}
      onClick={handleTap}
    >
      {selected ? (
        <Circle
          name="selection-guides"
          x={size / 2}
          y={size / 2}
          radius={size * 0.64}
          stroke={COLORS.blue}
          strokeWidth={1.5}
          dash={[5, 4]}
          listening={false}
        />
      ) : null}
      <Group listening={false}>{definition.render(size)}</Group>
    </Group>
  );
}
