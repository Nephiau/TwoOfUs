// Risograph: a two-plate print on cream stock. Fluorescent pink and medium blue
// are pushed deliberately off-register, halftone dot screens sit in the corners
// and registration targets anchor each edge of the sheet. Background holds the
// stock, paper speckle and the plate ghosts behind every photo; Chrome prints
// the marks, frames and type.
import { Circle, Group, Line, Rect, Text } from "react-konva";
import { COLORS } from "../../lib/constants.js";

const INK = COLORS.ink;
const CREAM = COLORS.cream;
const PINK = COLORS.pink;
const BLUE = COLORS.blue;

const MAT = 6;
const DOT_STEP = 13;

// Unequal offsets on purpose — misregistration, not a drop shadow.
const PINK_OFF = [2.6, 2.2];
const BLUE_OFF = [-2.2, -1.8];

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function speckles(board) {
  const W = board.boardW;
  const H = board.boardH;
  const rand = makeRng(7701);
  const nodes = [];
  for (let i = 0; i < 64; i += 1) {
    const x = 12 + rand() * (W - 24);
    const y = 10 + rand() * (H - 20);
    nodes.push(
      <Circle
        key={`speck-${i}`}
        x={x}
        y={y}
        radius={0.8 + rand() * 0.7}
        fill={INK}
        opacity={0.08}
        listening={false}
      />
    );
  }
  return nodes;
}

function dotField({ x, y, cols, rows, color, opacity, off, blend }) {
  const nodes = [];
  const total = cols + rows - 2;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const t = total > 0 ? (col + row) / total : 0;
      const radius = Math.max(0.7, 3.4 * (0.34 + 0.66 * t));
      nodes.push(
        <Circle
          key={`${row}-${col}`}
          x={x + col * DOT_STEP + off[0]}
          y={y + row * DOT_STEP + off[1]}
          radius={radius}
          fill={color}
          opacity={opacity}
          globalCompositeOperation={blend}
          listening={false}
        />
      );
    }
  }
  return nodes;
}

/** Four halftone screens: two in the header, two in the footer, clear of type. */
function fields(board) {
  const W = board.boardW;
  const H = board.boardH;
  const footerY = H - board.footerH;
  return [
    { x: 36, y: 14, cols: 6, rows: 4 },
    { x: W - 36 - 5 * DOT_STEP, y: 14, cols: 6, rows: 4 },
    { x: 36, y: footerY + 30, cols: 5, rows: 4 },
    { x: W - 36 - 4 * DOT_STEP, y: footerY + 30, cols: 5, rows: 4 },
  ];
}

const REG_MARKS = (board) => {
  const W = board.boardW;
  const H = board.boardH;
  return [
    [18, 18],
    [W - 18, 18],
    [18, H - 18],
    [W - 18, H - 18],
  ];
};

function registrationMark(x, y, color, opacity) {
  return (
    <Group x={x} y={y} opacity={opacity} listening={false}>
      <Circle radius={7} stroke={color} strokeWidth={1.3} />
      <Line points={[-12, 0, 12, 0]} stroke={color} strokeWidth={1} />
      <Line points={[0, -12, 0, 12]} stroke={color} strokeWidth={1} />
    </Group>
  );
}

