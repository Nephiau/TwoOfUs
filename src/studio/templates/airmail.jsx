// Air-mail postcard: white stock, red/blue diagonal stripe perimeter, circular
// postmark and cancellation waves.
import { Circle, Group, Line, Path, Rect, Text } from "react-konva";
import { COLORS } from "../../lib/constants.js";
import { partnerBounds } from "../slots.js";

const INK = COLORS.ink;
const RED = COLORS.red;
const BLUE = COLORS.blue;
const WHITE = "#FFFFFF";

const BAND = 20;
const BAND_INSET = 10;

function stripes(board) {
  const W = board.boardW;
  const H = board.boardH;
  const outer = BAND_INSET + BAND;
  const nodes = [];

  const pushLines = (clip, vertical) => {
    const result = [];
    if (!vertical) {
      let i = 0;
      for (let x = -40; x < W + 40; x += 16, i += 1) {
        result.push(
          <Line
            key={`h${clip.clipY}-${x}`}
            points={[x, clip.clipY + BAND, x + BAND, clip.clipY]}
            stroke={i % 2 === 0 ? RED : BLUE}
            strokeWidth={7}
            listening={false}
          />
        );
      }
    } else {
      let i = 0;
      for (let y = -40; y < H + 40; y += 16, i += 1) {
        result.push(
          <Line
            key={`v${clip.clipX}-${y}`}
            points={[clip.clipX, y, clip.clipX + BAND, y + BAND]}
            stroke={i % 2 === 0 ? RED : BLUE}
            strokeWidth={7}
            listening={false}
          />
        );
      }
    }
    return (
      <Group
        clipX={clip.clipX}
        clipY={clip.clipY}
        clipWidth={clip.clipWidth}
        clipHeight={clip.clipHeight}
        listening={false}
      >
        {result}
      </Group>
    );
  };

  nodes.push(
    pushLines(
      {
        clipX: BAND_INSET,
        clipY: BAND_INSET,
        clipWidth: W - BAND_INSET * 2,
        clipHeight: BAND,
      },
      false
    )
  );
  nodes.push(
    pushLines(
      {
        clipX: BAND_INSET,
        clipY: H - outer,
        clipWidth: W - BAND_INSET * 2,
        clipHeight: BAND,
      },
      false
    )
  );
  nodes.push(
    pushLines(
      {
        clipX: BAND_INSET,
        clipY: outer,
        clipWidth: BAND,
        clipHeight: H - outer * 2,
      },
      true
    )
  );
  nodes.push(
    pushLines(
      {
        clipX: W - outer,
        clipY: outer,
        clipWidth: BAND,
        clipHeight: H - outer * 2,
      },
      true
    )
  );
  return nodes;
}

function Background({ board }) {
  const W = board.boardW;
  const H = board.boardH;
  return (
    <Group listening={false}>
      <Rect x={0} y={0} width={W} height={H} fill={WHITE} />
      {/* faint airmail paper lines behind the shots */}
      {Array.from({ length: 14 }, (_, i) => (
        <Line
          key={`paper-${i}`}
          points={[0, ((i + 1) * H) / 15, W, ((i + 1) * H) / 15]}
          stroke={BLUE}
          strokeWidth={1}
          opacity={0.08}
          listening={false}
        />
      ))}
      {board.slots.map((s, i) => (
        <Rect
          key={`mat-${i}`}
          x={s.x - 5}
          y={s.y - 5}
          width={s.w + 10}
          height={s.h + 10}
          fill={WHITE}
          stroke={INK}
          strokeWidth={1}
          listening={false}
        />
      ))}
      {stripes(board)}
    </Group>
  );
}

function plane(cx, cy) {
  return [
    <Line
      key="body"
      points={[cx - 9, cy + 1, cx + 9, cy - 4, cx + 2, cy + 1, cx + 9, cy + 5]}
      closed
      fill={INK}
      listening={false}
    />,
    <Line
      key="wing"
      points={[cx - 1, cy + 1, cx + 2, cy - 9, cx + 5, cy + 1]}
      stroke={INK}
      strokeWidth={2}
      closed
      listening={false}
    />,
  ];
}

