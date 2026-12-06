// Instant-photo sheet: every frame is a white instant card with a deep chin,
// washi tape on the top corners and a hand-scrawled date. Pale desk ground,
// soft card shadows, no photo is ever drawn here — Background owns the desk and
// the card stock, Chrome draws card edges, tape, dates and the footer keepsakes.
import { Circle, Group, Line, Path, Rect, Text } from "react-konva";
import { COLORS } from "../../lib/constants.js";

const INK = COLORS.ink;
const CREAM = COLORS.cream;
const PINK = COLORS.pink;
const MINT = COLORS.mint;
const BUTTER = COLORS.butter;
const SKY = COLORS.sky;

const DESK = "#D6E2E6";
const CARD = "#FFFFFF";
const HAIR = "#CFC8B8";
const PAD = 4;

const TAPES = [PINK, MINT, BUTTER, SKY];
const DATES = ["12.24", "12.24", "12.31", "01.01"];

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Instant-card rect around a slot. The top/side border is a constant 4 px; the
 * chin is whatever is left of the vertical pitch, so cards in the same column
 * never overlap. The last photo row has spare room above the caption and gets a
 * deeper chin, which is where a real instant print looks heaviest.
 */
function cardGeometry(board, s) {
  const footerY = board.boardH - board.footerH;
  const hasRowBelow = board.slots.some((other) => other.y > s.y + 1);
  const pitch = board.slotH + board.gap;
  const stackRoom = hasRowBelow ? pitch : footerY - s.y + board.gap * 0.4;
  const chinCap = board.slotW > 300 ? 24 : 20;
  const chin = Math.max(8, Math.min(stackRoom - PAD - s.h - 4, chinCap));
  return {
    x: s.x - PAD,
    y: s.y - PAD,
    w: s.w + PAD * 2,
    h: s.h + PAD + chin,
    chin,
  };
}

function deskDust(board) {
  const W = board.boardW;
  const H = board.boardH;
  const rand = makeRng(5150);
  const nodes = [];
  for (let i = 0; i < 46; i += 1) {
    nodes.push(
      <Circle
        key={`dust-${i}`}
        x={12 + rand() * (W - 24)}
        y={10 + rand() * (H - 20)}
        radius={0.7 + rand() * 0.6}
        fill={INK}
        opacity={0.06}
        listening={false}
      />
    );
  }
  return nodes;
}

function tape(cx, cy, w, h, color, rotation) {
  return (
    <Group x={cx} y={cy} rotation={rotation} listening={false}>
      <Rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        fill={color}
        opacity={0.82}
        stroke={INK}
        strokeWidth={0.5}
        strokeOpacity={0.2}
      />
      <Line points={[-w / 2 + 3, -h / 2 + 3, w / 2 - 3, -h / 2 + 3]} stroke={CREAM} strokeWidth={0.8} opacity={0.5} />
      <Line points={[-w / 2 + 3, h / 2 - 3, w / 2 - 3, h / 2 - 3]} stroke={CREAM} strokeWidth={0.8} opacity={0.5} />
    </Group>
  );
}

function heart(x, y, size, fill, opacity) {
  return (
    <Group x={x} y={y} scaleX={size / 24} scaleY={size / 24} opacity={opacity} listening={false}>
      <Path
        data="M12 21C8 17 2 12.5 2 7.5C2 4.5 4.3 2.5 7 2.5C9.2 2.5 11.1 3.9 12 5.6C12.9 3.9 14.8 2.5 17 2.5C19.7 2.5 22 4.5 22 7.5C22 12.5 16 17 12 21Z"
        fill={fill}
        stroke={INK}
        strokeWidth={1.6}
      />
    </Group>
  );
}

function cardStack(W, footerY) {
  const baseX = W - 152;
  const baseY = footerY + 26;
  return (
    <Group listening={false}>
      <Group x={baseX + 26} y={baseY + 12} rotation={9}>
        <Rect
          width={62}
          height={76}
          fill={CARD}
          stroke={HAIR}
          strokeWidth={1}
          shadowColor={INK}
          shadowBlur={5}
          shadowOpacity={0.14}
        />
      </Group>
      <Group x={baseX} y={baseY} rotation={-4}>
        <Rect
          width={62}
          height={76}
          fill={CARD}
          stroke={HAIR}
          strokeWidth={1}
          shadowColor={INK}
          shadowBlur={5}
          shadowOpacity={0.16}
        />
        <Rect x={5} y={5} width={52} height={44} fill="#E9EEF0" />
        <Rect x={5} y={54} width={30} height={3} fill={HAIR} opacity={0.8} />
      </Group>
      <Text
        x={baseX - 14}
        y={baseY + 82}
        text="8 / 8"
        fontFamily="DM Mono, monospace"
        fontSize={7}
        letterSpacing={2}
        fill={INK}
        opacity={0.5}
      />
    </Group>
  );
}

function Background({ board }) {
  const W = board.boardW;
  const H = board.boardH;

  return (
    <Group listening={false}>
      <Rect x={0} y={0} width={W} height={H} fill={DESK} />
      {/* broad desk light streaks, kept under the cards */}
      <Line points={[-60, H * 0.2, W + 60, -H * 0.02]} stroke={CREAM} strokeWidth={64} opacity={0.3} />
      <Line points={[-60, H * 0.62, W + 60, H * 0.4]} stroke={CREAM} strokeWidth={40} opacity={0.22} />
      {deskDust(board)}

      {board.slots.map((s, i) => {
        const c = cardGeometry(board, s);
        return (
          <Rect
            key={`card-${i}`}
            x={c.x}
            y={c.y}
            width={c.w}
            height={c.h}
            fill={CARD}
            cornerRadius={1.5}
            shadowColor={INK}
            shadowBlur={9}
            shadowOffsetY={4}
            shadowOpacity={0.22}
            listening={false}
          />
        );
      })}
    </Group>
  );
}