function Background({ board }) {
  const W = board.boardW;
  const H = board.boardH;
  const screenList = fields(board);
  return (
    <Group listening={false}>
      <Rect x={0} y={0} width={W} height={H} fill={CREAM} />
      {speckles(board)}

      {/* blue plate first, then the pink plate 4 px off it */}
      {screenList.map((field, i) => (
        <Group key={`blue-screen-${i}`}>
          {dotField({
            ...field,
            color: BLUE,
            opacity: 0.8,
            off: BLUE_OFF,
            blend: "multiply",
          })}
        </Group>
      ))}
      {screenList.map((field, i) => (
        <Group key={`pink-screen-${i}`}>
          {dotField({ ...field, color: PINK, opacity: 0.9, off: PINK_OFF })}
        </Group>
      ))}

      {/* plate ghosts: both inks overshoot the paper mat on opposite edges */}
      {board.slots.map((s, i) => (
        <Group key={`plate-${i}`}>
          <Rect
            x={s.x - MAT + BLUE_OFF[0]}
            y={s.y - MAT + BLUE_OFF[1]}
            width={s.w + MAT * 2}
            height={s.h + MAT * 2}
            fill={BLUE}
            opacity={0.5}
            listening={false}
          />
          <Rect
            x={s.x - MAT + PINK_OFF[0]}
            y={s.y - MAT + PINK_OFF[1]}
            width={s.w + MAT * 2}
            height={s.h + MAT * 2}
            fill={PINK}
            opacity={0.55}
            listening={false}
          />
          <Rect
            x={s.x - MAT}
            y={s.y - MAT}
            width={s.w + MAT * 2}
            height={s.h + MAT * 2}
            fill={CREAM}
            listening={false}
          />
        </Group>
      ))}
    </Group>
  );
}

