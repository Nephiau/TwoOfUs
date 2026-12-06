// Notebook scrapbook: graph-paper grid on a slightly rotated sheet, red margin,
// ink rules and two washi-tape strips per photo.
import { Circle, Group, Line, Rect, Text } from "react-konva";
import { COLORS } from "../../lib/constants.js";

const INK = COLORS.ink;
const CREAM = COLORS.cream;
const SKY = COLORS.sky;
const PINK = COLORS.pink;
const MINT = COLORS.mint;
const BUTTER = COLORS.butter;

const GRID = 22;

function gridLines(board) {
  const W = board.boardW;
  const H = board.boardH;
  const pad = 80;
  const nodes = [];
  for (let x = -pad; x < W + pad; x += GRID) {
    nodes.push(
      <Line
        key={`v-${x}`}
        points={[x, -pad, x, H + pad]}
        stroke={SKY}
        strokeWidth={1}
        opacity={0.35}
        listening={false}
      />
    );
  }
  for (let y = -pad; y < H + pad; y += GRID) {
    nodes.push(
      <Line
        key={`h-${y}`}
        points={[-pad, y, W + pad, y]}
        stroke={SKY}
        strokeWidth={1}
        opacity={0.35}
        listening={false}
      />
    );
  }
  return nodes;
}

function tape(x, y, width, height, color, rotation) {
  return (
    <Group x={x} y={y} rotation={rotation} listening={false}>
      <Rect
        x={-width / 2}
        y={-height / 2}
        width={width}
        height={height}
        fill={color}
        opacity={0.82}
        stroke={INK}
        strokeWidth={0.6}
        strokeOpacity={0.25}
      />
    </Group>
  );
}

function Background({ board }) {
  const W = board.boardW;
  const H = board.boardH;
  return (
    <Group listening={false}>
      <Rect x={0} y={0} width={W} height={H} fill={CREAM} />
      <Group x={W / 2} y={H / 2} rotation={-0.8}>
        <Rect x={-W / 2 - 40} y={-H / 2 - 40} width={W + 80} height={H + 80} fill={CREAM} />
        {gridLines(board)}
        <Line
          points={[54 - W / 2, -H / 2 - 40, 54 - W / 2, H / 2 + 40]}
          stroke={PINK}
          strokeWidth={1.6}
          opacity={0.65}
        />
      </Group>
      {board.slots.map((s, i) => (
        <Rect
          key={`mat-${i}`}
          x={s.x - 6}
          y={s.y - 6}
          width={s.w + 12}
          height={s.h + 12}
          fill="#FFFFFF"
          stroke={INK}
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
  const headerY = board.headerH;
  const footerY = H - board.footerH;
  const tapeColors = [PINK, MINT, SKY, BUTTER];
  const numSize = board.slotW > 300 ? 11 : 9;

  return (
    <Group listening={false}>
      <Line points={[30, headerY, W - 30, headerY]} stroke={INK} strokeWidth={1.5} />
      <Line points={[30, headerY + 5, W - 30, headerY + 5]} stroke={INK} strokeWidth={1} opacity={0.5} />
      <Line points={[30, footerY, W - 30, footerY]} stroke={INK} strokeWidth={1.5} />
      <Line points={[30, footerY - 5, W - 30, footerY - 5]} stroke={INK} strokeWidth={1} opacity={0.5} />

      <Text
        x={54}
        y={board.headerH * 0.18}
        text="our little notebook"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontStyle="bold"
        fontSize={Math.min(30, board.headerH * 0.36)}
        fill={INK}
      />
      <Text
        x={56}
        y={board.headerH * 0.66}
        text="two cities · one page · 2026"
        fontFamily="DM Mono, monospace"
        fontSize={9}
        letterSpacing={2}
        fill={INK}
        opacity={0.7}
      />

      {slots.map((s, i) => {
        const topColor = tapeColors[i % tapeColors.length];
        const bottomColor = tapeColors[(i + 2) % tapeColors.length];
        return (
          <Group key={`tape-${i}`}>
            {tape(s.x + 10, s.y + 10, 58, 18, topColor, -20)}
            {tape(s.x + s.w - 10, s.y + s.h - 10, 58, 18, bottomColor, -20)}
          </Group>
        );
      })}

      {slots.map((s, i) => (
        <Rect
          key={`frame-${i}`}
          x={s.x - 1}
          y={s.y - 1}
          width={s.w + 2}
          height={s.h + 2}
          stroke={INK}
          strokeWidth={1}
          opacity={0.7}
        />
      ))}

      {slots.map((s, i) => {
        const isA = i % 2 === 0;
        const k = Math.floor(i / 2) % 4;
        const cx = isA ? s.x + 15 : s.x + s.w - 15;
        const cy = s.y + s.h - 15;
        return (
          <Group key={`num-${i}`}>
            <Circle
              x={cx}
              y={cy}
              radius={10}
              fill={CREAM}
              stroke={INK}
              strokeWidth={1.2}
            />
            <Text
              x={cx - 10}
              y={cy - numSize / 2 - 1}
              width={20}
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
        x={54}
        y={footerY + 14}
        text="A ✈ B"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={11}
        letterSpacing={2}
        fill={INK}
      />
      <Text
        x={W - 160}
        y={footerY + 14}
        width={106}
        align="right"
        text="PAGE 08 / 08"
        fontFamily="DM Mono, monospace"
        fontSize={9}
        letterSpacing={1}
        fill={INK}
        opacity={0.75}
      />
      <Text
        x={0}
        y={H - 26}
        width={W}
        align="center"
        text="KEEP THIS ONE  ·  DO NOT TEAR OUT"
        fontFamily="DM Mono, monospace"
        fontSize={8}
        letterSpacing={2}
        fill={INK}
        opacity={0.6}
      />
    </Group>
  );
}

const notebook = {
  id: "notebook",
  label: "Notebook Scrapbook",
  Background,
  Chrome,
};

export default notebook;
