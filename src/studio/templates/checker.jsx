// Y2K checkerboard: alternating pink/cream tiles everywhere (including behind
// the footer), an 8 px checker ring and pixel hearts in all four corners.
import { Group, Rect, Text } from "react-konva";
import { COLORS, PARTNER_SLOTS } from "../../lib/constants.js";

const INK = COLORS.ink;
const CREAM = COLORS.cream;
const PINK = COLORS.pink;

const TILE = 72;
const RING_TILE = 8;

const PIXEL_HEART = [
  "01100110",
  "11111111",
  "11111111",
  "01111110",
  "00111100",
  "00011000",
];

function tiles(board) {
  const W = board.boardW;
  const H = board.boardH;
  const cols = Math.ceil(W / TILE);
  const rows = Math.ceil(H / TILE);
  const nodes = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if ((r + c) % 2 !== 0) continue;
      nodes.push(
        <Rect
          key={`t-${r}-${c}`}
          x={c * TILE}
          y={r * TILE}
          width={TILE}
          height={TILE}
          fill={PINK}
          listening={false}
        />
      );
    }
  }
  return nodes;
}

function PixelHeart({ cx, cy, pixel = 4 }) {
  const nodes = [];
  PIXEL_HEART.forEach((row, r) => {
    row.split("").forEach((on, c) => {
      if (on !== "1") return;
      nodes.push(
        <Rect
          key={`px-${r}-${c}`}
          x={cx - (row.length * pixel) / 2 + c * pixel}
          y={cy - (PIXEL_HEART.length * pixel) / 2 + r * pixel}
          width={pixel}
          height={pixel}
          fill={COLORS.red}
          stroke={INK}
          strokeWidth={0.5}
          listening={false}
        />
      );
    });
  });
  return <Group listening={false}>{nodes}</Group>;
}

function checkerRing(board) {
  const W = board.boardW;
  const H = board.boardH;
  const inset = 7;
  const nodes = [];

  const square = (x, y, i) => (
    <Rect
      key={`ring-${x}-${y}`}
      x={x}
      y={y}
      width={RING_TILE}
      height={RING_TILE}
      fill={i % 2 === 0 ? CREAM : INK}
      listening={false}
    />
  );

  for (let x = inset, i = 0; x < W - inset; x += RING_TILE, i += 1) {
    nodes.push(square(x, inset, i));
    nodes.push(square(x, H - inset - RING_TILE, i + 1));
  }
  for (let y = inset + RING_TILE, i = 0; y < H - inset - RING_TILE; y += RING_TILE, i += 1) {
    nodes.push(square(inset, y, i));
    nodes.push(square(W - inset - RING_TILE, y, i + 1));
  }
  return nodes;
}

function Background({ board }) {
  const W = board.boardW;
  const H = board.boardH;
  return (
    <Group listening={false}>
      <Rect x={0} y={0} width={W} height={H} fill={CREAM} />
      {tiles(board)}
      {board.slots.map((s, i) => (
        <Rect
          key={`mat-${i}`}
          x={s.x - 5}
          y={s.y - 5}
          width={s.w + 10}
          height={s.h + 10}
          fill={CREAM}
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
  const numSize = board.slotW > 300 ? 12 : 10;

  return (
    <Group listening={false}>
      {checkerRing(board)}

      <Text
        x={0}
        y={board.headerH * 0.3}
        width={W}
        align="center"
        text="LOVE.EXE"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={Math.min(28, board.headerH * 0.34)}
        letterSpacing={6}
        fill={INK}
      />
      <Text
        x={0}
        y={board.headerH * 0.66}
        width={W}
        align="center"
        text="Y2K EDITION  ·  8 SHOTS"
        fontFamily="DM Mono, monospace"
        fontSize={9}
        letterSpacing={3}
        fill={INK}
        opacity={0.8}
      />

      <PixelHeart cx={44} cy={44} />
      <PixelHeart cx={W - 44} cy={44} />
      <PixelHeart cx={44} cy={H - 46} />
      <PixelHeart cx={W - 44} cy={H - 46} />

      {slots.map((s, i) => (
        <Rect
          key={`frame-${i}`}
          x={s.x - 4}
          y={s.y - 4}
          width={s.w + 8}
          height={s.h + 8}
          stroke={INK}
          strokeWidth={3}
        />
      ))}

      {PARTNER_SLOTS.a.map((idx, k) => {
        const s = slots[idx];
        return (
          <Group key={`num-a-${k}`}>
            <Rect
              x={s.x}
              y={s.y + s.h + 3}
              width={24}
              height={15}
              fill={CREAM}
              stroke={INK}
              strokeWidth={1.5}
            />
            <Text
              x={s.x}
              y={s.y + s.h + 5}
              width={24}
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
      {PARTNER_SLOTS.b.map((idx, k) => {
        const s = slots[idx];
        return (
          <Group key={`num-b-${k}`}>
            <Rect
              x={s.x + s.w - 24}
              y={s.y + s.h + 3}
              width={24}
              height={15}
              fill={CREAM}
              stroke={INK}
              strokeWidth={1.5}
            />
            <Text
              x={s.x + s.w - 24}
              y={s.y + s.h + 5}
              width={24}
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
        y={footerY + 10}
        width={W}
        align="center"
        text="A ✈ B  ·  HEARTS NOT DISTANCE"
        fontFamily="DM Mono, monospace"
        fontSize={9}
        letterSpacing={2}
        fill={INK}
        opacity={0.8}
      />
      <Text
        x={0}
        y={H - 24}
        width={W}
        align="center"
        text="CUT 01-08  ·  MADE WITH LOVE"
        fontFamily="DM Mono, monospace"
        fontSize={9}
        letterSpacing={3}
        fill={INK}
        opacity={0.7}
      />
    </Group>
  );
}

const checker = {
  id: "checker",
  label: "Y2K Checkerboard",
  Background,
  Chrome,
};

export default checker;
