// LDR Express ticket: perforated sides punched out of the paper, a dashed tear
// line, a vertical barcode and an "ADMIT TWO" stub.
import { Circle, Group, Line, Rect, Text } from "react-konva";
import { COLORS } from "../../lib/constants.js";

const INK = COLORS.ink;
const CREAM = COLORS.cream;
const BUTTER = COLORS.butter;

const PERF_STEP = 28;
const PERF_R = 10;

function perforations(board) {
  const H = board.boardH;
  const top = 26;
  const bottom = H - 26;
  const nodes = [];
  for (let y = top; y <= bottom; y += PERF_STEP) {
    nodes.push(
      <Circle
        key={`pl-${y}`}
        x={0}
        y={y}
        radius={PERF_R}
        fill="#000000"
        globalCompositeOperation="destination-out"
        listening={false}
      />
    );
    nodes.push(
      <Circle
        key={`pr-${y}`}
        x={board.boardW}
        y={y}
        radius={PERF_R}
        fill="#000000"
        globalCompositeOperation="destination-out"
        listening={false}
      />
    );
  }
  return nodes;
}

function perfRims(board) {
  const H = board.boardH;
  const nodes = [];
  for (let y = 26; y <= H - 26; y += PERF_STEP) {
    nodes.push(
      <Circle
        key={`rl-${y}`}
        x={0}
        y={y}
        radius={PERF_R + 0.7}
        stroke={INK}
        strokeWidth={1}
        opacity={0.35}
        listening={false}
      />
    );
    nodes.push(
      <Circle
        key={`rr-${y}`}
        x={board.boardW}
        y={y}
        radius={PERF_R + 0.7}
        stroke={INK}
        strokeWidth={1}
        opacity={0.35}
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
      <Rect x={0} y={0} width={W} height={H} fill={CREAM} />
      {board.slots.map((s, i) => (
        <Rect
          key={`mat-${i}`}
          x={s.x - 5}
          y={s.y - 5}
          width={s.w + 10}
          height={s.h + 10}
          fill="#FFFFFF"
          stroke={INK}
          strokeWidth={1}
          listening={false}
        />
      ))}
      {perforations(board)}
      {perfRims(board)}
    </Group>
  );
}

const BARCODE = [2, 5, 1, 3, 6, 1, 2, 4, 1, 5, 2, 1, 4, 3, 1, 2, 5, 1, 3, 2, 4, 1];

function barcode(x, y, height) {
  const nodes = [];
  let cursor = x;
  BARCODE.forEach((width, i) => {
    if (i % 2 === 0) {
      nodes.push(
        <Rect
          key={`bar-${i}`}
          x={cursor}
          y={y}
          width={width}
          height={height}
          fill={INK}
          listening={false}
        />
      );
    }
    cursor += width + 2;
  });
  return nodes;
}

function Chrome({ board, slots }) {
  const W = board.boardW;
  const H = board.boardH;
  const headerY = board.headerH;
  const footerY = H - board.footerH;
  const numSize = board.slotW > 300 ? 11 : 9;
  const stubH = Math.max(54, board.footerH - 58);

  return (
    <Group listening={false}>
      <Rect
        x={8}
        y={8}
        width={W - 16}
        height={H - 16}
        stroke={INK}
        strokeWidth={2.5}
      />

      <Text
        x={0}
        y={board.headerH * 0.2}
        width={W}
        align="center"
        text="ADMIT TWO — LDR EXPRESS"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={Math.min(19, board.headerH * 0.23)}
        letterSpacing={3}
        fill={INK}
      />
      <Text
        x={0}
        y={board.headerH * 0.58}
        width={W}
        align="center"
        text="TWO OF US PHOTOBOOTH CO.  ·  ONE WAY"
        fontFamily="DM Mono, monospace"
        fontSize={8}
        letterSpacing={2}
        fill={INK}
        opacity={0.8}
      />

      {/* dashed tear line down the middle + above the footer */}
      <Line
        points={[W / 2, board.headerH + 8, W / 2, footerY - 6]}
        stroke={INK}
        strokeWidth={2}
        dash={[8, 6]}
        opacity={0.8}
      />
      <Line
        points={[20, footerY, W - 20, footerY]}
        stroke={INK}
        strokeWidth={2}
        dash={[8, 6]}
        opacity={0.8}
      />

      {slots.map((s, i) => (
        <Group key={`frame-${i}`}>
          <Rect
            x={s.x - 3}
            y={s.y - 3}
            width={s.w + 6}
            height={s.h + 6}
            stroke={INK}
            strokeWidth={2}
          />
          <Rect x={s.x - 3} y={s.y - 3} width={7} height={7} fill={INK} />
          <Rect
            x={s.x + s.w - 4}
            y={s.y - 3}
            width={7}
            height={7}
            fill={INK}
          />
          <Rect
            x={s.x - 3}
            y={s.y + s.h - 4}
            width={7}
            height={7}
            fill={INK}
          />
          <Rect
            x={s.x + s.w - 4}
            y={s.y + s.h - 4}
            width={7}
            height={7}
            fill={INK}
          />
        </Group>
      ))}

      {slots.map((s, i) => {
        const isA = i % 2 === 0;
        const k = Math.floor(i / 2) % 4;
        return (
          <Text
            key={`num-${i}`}
            x={isA ? s.x + 6 : s.x + s.w - 30}
            y={s.y + s.h - numSize - 7}
            width={24}
            align={isA ? "left" : "right"}
            text={`0${k + 1}`}
            fontFamily="DM Mono, monospace"
            fontStyle="bold"
            fontSize={numSize}
            fill={INK}
            opacity={0.8}
          />
        );
      })}

      {barcode(44, footerY + 26, Math.max(38, stubH - 24))}
      <Text
        x={40}
        y={footerY + 12}
        text={`NO. ${"0008"}`}
        fontFamily="DM Mono, monospace"
        fontSize={8}
        letterSpacing={2}
        fill={INK}
        opacity={0.8}
      />

      <Group x={W - 170} y={footerY + 22}>
        <Rect
          width={124}
          height={stubH}
          fill={BUTTER}
          stroke={INK}
          strokeWidth={2}
          listening={false}
        />
        <Text
          x={8}
          y={10}
          width={108}
          text="ADMIT"
          fontFamily="DM Mono, monospace"
          fontStyle="bold"
          fontSize={11}
          letterSpacing={3}
          fill={INK}
        />
        <Text
          x={8}
          y={26}
          width={108}
          text="TWO"
          fontFamily="DM Mono, monospace"
          fontStyle="bold"
          fontSize={22}
          letterSpacing={4}
          fill={INK}
        />
        <Text
          x={8}
          y={stubH - 22}
          width={108}
          text="A ✈ B  ·  2026"
          fontFamily="DM Mono, monospace"
          fontSize={8}
          letterSpacing={1}
          fill={INK}
        />
      </Group>

      <Text
        x={40}
        y={H - 26}
        text="VALID FOR ONE LONG-DISTANCE HUG"
        fontFamily="DM Mono, monospace"
        fontSize={8}
        letterSpacing={2}
        fill={INK}
        opacity={0.7}
      />
      <Text
        x={0}
        y={headerY - 18}
        width={W}
        align="center"
        text="▶  BOARDING NOW  ▶"
        fontFamily="DM Mono, monospace"
        fontSize={8}
        letterSpacing={3}
        fill={INK}
        opacity={0.65}
      />
    </Group>
  );
}

const ticket = {
  id: "ticket",
  label: "LDR Express",
  Background,
  Chrome,
};

export default ticket;
