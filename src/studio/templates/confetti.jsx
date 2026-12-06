// Confetti party: cream and mint ground, bunting strung across the header,
// curling ribbons in the margins and a deterministic confetti field that stays
// in the gutters because the photo mats cover the rest. Background owns the
// ground, ribbons and sprinkles; Chrome draws bunting, frames and type.
import { Circle, Ellipse, Group, Line, Rect, Text } from "react-konva";
import { COLORS } from "../../lib/constants.js";

const INK = COLORS.ink;
const CREAM = COLORS.cream;
const PINK = COLORS.pink;
const BUTTER = COLORS.butter;
const SKY = COLORS.sky;
const MINT = COLORS.mint;
const RED = COLORS.red;
const BLUE = COLORS.blue;

const MAT = 7;
const LIGHT_ACCENTS = [BUTTER, PINK, MINT, SKY];
const CONFETTI_COLORS = [PINK, BUTTER, SKY, MINT, RED, BLUE];

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Sprinkles across the board; the mat pass hides them behind every photo. */
function confettiField(board) {
  const W = board.boardW;
  const H = board.boardH;
  const footerY = H - board.footerH;
  const rand = makeRng(2412);
  const count = board.slotW > 300 ? 190 : 166;
  const nodes = [];

  for (let i = 0; i < count; i += 1) {
    const x = 10 + rand() * (W - 20);
    const y = 8 + rand() * (H - 16);
    // keep the caption band's centre readable
    if (y > footerY + 24 && y < H - 30 && x > 210 && x < 690) continue;
    const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    const kind = i % 6;
    if (kind === 0 || kind === 3) {
      nodes.push(
        <Rect
          key={`con-${i}`}
          x={x}
          y={y}
          width={6 + rand() * 4}
          height={2.4}
          rotation={rand() * 180}
          fill={color}
          cornerRadius={1.2}
          opacity={0.9}
          listening={false}
        />
      );
    } else if (kind === 1) {
      nodes.push(
        <Line
          key={`con-${i}`}
          points={[x, y, x + 5, y + 4, x + 10, y]}
          stroke={color}
          strokeWidth={1.6}
          tension={0.5}
          lineCap="round"
          opacity={0.85}
          listening={false}
        />
      );
    } else {
      nodes.push(
        <Circle
          key={`con-${i}`}
          x={x}
          y={y}
          radius={1.6 + rand() * 2.4}
          fill={color}
          opacity={0.9}
          listening={false}
        />
      );
    }
  }
  return nodes;
}

function ribbon(points, color, width) {
  return (
    <Group listening={false}>
      <Line
        points={points}
        stroke={color}
        strokeWidth={width}
        tension={0.5}
        lineCap="round"
        lineJoin="round"
        opacity={0.9}
      />
      <Line
        points={points}
        stroke={CREAM}
        strokeWidth={width * 0.32}
        tension={0.5}
        lineCap="round"
        opacity={0.4}
      />
    </Group>
  );
}

function bunting(board) {
  const W = board.boardW;
  const left = 12;
  const right = W - 12;
  const sag = 5;
  const stringY = (t) => 14 + sag * 4 * t * (1 - t);

  const points = [];
  for (let i = 0; i <= 24; i += 1) {
    const t = i / 24;
    points.push(left + (right - left) * t, stringY(t));
  }

  const count = board.slotW > 300 ? 9 : 8;
  const colors = [PINK, BUTTER, SKY, MINT, RED];
  const flags = [];
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.5) / count;
    const x = left + (right - left) * t;
    const y = stringY(t);
    flags.push(
      <Line
        key={`flag-${i}`}
        points={[x - 13, y + 1, x + 13, y + 1, x, y + 17]}
        closed
        fill={colors[i % colors.length]}
        stroke={INK}
        strokeWidth={1.2}
        listening={false}
      />
    );
  }

  return (
    <Group listening={false}>
      <Line points={points} stroke={INK} strokeWidth={1.4} tension={0.3} opacity={0.8} />
      {flags}
    </Group>
  );
}

