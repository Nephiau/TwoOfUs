// VHS tape: charcoal shell, a cream paper label with two reels in the footer,
// an on-screen-display timecode, a tracking bar, a scanline overlay and a
// chunky PLAY sticker. Background paints the shell, label and photo wells;
// Chrome prints the OSD, brackets and tape furniture.
import { Circle, Group, Line, Rect, Text } from "react-konva";
import { COLORS } from "../../lib/constants.js";

const INK = COLORS.ink;
const CREAM = COLORS.cream;
const BUTTER = COLORS.butter;
const RED = COLORS.red;

const SHELL = "#181818";
const PANEL = "#101010";
const MAT = 5;
const SCAN = 7;

const BARS = [2, 4, 1, 5, 2, 1, 3, 5, 1, 2, 4, 1, 3, 2, 5, 1, 4, 2];

function labelBox(board) {
  const footerY = board.boardH - board.footerH;
  return {
    x: 30,
    y: footerY + 16,
    w: board.boardW - 60,
    h: board.footerH - 32,
  };
}

function playTriangle(x, y, size, color) {
  return (
    <Line
      x={x}
      y={y}
      points={[0, 0, 0, size, size * 0.86, size / 2]}
      closed
      fill={color}
      stroke={color}
      strokeWidth={1}
      listening={false}
    />
  );
}

function barcode(x, y, height) {
  const nodes = [];
  let cursor = x;
  BARS.forEach((width, i) => {
    if (i % 2 === 0) {
      nodes.push(
        <Rect
          key={`bar-${i}`}
          x={cursor}
          y={y}
          width={width}
          height={height}
          fill={INK}
          opacity={0.85}
          listening={false}
        />
      );
    }
    cursor += width + 2;
  });
  return nodes;
}

function reel(cx, cy, r) {
  return (
    <Group x={cx} y={cy} listening={false}>
      <Circle radius={r} fill="#0B0B0B" stroke={CREAM} strokeWidth={2.5} opacity={0.95} />
      <Circle radius={r * 0.62} stroke={CREAM} strokeWidth={0.8} opacity={0.3} />
      <Circle radius={r * 0.26} fill="#0B0B0B" stroke={CREAM} strokeWidth={2} />
      {[0, 120, 240].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <Line
            key={`spoke-${deg}`}
            points={[
              Math.cos(rad) * r * 0.26,
              Math.sin(rad) * r * 0.26,
              Math.cos(rad) * r * 0.86,
              Math.sin(rad) * r * 0.86,
            ]}
            stroke={CREAM}
            strokeWidth={2}
            opacity={0.8}
          />
        );
      })}
    </Group>
  );
}

function Background({ board }) {
  const W = board.boardW;
  const H = board.boardH;
  const headerH = board.headerH;
  const footerY = H - board.footerH;
  const label = labelBox(board);

  return (
    <Group listening={false}>
      <Rect x={0} y={0} width={W} height={H} fill={INK} />
      <Rect x={9} y={8} width={W - 18} height={H - 16} fill={SHELL} cornerRadius={12} />

      {/* ribbing down the shell edges */}
      {Array.from({ length: 7 }, (_, i) => (
        <Line
          key={`rib-l-${i}`}
          points={[13 + i * 2.4, 18, 13 + i * 2.4, H - 18]}
          stroke="#000000"
          strokeWidth={1}
          opacity={0.35}
        />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <Line
          key={`rib-r-${i}`}
          points={[W - 13 - i * 2.4, 18, W - 13 - i * 2.4, H - 18]}
          stroke="#000000"
          strokeWidth={1}
          opacity={0.35}
        />
      ))}

      {/* recessed window behind the eight frames */}
      <Rect
        x={14}
        y={headerH - 6}
        width={W - 28}
        height={footerY - headerH + 10}
        fill={PANEL}
        cornerRadius={6}
      />

      {/* shell screws */}
      {[
        [22, headerH + 8],
        [W - 22, headerH + 8],
        [22, footerY - 10],
        [W - 22, footerY - 10],
      ].map(([cx, cy], i) => (
        <Group key={`screw-${i}`} x={cx} y={cy}>
          <Circle radius={4.5} fill="#0A0A0A" stroke="#3C3C3C" strokeWidth={1} />
          <Line points={[-2.5, 0, 2.5, 0]} stroke="#4A4A4A" strokeWidth={1} />
        </Group>
      ))}

      {/* cream paper label, butter edge strip */}
      <Rect x={label.x} y={label.y} width={label.w} height={label.h} fill={CREAM} cornerRadius={4} />
      <Rect
        x={label.x}
        y={label.y}
        width={label.w}
        height={9}
        fill={BUTTER}
        opacity={0.9}
        cornerRadius={[4, 4, 0, 0]}
      />

      {board.slots.map((s, i) => (
        <Rect
          key={`mat-${i}`}
          x={s.x - MAT}
          y={s.y - MAT}
          width={s.w + MAT * 2}
          height={s.h + MAT * 2}
          fill="#0B0B0B"
          stroke="#3A3A3A"
          strokeWidth={1}
          listening={false}
        />
      ))}
    </Group>
  );
}