function Chrome({ board, slots }) {
  const W = board.boardW;
  const H = board.boardH;
  const headerH = board.headerH;
  const footerY = H - board.footerH;
  const titleSize = Math.min(30, headerH * 0.36);
  const numSize = board.slotW > 300 ? 9 : 8;
  const chipW = 28;
  const chipH = 15;

  return (
    <Group listening={false}>
      {/* frame, printed three times: blue ghost, pink ghost, then the ink pass */}
      <Rect x={8} y={8} width={W - 16} height={H - 16} stroke={INK} strokeWidth={2} />
      <Rect
        x={8 + PINK_OFF[0]}
        y={8 + PINK_OFF[1]}
        width={W - 16}
        height={H - 16}
        stroke={PINK}
        strokeWidth={1}
        opacity={0.85}
      />
      <Rect
        x={8 + BLUE_OFF[0]}
        y={8 + BLUE_OFF[1]}
        width={W - 16}
        height={H - 16}
        stroke={BLUE}
        strokeWidth={1}
        opacity={0.7}
      />

      <Line points={[8, headerH - 2, W - 8, headerH - 2]} stroke={INK} strokeWidth={1.5} />
      <Line
        points={[8 + PINK_OFF[0], footerY + 2, W - 8 + PINK_OFF[0], footerY + 2]}
        stroke={PINK}
        strokeWidth={1}
        opacity={0.8}
      />
      <Line points={[8, footerY + 5, W - 8, footerY + 5]} stroke={INK} strokeWidth={1.2} />

      {/* misregistered display type */}
      <Text
        x={PINK_OFF[0]}
        y={11 + PINK_OFF[1]}
        width={W}
        align="center"
        text="TWO OF US"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontStyle="bold"
        fontSize={titleSize}
        letterSpacing={5}
        fill={PINK}
        opacity={0.9}
      />
      <Text
        x={BLUE_OFF[0]}
        y={8 + BLUE_OFF[1]}
        width={W}
        align="center"
        text="TWO OF US"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontStyle="bold"
        fontSize={titleSize}
        letterSpacing={5}
        fill={BLUE}
        opacity={0.75}
      />
      <Text
        x={0}
        y={8}
        width={W}
        align="center"
        text="TWO OF US"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontStyle="bold"
        fontSize={titleSize}
        letterSpacing={5}
        fill={INK}
      />
      <Text
        x={0}
        y={headerH * 0.66}
        width={W}
        align="center"
        text="RISOGRAPH PRESS  ·  2 PLATES  ·  8 SHOTS"
        fontFamily="DM Mono, monospace"
        fontSize={8}
        letterSpacing={3}
        fill={INK}
        opacity={0.75}
      />

      <Text
        x={30}
        y={headerH - 16}
        text="SHEET A"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={8}
        letterSpacing={2}
        fill={INK}
        opacity={0.7}
      />
      <Text
        x={W - 30 - 60}
        y={headerH - 16}
        width={60}
        align="right"
        text="SHEET B"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={8}
        letterSpacing={2}
        fill={INK}
        opacity={0.7}
      />

      {/* registration targets, with the pink plate ghosting beside them */}
      {REG_MARKS(board).map(([x, y], i) => (
        <Group key={`reg-${i}`}>
          {registrationMark(x + PINK_OFF[0], y + PINK_OFF[1], PINK, 0.75)}
          {registrationMark(x, y, INK, 0.45)}
        </Group>
      ))}

      {slots.map((s, i) => (
        <Group key={`frame-${i}`}>
          <Rect
            x={s.x - MAT + BLUE_OFF[0]}
            y={s.y - MAT + BLUE_OFF[1]}
            width={s.w + MAT * 2}
            height={s.h + MAT * 2}
            stroke={BLUE}
            strokeWidth={1}
            opacity={0.55}
          />
          <Rect
            x={s.x - MAT + PINK_OFF[0]}
            y={s.y - MAT + PINK_OFF[1]}
            width={s.w + MAT * 2}
            height={s.h + MAT * 2}
            stroke={PINK}
            strokeWidth={1.2}
            opacity={0.8}
          />
          <Rect
            x={s.x - MAT}
            y={s.y - MAT}
            width={s.w + MAT * 2}
            height={s.h + MAT * 2}
            stroke={INK}
            strokeWidth={1.4}
          />
        </Group>
      ))}

      {/* printed plate number, a cream chip on the photo's bottom corner */}
      {slots.map((s, i) => {
        const isA = i % 2 === 0;
        const k = Math.floor(i / 2) % 4;
        const x = isA ? s.x + 7 : s.x + s.w - chipW - 7;
        const y = s.y + s.h - chipH - 7;
        return (
          <Group key={`num-${i}`}>
            <Rect
              x={x}
              y={y}
              width={chipW}
              height={chipH}
              fill={CREAM}
              stroke={INK}
              strokeWidth={0.8}
              cornerRadius={1}
            />
            <Text
              x={x}
              y={y + 3}
              width={chipW}
              align="center"
              text={`0${k + 1}`}
              fontFamily="DM Mono, monospace"
              fontStyle="bold"
              fontSize={numSize}
              fill={INK}
            />
          </Group>
        );
      })}

      <Text
        x={0}
        y={footerY + 16}
        width={W}
        align="center"
        text="printed with love, twice"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontStyle="bold"
        fontSize={Math.min(24, board.footerH * 0.15)}
        letterSpacing={1}
        fill={INK}
      />
      <Text
        x={0}
        y={H - 40}
        width={W}
        align="center"
        text="FLUORESCENT PINK + MEDIUM BLUE ON CREAM STOCK  ·  300GSM"
        fontFamily="DM Mono, monospace"
        fontSize={8}
        letterSpacing={2}
        fill={INK}
        opacity={0.75}
      />

      {/* overprint swatches, kept out of the centred caption band */}
      <Group x={30} y={footerY + board.footerH * 0.55}>
        <Text
          x={0}
          y={-14}
          text="OVERPRINT"
          fontFamily="DM Mono, monospace"
          fontSize={7}
          letterSpacing={2}
          fill={INK}
          opacity={0.55}
        />
        <Rect width={26} height={12} fill={PINK} stroke={INK} strokeWidth={0.8} />
        <Rect x={30} width={26} height={12} fill={BLUE} stroke={INK} strokeWidth={0.8} />
        <Rect x={60} width={26} height={12} fill={BLUE} stroke={INK} strokeWidth={0.8} />
        <Rect x={60} width={26} height={12} fill={PINK} opacity={0.6} />
      </Group>

      <Text
        x={0}
        y={H - 24}
        width={W}
        align="center"
        text="TWO OF US PRESS  ·  SHEET 08 / 08  ·  PRINTED ACROSS MILES"
        fontFamily="DM Mono, monospace"
        fontSize={8}
        letterSpacing={2}
        fill={INK}
        opacity={0.65}
      />
    </Group>
  );
}

const risograph = {
  id: "risograph",
  label: "Riso Overprint",
  Background,
  Chrome,
};

export default risograph;
