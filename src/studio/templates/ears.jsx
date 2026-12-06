// Bear & bunny: mint paper, peach footer, a scalloped top edge, bear ears over
// Partner A's grid and bunny ears over Partner B's.
import { Circle, Ellipse, Group, Rect, Text } from "react-konva";
import { COLORS } from "../../lib/constants.js";
import { partnerBounds } from "../slots.js";

const INK = COLORS.ink;
const CREAM = COLORS.cream;
const MINT = COLORS.mint;
const PINK = COLORS.pink;
const PEACH = "#FFD9C0";

const SCALLOP_R = 22;
const SCALLOP_STEP = 44;

function scallops(board) {
  const W = board.boardW;
  const nodes = [];
  for (let x = SCALLOP_R; x < W; x += SCALLOP_STEP) {
    nodes.push(
      <Circle
        key={`scallop-${x}`}
        x={x}
        y={0}
        radius={SCALLOP_R}
        fill="#000000"
        globalCompositeOperation="destination-out"
        listening={false}
      />
    );
  }
  return nodes;
}

function scallopRims(board) {
  const W = board.boardW;
  const nodes = [];
  for (let x = SCALLOP_R; x < W; x += SCALLOP_STEP) {
    nodes.push(
      <Circle
        key={`rim-${x}`}
        x={x}
        y={0}
        radius={SCALLOP_R}
        stroke={INK}
        strokeWidth={2}
        opacity={0.65}
        listening={false}
      />
    );
  }
  return nodes;
}

function Background({ board }) {
  const W = board.boardW;
  const H = board.boardH;
  return (
    <Group listening={false}>
      <Rect x={0} y={0} width={W} height={H} fill={MINT} />
      <Rect
        x={0}
        y={H - board.footerH}
        width={W}
        height={board.footerH}
        fill={PEACH}
      />
      {Array.from({ length: 18 }, (_, i) => (
        <Circle
          key={`peach-dot-${i}`}
          x={30 + (i * (W - 60)) / 17}
          y={H - board.footerH + 16 + (i % 2) * 9}
          radius={4}
          fill={PINK}
          opacity={0.55}
        />
      ))}
      {board.slots.map((s, i) => (
        <Rect
          key={`mat-${i}`}
          x={s.x - 7}
          y={s.y - 7}
          width={s.w + 14}
          height={s.h + 14}
          cornerRadius={14}
          fill={CREAM}
          stroke={INK}
          strokeWidth={1}
          listening={false}
        />
      ))}
      {scallops(board)}
      {scallopRims(board)}
    </Group>
  );
}

function bearEars(cx, top) {
  return (
    <Group listening={false}>
      <Circle x={cx - 42} y={top} radius={26} fill={MINT} stroke={INK} strokeWidth={3} />
      <Circle x={cx + 42} y={top} radius={26} fill={MINT} stroke={INK} strokeWidth={3} />
      <Circle x={cx - 42} y={top} radius={12} fill={PINK} />
      <Circle x={cx + 42} y={top} radius={12} fill={PINK} />
    </Group>
  );
}

function bunnyEars(cx, top) {
  const cy = top + 2;
  return (
    <Group listening={false}>
      <Ellipse
        x={cx - 30}
        y={cy}
        radiusX={13}
        radiusY={32}
        rotation={-9}
        fill={CREAM}
        stroke={INK}
        strokeWidth={3}
      />
      <Ellipse
        x={cx + 30}
        y={cy}
        radiusX={13}
        radiusY={32}
        rotation={9}
        fill={CREAM}
        stroke={INK}
        strokeWidth={3}
      />
      <Ellipse x={cx - 30} y={cy} radiusX={5.5} radiusY={20} rotation={-9} fill={PINK} />
      <Ellipse x={cx + 30} y={cy} radiusX={5.5} radiusY={20} rotation={9} fill={PINK} />
    </Group>
  );
}

function Chrome({ board, slots }) {
  const W = board.boardW;
  const H = board.boardH;
  const bounds = partnerBounds(board);
  const footerY = H - board.footerH;
  const numSize = board.slotW > 300 ? 11 : 9;
  const earTop = Math.max(30, board.headerH * 0.4);

  return (
    <Group listening={false}>
      {bearEars(bounds.a.x + bounds.a.w / 2, earTop)}
      {bunnyEars(bounds.b.x + bounds.b.w / 2, earTop + 4)}

      {slots.map((s, i) => (
        <Rect
          key={`frame-${i}`}
          x={s.x - 4}
          y={s.y - 4}
          width={s.w + 8}
          height={s.h + 8}
          cornerRadius={14}
          stroke={INK}
          strokeWidth={3}
        />
      ))}

      {slots.map((s, i) => {
        const isA = i % 2 === 0;
        const k = Math.floor(i / 2) % 4;
        const cx = isA ? s.x + 16 : s.x + s.w - 16;
        const cy = s.y + 16;
        return (
          <Group key={`num-${i}`}>
            <Circle x={cx} y={cy} radius={12} fill={CREAM} stroke={INK} strokeWidth={2} />
            <Text
              x={cx - 12}
              y={cy - numSize / 2 - 1}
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
        text="TWO OF US  ·  STUFFED WITH LOVE"
        fontFamily="DM Mono, monospace"
        fontSize={9}
        letterSpacing={3}
        fill={INK}
        opacity={0.75}
      />
      <Text
        x={bounds.a.x}
        y={H - 26}
        width={bounds.a.w}
        align="center"
        text="BEAR SIDE"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={9}
        letterSpacing={3}
        fill={INK}
      />
      <Text
        x={bounds.b.x}
        y={H - 26}
        width={bounds.b.w}
        align="center"
        text="BUNNY SIDE"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={9}
        letterSpacing={3}
        fill={INK}
      />
    </Group>
  );
}

const ears = {
  id: "ears",
  label: "Bear & Bunny",
  Background,
  Chrome,
};

export default ears;