function Chrome({ board, slots }) {
  const W = board.boardW;
  const H = board.boardH;
  const headerY = board.headerH;
  const footerY = H - board.footerH;
  const numSize = board.slotW > 300 ? 12 : 10;
  const bounds = partnerBounds(board);

  const cx = W - 118;
  const cy = board.headerH * 0.5;
  const radius = Math.min(34, board.headerH * 0.4);

  const waveStart = cx - radius - 168;
  const waveEnd = cx - radius - 10;

  return (
    <Group listening={false}>
      <Rect
        x={7}
        y={7}
        width={W - 14}
        height={H - 14}
        stroke={INK}
        strokeWidth={3}
      />

      <Text
        x={40}
        y={board.headerH * 0.24}
        text="PAR AVION"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={15}
        letterSpacing={5}
        fill={INK}
      />
      <Text
        x={40}
        y={board.headerH * 0.58}
        text="LDR POST  ·  TWO OF US"
        fontFamily="DM Mono, monospace"
        fontSize={9}
        letterSpacing={2}
        fill={INK}
        opacity={0.75}
      />

      {/* cancellation waves */}
      {[0, 1, 2].map((row) => {
        const y = cy - 16 + row * 15;
        let d = `M ${waveStart} ${y}`;
        for (let x = waveStart; x + 16 <= waveEnd; x += 16) {
          d += " q 8 -7 16 0";
        }
        return (
          <Path
            key={`wave-${row}`}
            data={d}
            stroke={INK}
            strokeWidth={1.6}
            lineCap="round"
            listening={false}
          />
        );
      })}

      {/* circular postmark */}
      <Circle
        x={cx}
        y={cy}
        radius={radius}
        stroke={INK}
        strokeWidth={2}
        listening={false}
      />
      <Circle
        x={cx}
        y={cy}
        radius={radius - 5}
        stroke={INK}
        strokeWidth={1}
        dash={[3, 3]}
        listening={false}
      />
      <Text
        x={cx - radius + 6}
        y={cy - radius + 9}
        width={radius * 2 - 12}
        align="center"
        text="CITY A"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={8}
        letterSpacing={1}
        fill={INK}
      />
      {plane(cx, cy - 1)}
      <Text
        x={cx - radius + 6}
        y={cy + 6}
        width={radius * 2 - 12}
        align="center"
        text="CITY B"
        fontFamily="DM Mono, monospace"
        fontStyle="bold"
        fontSize={8}
        letterSpacing={1}
        fill={INK}
      />
      <Text
        x={cx - radius + 6}
        y={cy + 20}
        width={radius * 2 - 12}
        align="center"
        text="AIR MAIL"
        fontFamily="DM Mono, monospace"
        fontSize={6}
        letterSpacing={1}
        fill={INK}
        opacity={0.8}
      />

      <Text
        x={bounds.a.x}
        y={headerY - 17}
        text="FROM A  ·  4 SHOTS"
        fontFamily="DM Mono, monospace"
        fontSize={9}
        letterSpacing={1}
        fill={INK}
      />
      <Text
        x={bounds.b.x + bounds.b.w - 120}
        y={headerY - 17}
        width={120}
        align="right"
        text="TO B  ·  4 SHOTS"
        fontFamily="DM Mono, monospace"
        fontSize={9}
        letterSpacing={1}
        fill={INK}
      />

      {slots.map((s, i) => (
        <Rect
          key={`frame-${i}`}
          x={s.x - 2}
          y={s.y - 2}
          width={s.w + 4}
          height={s.h + 4}
          stroke={INK}
          strokeWidth={1.5}
        />
      ))}

      {slots.map((s, i) => (
        <Text
          key={`num-${i}`}
          x={i % 2 === 0 ? s.x + 4 : s.x + s.w - 20}
          y={s.y + s.h - numSize - 6}
          width={16}
          align={i % 2 === 0 ? "left" : "right"}
          text={`0${(Math.floor(i / 2) % 4) + 1}`}
          fontFamily="DM Mono, monospace"
          fontStyle="bold"
          fontSize={numSize}
          fill={INK}
          opacity={0.65}
        />
      ))}

      <Group x={W - 168} y={footerY + 20}>
        <Rect
          width={126}
          height={Math.max(58, board.footerH - 56)}
          stroke={INK}
          strokeWidth={2}
          dash={[5, 4]}
          listening={false}
        />
        <Text
          x={8}
          y={8}
          text="TWO OF US"
          fontFamily="DM Mono, monospace"
          fontStyle="bold"
          fontSize={10}
          letterSpacing={1}
          fill={INK}
        />
        <Text
          x={8}
          y={Math.max(58, board.footerH - 56) - 20}
          text="AIR MAIL · 2026"
          fontFamily="DM Mono, monospace"
          fontSize={7}
          letterSpacing={1}
          fill={INK}
          opacity={0.8}
        />
        {plane(98, 27)}
        <Text
          x={8}
          y={26}
          text="A ✈ B"
          fontFamily="DM Mono, monospace"
          fontSize={10}
          fill={INK}
        />
      </Group>

      <Text
        x={40}
        y={H - 28}
        text="SENT ACROSS THE SEA"
        fontFamily="DM Mono, monospace"
        fontSize={8}
        letterSpacing={2}
        fill={INK}
        opacity={0.7}
      />
    </Group>
  );
}

const airmail = {
  id: "airmail",
  label: "Air-Mail Postcard",
  Background,
  Chrome,
};

export default airmail;
