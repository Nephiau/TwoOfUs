// Starry night: navy sky, glowing cream border, dozens of stars, two crescent
// moons and cream-only type.
import { Circle, Group, Line, Rect, Star, Text } from "react-konva";
import { COLORS, PARTNER_SLOTS } from "../../lib/constants.js";

const INK_NAVY = COLORS.navy;
const CREAM = COLORS.cream;
const BUTTER = COLORS.butter;

const HEADER_STARS = [
  [0.08, 0.35, 6],
  [0.2, 0.7, 3.5],
  [0.34, 0.25, 4.5],
  [0.62, 0.4, 3],
  [0.78, 0.65, 5],
  [0.9, 0.3, 3.5],
];

const FOOTER_STARS = [
  [0.07, 0.3, 5],
  [0.18, 0.7, 3],
  [0.3, 0.35, 4],
  [0.7, 0.55, 3.5],
  [0.82, 0.25, 5.5],
  [0.93, 0.6, 3],
];

const GUTTER_STARS = [
  [0.5, 0.16, 4],
  [0.5, 0.34, 2.5],
  [0.5, 0.52, 3.5],
  [0.5, 0.7, 2.5],
  [0.5, 0.84, 4],
  [0.018, 0.28, 5],
  [0.018, 0.62, 3],
  [0.982, 0.4, 4],
  [0.982, 0.74, 3],
];

function starsAt(board) {
  const W = board.boardW;
  const H = board.boardH;
  const nodes = [];

  HEADER_STARS.forEach(([fx, fy, r], i) => {
    nodes.push({
      key: `h${i}`,
      x: W * fx,
      y: board.headerH * fy,
      r,
    });
  });
  FOOTER_STARS.forEach(([fx, fy, r], i) => {
    nodes.push({
      key: `f${i}`,
      x: W * fx,
      y: H - board.footerH + board.footerH * fy,
      r,
    });
  });
  GUTTER_STARS.forEach(([fx, fy, r], i) => {
    nodes.push({ key: `g${i}`, x: W * fx, y: H * fy, r });
  });
  return nodes;
}

function starShape(star, i) {
  const isStar = i % 3 !== 1;
  if (isStar) {
    return (
      <Star
        key={star.key}
        x={star.x}
        y={star.y}
        numPoints={5}
        innerRadius={star.r * 0.45}
        outerRadius={star.r}
        fill={i % 4 === 0 ? BUTTER : CREAM}
        opacity={0.95}
        shadowColor={CREAM}
        shadowBlur={star.r * 1.6}
        shadowOpacity={0.7}
        listening={false}
      />
    );
  }
  return (
    <Circle
      key={star.key}
      x={star.x}
      y={star.y}
      radius={star.r * 0.38}
      fill={CREAM}
      opacity={0.8}
      listening={false}
    />
  );
}

function crescent(x, y, size, flip = 1) {
  return (
    <Group x={x} y={y} listening={false}>
      <Circle x={0} y={0} radius={size} fill={CREAM} opacity={0.95} />
      <Circle
        x={flip * size * 0.42}
        y={-size * 0.3}
        radius={size * 0.88}
        fill={INK_NAVY}
      />
      <Star
        x={flip * size * 0.9}
        y={size * 0.9}
        numPoints={5}
        innerRadius={size * 0.12}
        outerRadius={size * 0.3}
        fill={BUTTER}
        listening={false}
      />
    </Group>
  );
}

function Background({ board }) {
  const W = board.boardW;
  const H = board.boardH;
  const stars = starsAt(board);
  return (
    <Group listening={false}>
      <Rect x={0} y={0} width={W} height={H} fill={INK_NAVY} />
      {stars.map((star, i) => starShape(star, i))}
      <Line
        points={HEADER_STARS.flatMap(([fx, fy]) => [
          W * fx,
          board.headerH * fy,
        ])}
        stroke={CREAM}
        strokeWidth={1}
        opacity={0.22}
        listening={false}
      />
      {crescent(W * 0.9, board.headerH * 0.52, 19, 1)}
      {crescent(W * 0.09, H - board.footerH * 0.55, 22, -1)}
      {board.slots.map((s, i) => (
        <Rect
          key={`mat-${i}`}
          x={s.x - 5}
          y={s.y - 5}
          width={s.w + 10}
          height={s.h + 10}
          fill="#1B2454"
          stroke={CREAM}
          strokeWidth={1}
          opacity={0.9}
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
      <Rect
        x={10}
        y={10}
        width={W - 20}
        height={H - 20}
        stroke={CREAM}
        strokeWidth={3}
        shadowColor={CREAM}
        shadowBlur={16}
        shadowOpacity={0.75}
      />

      <Text
        x={0}
        y={board.headerH * 0.17}
        width={W}
        align="center"
        text="TWO OF US"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={Math.min(30, board.headerH * 0.37)}
        letterSpacing={7}
        fill={CREAM}
        shadowColor={CREAM}
        shadowBlur={10}
        shadowOpacity={0.6}
      />
      <Text
        x={0}
        y={board.headerH * 0.63}
        width={W}
        align="center"
        text="A SKY FOR TWO  ·  8 SHOTS"
        fontFamily="DM Mono, monospace"
        fontSize={9}
        letterSpacing={3}
        fill={CREAM}
        opacity={0.8}
      />

      {slots.map((s, i) => (
        <Group key={`frame-${i}`}>
          <Rect
            x={s.x - 4}
            y={s.y - 4}
            width={s.w + 8}
            height={s.h + 8}
            stroke={CREAM}
            strokeWidth={1.5}
            opacity={0.9}
          />
          <Line
            points={[s.x - 7, s.y - 7, s.x + 10, s.y - 7]}
            stroke={BUTTER}
            strokeWidth={2}
          />
          <Line
            points={[s.x + s.w - 10, s.y + s.h + 7, s.x + s.w + 7, s.y + s.h + 7]}
            stroke={BUTTER}
            strokeWidth={2}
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
            fill={CREAM}
            opacity={0.85}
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
            fill={CREAM}
            opacity={0.85}
          />
        );
      })}

      <Text
        x={0}
        y={footerY + 8}
        width={W}
        align="center"
        text="SAME MOON  ·  TWO WINDOWS"
        fontFamily="DM Mono, monospace"
        fontSize={9}
        letterSpacing={4}
        fill={CREAM}
        opacity={0.8}
      />
      <Text
        x={0}
        y={H - 26}
        width={W}
        align="center"
        text="MADE UNDER THE SAME SKY"
        fontFamily="DM Mono, monospace"
        fontSize={8}
        letterSpacing={3}
        fill={CREAM}
        opacity={0.7}
      />
      <Text
        x={22}
        y={headerY - 17}
        text="STAR CHART A"
        fontFamily="DM Mono, monospace"
        fontSize={8}
        letterSpacing={2}
        fill={CREAM}
        opacity={0.6}
      />
      <Text
        x={W - 142}
        y={headerY - 17}
        width={120}
        align="right"
        text="STAR CHART B"
        fontFamily="DM Mono, monospace"
        fontSize={8}
        letterSpacing={2}
        fill={CREAM}
        opacity={0.6}
      />
    </Group>
  );
}

const starry = {
  id: "starry",
  label: "Starry Night",
  Background,
  Chrome,
};

export default starry;