function Chrome({ board, slots }) {
  const W = board.boardW;
  const H = board.boardH;
  const headerH = board.headerH;
  const footerY = H - board.footerH;
  const label = labelBox(board);
  const scanCount = Math.floor((H - 20) / SCAN);
  const reelR = Math.min(24, label.h * 0.22);
  const reelY = label.y + label.h * 0.44;
  const reelXs = [label.x + label.w - 118, label.x + label.w - 60];

  return (
    <Group listening={false}>
      <Rect
        x={8}
        y={8}
        width={W - 16}
        height={H - 16}
        stroke={CREAM}
        strokeWidth={2}
        cornerRadius={12}
        opacity={0.85}
      />

      {/* chunky PLAY sticker */}
      <Group x={30} y={16} rotation={-1.5}>
        <Rect
          width={104}
          height={34}
          fill={BUTTER}
          stroke={INK}
          strokeWidth={2.5}
          cornerRadius={3}
          shadowColor="#000000"
          shadowBlur={7}
          shadowOpacity={0.55}
          shadowOffsetY={2}
        />
        {playTriangle(12, 10, 14, INK)}
        <Text
          x={34}
          y={7}
          text="PLAY"
          fontFamily="Bricolage Grotesque, system-ui, sans-serif"
          fontStyle="bold"
          fontSize={18}
          fill={INK}
        />
      </Group>

      {/* on-screen display */}
      <Text
        x={0}
        y={11}
        width={W}
        align="center"
        text="TWO OF US"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontStyle="bold"
        fontSize={Math.min(20, headerH * 0.24)}
        letterSpacing={3}
        fill={CREAM}
      />
      <Text
        x={0}
        y={headerH * 0.47}
        width={W}
        align="center"
        text="LONG-DISTANCE PHOTO TAPE"
        fontFamily="DM Mono, monospace"
        fontSize={7.5}
        letterSpacing={3}
        fill={CREAM}
        opacity={0.6}
      />
      <Text
        x={W - 30 - 150}
        y={15}
        width={150}
        align="right"
        text="SP   00:04:08"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={11}
        letterSpacing={1}
        fill={CREAM}
      />
      <Text
        x={W - 30 - 150}
        y={32}
        width={150}
        align="right"
        text="TRACKING  AUTO"
        fontFamily="DM Mono, monospace"
        fontSize={7}
        letterSpacing={1}
        fill={CREAM}
        opacity={0.55}
      />
      <Text
        x={30}
        y={headerH - 15}
        text="TAPE A"
        fontFamily="DM Mono, monospace"
        fontSize={7}
        letterSpacing={2}
        fill={CREAM}
        opacity={0.5}
      />
      <Text
        x={W - 30 - 70}
        y={headerH - 15}
        width={70}
        align="right"
        text="TAPE B"
        fontFamily="DM Mono, monospace"
        fontSize={7}
        letterSpacing={2}
        fill={CREAM}
        opacity={0.5}
      />
      <Line points={[12, headerH - 2, W - 12, headerH - 2]} stroke={CREAM} strokeWidth={1} opacity={0.5} />

      {/* scanlines over the whole shell, plus two brighter tracking bands */}
      {Array.from({ length: scanCount }, (_, i) => (
        <Line
          key={`scan-${i}`}
          points={[10, 10 + i * SCAN, W - 10, 10 + i * SCAN]}
          stroke={CREAM}
          strokeWidth={1}
          opacity={0.05}
        />
      ))}
      <Rect x={10} y={headerH * 0.16} width={W - 20} height={5} fill={CREAM} opacity={0.05} />
      <Rect x={10} y={headerH * 0.34} width={W - 20} height={2} fill={CREAM} opacity={0.06} />

      {/* tape brackets around each frame */}
      {slots.map((s, i) => {
        const L = Math.min(20, s.w * 0.14);
        const x0 = s.x - MAT - 2;
        const y0 = s.y - MAT - 2;
        const x1 = s.x + s.w + MAT + 2;
        const y1 = s.y + s.h + MAT + 2;
        return (
          <Group key={`frame-${i}`}>
            <Line points={[x0, y0 + L, x0, y0, x0 + L, y0]} stroke={CREAM} strokeWidth={2} opacity={0.85} />
            <Line points={[x1 - L, y0, x1, y0, x1, y0 + L]} stroke={CREAM} strokeWidth={2} opacity={0.85} />
            <Line points={[x0, y1 - L, x0, y1, x0 + L, y1]} stroke={CREAM} strokeWidth={2} opacity={0.85} />
            <Line points={[x1 - L, y1, x1, y1, x1, y1 - L]} stroke={CREAM} strokeWidth={2} opacity={0.85} />
          </Group>
        );
      })}

      {/* OSD counter tab inside each frame */}
      {slots.map((s, i) => {
        const isA = i % 2 === 0;
        const k = Math.floor(i / 2) % 4;
        return (
          <Group key={`num-${i}`} x={s.x + 7} y={s.y + s.h - 23}>
            <Rect width={40} height={16} fill="#000000" opacity={0.55} cornerRadius={2} />
            <Text
              x={0}
              y={3}
              width={40}
              align="center"
              text={`${isA ? "A" : "B"}${k + 1}`}
              fontFamily="DM Mono, monospace"
              fontStyle="bold"
              fontSize={9}
              fill={CREAM}
            />
          </Group>
        );
      })}

      {/* tracking bar in the gap above the label */}
      <Group x={0} y={footerY - 17}>
        <Text
          x={30}
          y={0}
          text="TRACKING"
          fontFamily="DM Mono, monospace"
          fontSize={7}
          letterSpacing={2}
          fill={CREAM}
          opacity={0.7}
        />
        {Array.from({ length: 14 }, (_, i) => (
          <Rect
            key={`tick-${i}`}
            x={96 + i * 11}
            y={0}
            width={6}
            height={4}
            fill={CREAM}
            opacity={i < 11 ? 0.85 : 0.25}
          />
        ))}
        <Text
          x={W - 30 - 150}
          y={0}
          width={150}
          align="right"
          text="HI-FI  ·  STEREO"
          fontFamily="DM Mono, monospace"
          fontSize={7}
          letterSpacing={2}
          fill={CREAM}
          opacity={0.55}
        />
      </Group>

      {/* reels sit top-right of the label; the caption owns the centre band */}
      {reel(reelXs[0], reelY, reelR)}
      {reel(reelXs[1], reelY, reelR)}

      {/* faint pre-printed label branding under the handwritten caption */}
      <Text
        x={label.x}
        y={label.y + (label.h - Math.min(46, label.h * 0.34)) / 2}
        width={label.w}
        align="center"
        text="TWO OF US"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontStyle="bold"
        fontSize={Math.min(46, label.h * 0.34)}
        letterSpacing={8}
        fill={INK}
        opacity={0.06}
      />

      {/* label copy, left column only */}
      <Text
        x={label.x + 18}
        y={label.y + 16}
        text="E-180"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontStyle="bold"
        fontSize={Math.min(24, label.h * 0.24)}
        letterSpacing={1}
        fill={INK}
      />
      <Text
        x={label.x + 18}
        y={label.y + 40}
        text="SUPER VHS  ·  T-120  ·  SP"
        fontFamily="DM Mono, monospace"
        fontSize={7}
        letterSpacing={2}
        fill={INK}
        opacity={0.65}
      />
      <Circle x={label.x + 22} y={label.y + 58} radius={4} fill={RED} />
      <Text
        x={label.x + 32}
        y={label.y + 52}
        text="REC 00:04:08"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={8}
        letterSpacing={1}
        fill={INK}
      />
      <Line
        points={[
          label.x + 16,
          label.y + label.h - 26,
          label.x + label.w - 16,
          label.y + label.h - 26,
        ]}
        stroke={INK}
        strokeWidth={0.8}
        opacity={0.35}
      />
      {barcode(label.x + 18, label.y + label.h - 20, 12)}
      <Text
        x={label.x + 128}
        y={label.y + label.h - 20}
        text="PAL  ·  2026  ·  MADE ACROSS MILES"
        fontFamily="DM Mono, monospace"
        fontSize={7}
        letterSpacing={1}
        fill={INK}
        opacity={0.65}
      />
    </Group>
  );
}

const vhs = {
  id: "vhs",
  label: "VHS Tape",
  Background,
  Chrome,
};

export default vhs;