function Background({ board }) {
  const W = board.boardW;
  const H = board.boardH;
  const footerY = H - board.footerH;
  const headerH = board.headerH;

  return (
    <Group listening={false}>
      <Rect x={0} y={0} width={W} height={H} fill={CREAM} />
      <Ellipse
        x={W * 0.9}
        y={headerH * 0.5}
        radiusX={W * 0.32}
        radiusY={headerH * 0.9}
        fill={MINT}
        opacity={0.55}
      />
      <Ellipse
        x={W * 0.08}
        y={H * 0.58}
        radiusX={W * 0.26}
        radiusY={H * 0.07}
        fill={MINT}
        opacity={0.4}
      />
      <Rect x={0} y={footerY} width={W} height={board.footerH} fill={MINT} opacity={0.5} />

      {ribbon([15, 60, 7, H * 0.3, 21, H * 0.46, 8, H * 0.63, 20, H * 0.8, 12, H - 50], PINK, 5)}
      {ribbon(
        [W - 15, 90, W - 7, H * 0.3, W - 21, H * 0.48, W - 8, H * 0.66, W - 20, H * 0.82, W - 13, H - 60],
        BUTTER,
        5
      )}
      {ribbon([34, footerY + 44, 58, footerY + 20, 86, footerY + 48, 112, footerY + 24], SKY, 4)}
      {ribbon(
        [W - 34, footerY + 44, W - 58, footerY + 20, W - 86, footerY + 48, W - 112, footerY + 24],
        PINK,
        4
      )}

      {confettiField(board)}

      {board.slots.map((s, i) => (
        <Rect
          key={`mat-${i}`}
          x={s.x - MAT}
          y={s.y - MAT}
          width={s.w + MAT * 2}
          height={s.h + MAT * 2}
          cornerRadius={7}
          fill="#FFFFFF"
          stroke={LIGHT_ACCENTS[i % 4]}
          strokeWidth={2.5}
          shadowColor={INK}
          shadowBlur={4}
          shadowOffsetY={2}
          shadowOpacity={0.1}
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

  return (
    <Group listening={false}>
      <Rect x={9} y={9} width={W - 18} height={H - 18} stroke={INK} strokeWidth={3} cornerRadius={16} />

      {bunting(board)}

      <Text
        x={0}
        y={44}
        width={W}
        align="center"
        text="TWO OF US"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontStyle="bold"
        fontSize={Math.min(24, headerH * 0.29)}
        letterSpacing={4}
        fill={INK}
      />

      {slots.map((s, i) => {
        const accent = LIGHT_ACCENTS[i % 4];
        return (
          <Group key={`frame-${i}`}>
            <Rect
              x={s.x - MAT}
              y={s.y - MAT}
              width={s.w + MAT * 2}
              height={s.h + MAT * 2}
              cornerRadius={7}
              stroke={INK}
              strokeWidth={1.6}
            />
            <Circle x={s.x - MAT} y={s.y - MAT} radius={4} fill={accent} stroke={INK} strokeWidth={1} />
            <Circle
              x={s.x + s.w + MAT}
              y={s.y + s.h + MAT}
              radius={4}
              fill={accent}
              stroke={INK}
              strokeWidth={1}
            />
          </Group>
        );
      })}

      {slots.map((s, i) => {
        const accent = LIGHT_ACCENTS[i % 4];
        const k = Math.floor(i / 2) % 4;
        const cx = s.x + 13;
        const cy = s.y + 13;
        return (
          <Group key={`num-${i}`}>
            <Circle x={cx} y={cy} radius={9.5} fill={accent} stroke={INK} strokeWidth={1.2} />
            <Text
              x={cx - 9.5}
              y={cy - 4.5}
              width={19}
              align="center"
              text={`0${k + 1}`}
              fontFamily="DM Mono, monospace"
              fontStyle="bold"
              fontSize={7.5}
              fill={INK}
            />
          </Group>
        );
      })}

      <Line
        points={[30, footerY + 6, W - 30, footerY + 6]}
        stroke={INK}
        strokeWidth={1}
        dash={[6, 6]}
        opacity={0.55}
      />
      <Text
        x={0}
        y={footerY + 18}
        width={W}
        align="center"
        text="LET'S CELEBRATE"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontStyle="bold"
        fontSize={Math.min(26, board.footerH * 0.17)}
        letterSpacing={3}
        fill={INK}
      />
      <Text
        x={0}
        y={H - 44}
        width={W}
        align="center"
        text="TWO CITIES  ·  ONE PARTY  ·  8 SHOTS  ·  2026"
        fontFamily="DM Mono, monospace"
        fontSize={8.5}
        letterSpacing={2}
        fill={INK}
        opacity={0.75}
      />
      <Text
        x={0}
        y={H - 26}
        width={W}
        align="center"
        text="CONFETTI NOT INCLUDED  ·  LOVE IS"
        fontFamily="DM Mono, monospace"
        fontSize={8}
        letterSpacing={3}
        fill={INK}
        opacity={0.65}
      />
    </Group>
  );
}

const confetti = {
  id: "confetti",
  label: "Confetti Party",
  Background,
  Chrome,
};

export default confetti;
