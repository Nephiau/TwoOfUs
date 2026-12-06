// Comic panel: butter paper, halftone dots, hard-offset crooked mats, a speech
// bubble and chunky ink borders.
import { Circle, Group, Line, Path, Rect, Star, Text } from "react-konva";
import { COLORS } from "../../lib/constants.js";

const INK = COLORS.ink;
const CREAM = COLORS.cream;
const BUTTER = COLORS.butter;

const DOT_STEP = 44;

function tiltFor(layoutId, i) {
  const row = layoutId === "split" ? Math.floor(i / 4) : Math.floor(i / 2);
  return row % 2 === 0 ? 1.5 : -1.5;
}

function halftone(board) {
  const W = board.boardW;
  const H = board.boardH;
  const nodes = [];
  for (let y = 12, r = 0; y < H; y += DOT_STEP, r += 1) {
    for (let x = 12, c = 0; x < W; x += DOT_STEP, c += 1) {
      nodes.push(
        <Circle
          key={`dot-${r}-${c}`}
          x={x + (r % 2) * (DOT_STEP / 2)}
          y={y}
          radius={3.4}
          fill={INK}
          opacity={0.22}
          listening={false}
        />
      );
    }
  }
  return nodes;
}

function Background({ layout, board, slots }) {
  const W = board.boardW;
  const H = board.boardH;
  return (
    <Group listening={false}>
      <Rect x={0} y={0} width={W} height={H} fill={BUTTER} />
      {halftone(board)}
      {slots.map((s, i) => {
        const tilt = tiltFor(layout.id, i);
        const cx = s.x + s.w / 2;
        const cy = s.y + s.h / 2;
        return (
          <Group key={`panel-${i}`} x={cx} y={cy} rotation={tilt}>
            <Rect
              x={-s.w / 2 - 7 + 7}
              y={-s.h / 2 - 7 + 9}
              width={s.w + 14}
              height={s.h + 14}
              fill={INK}
              listening={false}
            />
            <Rect
              x={-s.w / 2 - 7}
              y={-s.h / 2 - 7}
              width={s.w + 14}
              height={s.h + 14}
              fill={CREAM}
              stroke={INK}
              strokeWidth={3}
              listening={false}
            />
          </Group>
        );
      })}
    </Group>
  );
}

function Chrome({ layout, board, slots }) {
  const W = board.boardW;
  const H = board.boardH;
  const footerY = H - board.footerH;

  const bubbleW = Math.min(420, W * 0.46);
  const bubbleH = 54;
  const bubbleX = W - 26 - bubbleW;
  const bubbleY = 17;

  return (
    <Group listening={false}>
      <Rect
        x={10}
        y={10}
        width={W - 20}
        height={H - 20}
        stroke={INK}
        strokeWidth={4}
      />
      <Rect
        x={16}
        y={16}
        width={W - 32}
        height={H - 32}
        stroke={INK}
        strokeWidth={1}
        opacity={0.4}
      />

      {/* speech bubble */}
      <Path
        data={`M ${bubbleX + bubbleW * 0.14} ${bubbleY + bubbleH - 3} L ${
          bubbleX + bubbleW * 0.08
        } ${bubbleY + bubbleH + 15} L ${bubbleX + bubbleW * 0.34} ${
          bubbleY + bubbleH - 3
        } Z`}
        fill={CREAM}
        stroke={INK}
        strokeWidth={3}
        lineJoin="round"
      />
      <Rect
        x={bubbleX}
        y={bubbleY}
        width={bubbleW}
        height={bubbleH}
        cornerRadius={18}
        fill={CREAM}
        stroke={INK}
        strokeWidth={3}
      />
      <Text
        x={bubbleX}
        y={bubbleY + bubbleH / 2 - 12}
        width={bubbleW}
        align="center"
        text="SYNCED ACROSS MILES!"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontStyle="bold"
        fontSize={20}
        fill={INK}
      />

      {/* action lines on the left of the header */}
      <Line points={[40, 30, 120, 22]} stroke={INK} strokeWidth={3} lineCap="round" />
      <Line points={[40, 42, 108, 38]} stroke={INK} strokeWidth={2} lineCap="round" />
      <Line points={[40, 54, 88, 52]} stroke={INK} strokeWidth={2} lineCap="round" />

      {slots.map((s, i) => {
        const tilt = tiltFor(layout.id, i);
        const cx = s.x + s.w / 2;
        const cy = s.y + s.h / 2;
        return (
          <Group key={`tilt-${i}`} x={cx} y={cy} rotation={tilt}>
            <Rect
              x={-s.w / 2 - 7}
              y={-s.h / 2 - 7}
              width={s.w + 14}
              height={s.h + 14}
              stroke={INK}
              strokeWidth={4}
            />
            <Circle
              x={-s.w / 2 - 7}
              y={-s.h / 2 - 7}
              radius={13}
              fill={BUTTER}
              stroke={INK}
              strokeWidth={2}
            />
            <Text
              x={-s.w / 2 - 20}
              y={-s.h / 2 - 13}
              width={26}
              align="center"
              text={`0${(Math.floor(i / 2) % 4) + 1}`}
              fontFamily="DM Mono, monospace"
              fontStyle="bold"
              fontSize={10}
              fill={INK}
            />
          </Group>
        );
      })}

      <Text
        x={24}
        y={footerY + 10}
        text="PANEL 08"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={10}
        letterSpacing={2}
        fill={INK}
      />
      <Text
        x={W - 24 - 120}
        y={footerY + 10}
        width={120}
        align="right"
        text="TO BE CONTINUED…"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={10}
        letterSpacing={1}
        fill={INK}
      />

      <Star
        x={W - 74}
        y={H - 54}
        numPoints={12}
        innerRadius={18}
        outerRadius={34}
        fill={COLORS.red}
        stroke={INK}
        strokeWidth={2}
        opacity={0.9}
      />
      <Text
        x={W - 74 - 34}
        y={H - 60}
        width={68}
        align="center"
        text="THE END"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={9}
        fill={CREAM}
      />
      <Text
        x={0}
        y={H - 24}
        width={W}
        align="center"
        text="A ✈ B  ·  SAME SKY, DIFFERENT PANEL"
        fontFamily="DM Mono, monospace"
        fontSize={9}
        letterSpacing={2}
        fill={INK}
        opacity={0.75}
      />
    </Group>
  );
}

const comic = {
  id: "comic",
  label: "Comic Panel",
  Background,
  Chrome,
};

export default comic;
