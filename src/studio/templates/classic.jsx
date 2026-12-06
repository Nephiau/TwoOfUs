// Classic arcade 4-cut strip: cream paper, sprocket rails punched through the
// paper, double rules and per-strip numbering.
import { Circle, Group, Line, Rect, Text } from "react-konva";
import { COLORS, PARTNER_SLOTS } from "../../lib/constants.js";
import { partnerBounds } from "../slots.js";

const INK = COLORS.ink;
const CREAM = COLORS.cream;

const RAIL_STEP = 34;
const RAIL_RADIUS = 7;

function railXs(board) {
  return [board.margin * 0.5, board.boardW / 2, board.boardW - board.margin * 0.5];
}

function punchNodes(board) {
  const top = board.headerH + 12;
  const bottom = board.boardH - board.footerH - 12;
  const nodes = [];
  railXs(board).forEach((x, rail) => {
    for (let y = top; y <= bottom; y += RAIL_STEP) {
      nodes.push(
        <Circle
          key={`p${rail}-${y}`}
          x={x}
          y={y}
          radius={RAIL_RADIUS}
          fill="#000000"
          globalCompositeOperation="destination-out"
          listening={false}
        />
      );
    }
  });
  return nodes;
}

function rimNodes(board) {
  const top = board.headerH + 12;
  const bottom = board.boardH - board.footerH - 12;
  const nodes = [];
  railXs(board).forEach((x, rail) => {
    for (let y = top; y <= bottom; y += RAIL_STEP) {
      nodes.push(
        <Circle
          key={`r${rail}-${y}`}
          x={x}
          y={y}
          radius={RAIL_RADIUS + 0.8}
          stroke={INK}
          strokeWidth={1}
          opacity={0.35}
          listening={false}
        />
      );
    }
  });
  return nodes;
}

function Background({ board }) {
  const W = board.boardW;
  const H = board.boardH;
  return (
    <Group listening={false}>
      <Rect x={0} y={0} width={W} height={H} fill={CREAM} />
      {/* faint paper grain */}
      {Array.from({ length: 22 }, (_, i) => (
        <Line
          key={`grain-${i}`}
          points={[0, ((i + 1) * H) / 23, W, ((i + 1) * H) / 23]}
          stroke="#EFE8D6"
          strokeWidth={1}
          opacity={0.6}
          listening={false}
        />
      ))}
      {/* white photo mats sit behind the shots */}
      {board.slots.map((s, i) => (
        <Rect
          key={`mat-${i}`}
          x={s.x - 7}
          y={s.y - 7}
          width={s.w + 14}
          height={s.h + 14}
          fill="#FFFFFF"
          stroke={INK}
          strokeWidth={1}
          listening={false}
        />
      ))}
      {punchNodes(board)}
      {rimNodes(board)}
    </Group>
  );
}

function Chrome({ board, slots }) {
  const W = board.boardW;
  const H = board.boardH;
  const bounds = partnerBounds(board);
  const numSize = board.slotW > 300 ? 13 : 11;
  const headerY = board.headerH;
  const footerY = H - board.footerH;
  const titleSize = Math.min(32, board.headerH * 0.4);

  return (
    <Group listening={false}>
      <Rect
        x={6}
        y={6}
        width={W - 12}
        height={H - 12}
        stroke={INK}
        strokeWidth={3}
      />
      {/* double rule under the header and above the footer */}
      <Line points={[6, headerY, W - 6, headerY]} stroke={INK} strokeWidth={2} />
      <Line
        points={[6, headerY + 6, W - 6, headerY + 6]}
        stroke={INK}
        strokeWidth={1}
      />
      <Line
        points={[6, footerY, W - 6, footerY]}
        stroke={INK}
        strokeWidth={2}
      />
      <Line
        points={[6, footerY - 6, W - 6, footerY - 6]}
        stroke={INK}
        strokeWidth={1}
      />

      <Text
        x={0}
        y={board.headerH * 0.16}
        width={W}
        align="center"
        text="TWO OF US"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={titleSize}
        letterSpacing={8}
        fill={INK}
      />
      <Text
        x={0}
        y={board.headerH * 0.62}
        width={W}
        align="center"
        text="LONG-DISTANCE PHOTO BOOTH"
        fontFamily="DM Mono, monospace"
        fontSize={9}
        letterSpacing={4}
        fill={INK}
        opacity={0.8}
      />

      <Text
        x={bounds.a.x}
        y={headerY - 17}
        text="PARTNER A"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={9}
        letterSpacing={2}
        fill={INK}
      />
      <Text
        x={bounds.b.x + bounds.b.w - 110}
        y={headerY - 17}
        width={110}
        align="right"
        text="PARTNER B"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={9}
        letterSpacing={2}
        fill={INK}
      />

      {slots.map((s, i) => (
        <Group key={`frame-${i}`}>
          <Rect
            x={s.x - 5}
            y={s.y - 5}
            width={s.w + 10}
            height={s.h + 10}
            stroke={INK}
            strokeWidth={2}
          />
          <Rect
            x={s.x}
            y={s.y}
            width={s.w}
            height={s.h}
            stroke={INK}
            strokeWidth={1}
            opacity={0.5}
          />
        </Group>
      ))}

      {PARTNER_SLOTS.a.map((idx, k) => {
        const s = slots[idx];
        return (
          <Text
            key={`num-a-${k}`}
            x={s.x}
            y={s.y + s.h + 4}
            text={`0${k + 1}`}
            fontFamily="DM Mono, monospace"
            fontStyle="bold"
            fontSize={numSize}
            fill={INK}
          />
        );
      })}
      {PARTNER_SLOTS.b.map((idx, k) => {
        const s = slots[idx];
        return (
          <Text
            key={`num-b-${k}`}
            x={s.x + s.w - 20}
            y={s.y + s.h + 4}
            width={20}
            align="right"
            text={`0${k + 1}`}
            fontFamily="DM Mono, monospace"
            fontStyle="bold"
            fontSize={numSize}
            fill={INK}
          />
        );
      })}

      <Text
        x={6}
        y={H - 24}
        width={W - 12}
        align="center"
        text="MADE ACROSS MILES  ·  2026"
        fontFamily="DM Mono, monospace"
        fontSize={9}
        letterSpacing={3}
        fill={INK}
        opacity={0.7}
      />
    </Group>
  );
}

const classic = {
  id: "classic",
  label: "Classic Arcade",
  Background,
  Chrome,
};

export default classic;