function Chrome({ board, slots }) {
  const W = board.boardW;
  const H = board.boardH;
  const headerH = board.headerH;
  const footerY = H - board.footerH;
  const titleSize = Math.min(30, headerH * 0.36);
  const dateSize = board.slotW > 300 ? 10 : 8;
  const numberSize = board.slotW > 300 ? 8 : 7;
  const tapeW = board.slotW > 300 ? 46 : 34;
  const tapeH = tapeW * 0.32;

  return (
    <Group listening={false}>
      {/* header */}
      <Text
        x={0}
        y={8}
        width={W}
        align="center"
        text="the two of us"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontStyle="bold"
        fontSize={titleSize}
        fill={INK}
      />
      <Text
        x={30}
        y={14}
        text="INSTANT FILM"
        fontFamily="DM Mono, monospace"
        fontSize={7}
        letterSpacing={2}
        fill={INK}
        opacity={0.55}
      />
      <Text
        x={W - 30 - 80}
        y={14}
        width={80}
        align="right"
        text="ISO 600"
        fontFamily="DM Mono, monospace"
        fontSize={7}
        letterSpacing={2}
        fill={INK}
        opacity={0.55}
      />
      <Text
        x={0}
        y={headerH * 0.6}
        width={W}
        align="center"
        text="8 FRAMES  ·  TWO CITIES  ·  DEVELOPED ACROSS MILES"
        fontFamily="DM Mono, monospace"
        fontSize={8}
        letterSpacing={2}
        fill={INK}
        opacity={0.7}
      />

      {/* card edges, tape and hand-scrawled dates */}
      {slots.map((s, i) => {
        const c = cardGeometry(board, s);
        return (
          <Group key={`card-line-${i}`}>
            <Rect
              x={c.x}
              y={c.y}
              width={c.w}
              height={c.h}
              stroke={HAIR}
              strokeWidth={1}
            />
            <Rect
              x={s.x - 0.5}
              y={s.y - 0.5}
              width={s.w + 1}
              height={s.h + 1}
              stroke={HAIR}
              strokeWidth={0.8}
              opacity={0.8}
            />
          </Group>
        );
      })}

      {slots.map((s, i) => {
        const c = cardGeometry(board, s);
        const k = Math.floor(i / 2) % 4;
        return (
          <Group key={`tape-${i}`}>
            {tape(c.x + 1, c.y + 6, tapeW, tapeH, TAPES[k % 4], -8)}
            {tape(c.x + c.w - 1, c.y + 6, tapeW, tapeH, TAPES[(k + 2) % 4], 8)}
          </Group>
        );
      })}

      {slots.map((s, i) => {
        const c = cardGeometry(board, s);
        const k = Math.floor(i / 2) % 4;
        const chinTop = s.y + s.h;
        return (
          <Group key={`chin-${i}`}>
            <Text
              x={c.x + 10}
              y={chinTop + (c.chin - dateSize) / 2}
              text={DATES[k]}
              fontFamily="Bricolage Grotesque, system-ui, sans-serif"
              fontStyle="bold"
              fontSize={dateSize}
              rotation={-4}
              fill={INK}
              opacity={0.8}
            />
            <Text
              x={c.x + c.w - 40}
              y={chinTop + (c.chin - numberSize) / 2}
              width={32}
              align="right"
              text={`0${k + 1}`}
              fontFamily="DM Mono, monospace"
              fontSize={numberSize}
              fill={INK}
              opacity={0.45}
            />
          </Group>
        );
      })}

      {/* caption footer */}
      <Line
        points={[30, footerY + 4, W - 30, footerY + 4]}
        stroke={HAIR}
        strokeWidth={1}
        dash={[4, 5]}
      />
      <Text
        x={40}
        y={footerY + 22}
        text="with love, from two cities"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontStyle="bold"
        fontSize={Math.min(22, board.footerH * 0.15)}
        fill={INK}
      />
      <Text
        x={42}
        y={footerY + 52}
        text="POLAROID-TYPE INSTANT  ·  8 FRAMES  ·  DEVELOPED 2026"
        fontFamily="DM Mono, monospace"
        fontSize={8}
        letterSpacing={1}
        fill={INK}
        opacity={0.7}
      />
      {heart(42, footerY + 78, 18, PINK, 1)}
      <Text
        x={70}
        y={footerY + 80}
        text="KEEP IN A DRY PLACE  ·  DO NOT SHAKE"
        fontFamily="DM Mono, monospace"
        fontSize={7}
        letterSpacing={1}
        fill={INK}
        opacity={0.6}
      />
      <Text
        x={0}
        y={H - 24}
        width={W}
        align="center"
        text="ONE SHEET  ·  EIGHT MOMENTS  ·  TWO CITIES"
        fontFamily="DM Mono, monospace"
        fontSize={8}
        letterSpacing={3}
        fill={INK}
        opacity={0.65}
      />
      {cardStack(W, footerY)}
    </Group>
  );
}

const polaroid = {
  id: "polaroid",
  label: "Instant Polaroid",
  Background,
  Chrome,
};

export default polaroid;
