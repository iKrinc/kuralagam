// Small vector pieces shared by the five landscape scenes (src/components/scene/scenes.tsx).
// All original drawings; colours are soft pigment tones from the olai palette.

/** Palmyra palm (பனை), the tree of Tamil land and the source of the olai leaf itself. */
export function Palm({
  x,
  y,
  s = 1,
  fill = "#7b6a48",
}: {
  x: number;
  y: number;
  s?: number;
  fill?: string;
}) {
  const fronds = [-80, -55, -30, -8, 14, 36, 60, 84];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      <path d="M-4 0 C-6 -60 -2 -120 4 -170 L9 -170 C4 -120 3 -60 5 0 Z" />
      {fronds.map((a) => (
        <path
          key={a}
          transform={`translate(6 -172) rotate(${a})`}
          d="M0 0 C10 -14 18 -34 14 -52 L8 -50 L4 -40 L-2 -50 L-8 -46 C-10 -30 -6 -12 0 0 Z"
        />
      ))}
      <circle cx="6" cy="-168" r="7" fill="#5e5034" />
    </g>
  );
}

/** A rounded broadleaf tree (marutham, punnai, forest trees). */
export function Tree({
  x,
  y,
  s = 1,
  fill,
  trunk = "#8a6a44",
}: {
  x: number;
  y: number;
  s?: number;
  fill: string;
  trunk?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-4 0 L-3 -40 L3 -40 L4 0 Z" fill={trunk} />
      <circle cx="0" cy="-58" r="26" fill={fill} />
      <circle cx="-20" cy="-44" r="18" fill={fill} />
      <circle cx="20" cy="-46" r="19" fill={fill} />
    </g>
  );
}

/** A flight of birds drifting across the sky. */
export function Birds({ y, stroke = "#6b5a45" }: { y: number; stroke?: string }) {
  const flock = [
    [0, 0, 1],
    [34, 12, 0.8],
    [-28, 16, 0.7],
    [62, 26, 0.6],
  ] as const;
  return (
    <g className="scene-birds" stroke={stroke} strokeWidth="2.4" fill="none" strokeLinecap="round">
      {flock.map(([dx, dy, s]) => (
        <path
          key={dx}
          transform={`translate(${200 + dx} ${y + dy}) scale(${s})`}
          d="M-12 0 Q-6 -8 0 0 Q6 -8 12 0"
        />
      ))}
    </g>
  );
}

/** Grass tufts along the bottom edge, drawn once and tiled. */
export function Grass({ fill, y = 400 }: { fill: string; y?: number }) {
  const blades = Array.from({ length: 40 }, (_, i) => i * 31);
  return (
    <g fill={fill}>
      <rect x="0" y={y - 14} width="1200" height="14" />
      {blades.map((bx) => (
        <path
          key={bx}
          d={`M${bx} ${y - 12} q4 -22 10 -30 q-2 18 2 30 q6 -16 14 -20 q-6 12 -6 20 Z`}
        />
      ))}
    </g>
  );
}

/** A kolam of dots and loops, drawn on the threshold at dawn. */
export function Kolam({ x, y, stroke = "#fbf6e9" }: { x: number; y: number; stroke?: string }) {
  const dots = [-16, 0, 16];
  return (
    <g
      transform={`translate(${x} ${y}) scale(1 0.42)`}
      stroke={stroke}
      fill="none"
      strokeWidth="2.2"
    >
      <path d="M0 -30 C22 -30 30 -8 0 0 C-30 8 -22 30 0 30 C22 30 30 8 0 0 C-30 -8 -22 -30 0 -30 Z" />
      <circle r="34" />
      {dots.flatMap((dx) =>
        dots.map((dy) => <circle key={`${dx}${dy}`} cx={dx} cy={dy} r="1.8" fill={stroke} />),
      )}
    </g>
  );
}
