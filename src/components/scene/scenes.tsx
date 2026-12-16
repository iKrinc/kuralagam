import type { ReactNode } from "react";
import { Birds, Grass, Kolam, Palm, Tree } from "./parts";

// The five tiṇai of the Tolkāppiyam (docs/PLAN-v2.md §2a), each with its land and its hour:
// Marutham farmland at dawn, Paalai wasteland at noon, Neythal seashore in the afternoon,
// Mullai forest pasture in the evening, Kurinji mountains at night. Each scene is a stack of
// layers; `depth` drives the parallax (0 = sky, still; 1 = foreground, moves most).

export type SceneId = "marutham" | "paalai" | "neythal" | "mullai" | "kurinji";
export type Layer = { depth: number; node: ReactNode };
type Scene = { sky: [string, string]; layers: Layer[] };

const hills = (d: string, fill: string): ReactNode => <path d={d} fill={fill} />;
const FAR =
  "M0 300 C120 240 220 250 330 270 C450 220 560 230 680 262 C800 214 930 226 1040 258 C1110 240 1160 246 1200 252 V400 H0 Z";
const MID =
  "M0 330 C160 296 300 310 460 322 C620 292 780 300 940 318 C1060 304 1140 308 1200 314 V400 H0 Z";

export const SCENES: Record<SceneId, Scene> = {
  marutham: {
    sky: ["#fbe3c4", "#f6eedb"],
    layers: [
      { depth: 0.1, node: <circle cx="860" cy="250" r="54" fill="#f5c983" opacity="0.85" /> },
      { depth: 0.25, node: hills(FAR, "#e3d6ad") },
      {
        depth: 0.5,
        node: (
          <g>
            {hills(MID, "#cfd9a6")}
            {[338, 352, 366, 380].map((y) => (
              <path
                key={y}
                d={`M0 ${y} C300 ${y - 10} 900 ${y + 8} 1200 ${y - 4}`}
                stroke="#b9c98a"
                strokeWidth="3"
                fill="none"
              />
            ))}
            <path
              d="M560 400 C600 360 700 350 820 344 C900 342 1000 350 1200 340 V400 Z"
              fill="#c9dde0"
            />
            <Tree x={560} y={336} s={1.1} fill="#a7bd7c" />
          </g>
        ),
      },
      {
        depth: 0.85,
        node: (
          <g>
            <path d="M300 380 L330 340 L430 340 L460 380 Z" fill="#c9a874" />
            <path d="M290 344 L380 300 L470 344 Z" fill="#b98f55" />
            <Kolam x={380} y={392} />
            <Palm x={60} y={400} s={1.15} />
            <Palm x={1120} y={400} s={1.3} />
            <Palm x={820} y={400} s={0.95} />
            <Grass fill="#b4c487" />
          </g>
        ),
      },
    ],
  },
  paalai: {
    sky: ["#fae9c2", "#f8f0dc"],
    layers: [
      { depth: 0.08, node: <circle cx="600" cy="90" r="62" fill="#f7d58e" /> },
      { depth: 0.25, node: hills(FAR, "#ecd5a6") },
      {
        depth: 0.5,
        node: (
          <g>
            {hills(
              "M0 340 C200 310 380 350 600 328 C820 306 1000 344 1200 322 V400 H0 Z",
              "#e6c48d",
            )}
            {[200, 480, 760].map((x) => (
              <path
                key={x}
                className="scene-shimmer"
                d={`M${x} 300 q20 -6 40 0 t40 0`}
                stroke="#e9b977"
                strokeWidth="2"
                fill="none"
              />
            ))}
          </g>
        ),
      },
      {
        depth: 0.85,
        node: (
          <g>
            {/* nadukal: a memorial hero stone of the Sangam age */}
            <path d="M420 400 L424 330 Q440 312 456 330 L460 400 Z" fill="#b8a487" />
            <path d="M432 350 h16 M432 362 h16" stroke="#8f7a5c" strokeWidth="2" />
            <g stroke="#9a7a4f" strokeWidth="5" strokeLinecap="round" fill="none">
              <path d="M940 400 L940 330 M940 360 L912 336 M940 350 L968 322 M912 336 L904 318 M968 322 L980 306" />
            </g>
            <Palm x={820} y={400} s={1.1} fill="#8a7550" />
            <Grass fill="#d8b47c" />
          </g>
        ),
      },
    ],
  },
  neythal: {
    sky: ["#f2e6d0", "#e8eee6"],
    layers: [
      { depth: 0.08, node: <circle cx="320" cy="200" r="50" fill="#f4c98f" opacity="0.8" /> },
      { depth: 0.2, node: <rect x="0" y="282" width="1200" height="118" fill="#bcd6d6" /> },
      {
        depth: 0.4,
        node: (
          <g className="scene-waves" stroke="#e8f1ee" strokeWidth="3" fill="none">
            {[300, 322, 346].map((y) => (
              <path
                key={y}
                d={`M0 ${y} q30 -8 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0`}
              />
            ))}
          </g>
        ),
      },
      {
        depth: 0.55,
        node: (
          <g className="scene-boat">
            {/* kattumaram: the log raft of the Coromandel fishers */}
            <path d="M640 318 L760 318 L748 328 L652 328 Z" fill="#8a6a44" />
            <path d="M700 316 L700 250 L746 312 Z" fill="#f3e3c3" />
          </g>
        ),
      },
      {
        depth: 0.85,
        node: (
          <g>
            <path
              d="M0 370 C200 350 420 360 640 372 C860 384 1040 360 1200 366 V400 H0 Z"
              fill="#ecdcb6"
            />
            <Tree x={980} y={372} s={1.2} fill="#9fb882" />
            <Palm x={90} y={400} s={1.2} />
            <Palm x={160} y={400} s={0.9} />
            <Palm x={420} y={400} s={1} />
          </g>
        ),
      },
    ],
  },
  mullai: {
    sky: ["#f2d9c9", "#efe3d3"],
    layers: [
      { depth: 0.08, node: <circle cx="980" cy="300" r="58" fill="#efb48d" opacity="0.8" /> },
      { depth: 0.25, node: hills(FAR, "#d9cfb2") },
      {
        depth: 0.5,
        node: (
          <g>
            {hills(MID, "#bccb98")}
            {[140, 260, 380, 640, 760, 880].map((x, i) => (
              <Tree
                key={x}
                x={x}
                y={330 + (i % 2) * 6}
                s={0.8 + (i % 3) * 0.12}
                fill={i % 2 ? "#a3b680" : "#93a873"}
              />
            ))}
          </g>
        ),
      },
      {
        depth: 0.85,
        node: (
          <g>
            <path
              d="M480 400 C520 370 600 360 700 356"
              stroke="#e3d2ac"
              strokeWidth="16"
              fill="none"
            />
            {/* mullai: wild jasmine */}
            {[60, 1060, 1130].map((x) => (
              <g key={x} transform={`translate(${x} 378)`}>
                <circle r="22" fill="#8fa66f" />
                {[
                  [-8, -8],
                  [8, -10],
                  [0, 4],
                  [12, 6],
                  [-12, 6],
                ].map(([dx, dy]) => (
                  <circle key={`${dx}${dy}`} cx={dx} cy={dy} r="3.4" fill="#fbf6e9" />
                ))}
              </g>
            ))}
            <Grass fill="#9db47c" />
          </g>
        ),
      },
    ],
  },
  kurinji: {
    sky: ["#d9d6e6", "#ebe4dc"],
    layers: [
      {
        depth: 0.05,
        node: (
          <g>
            <circle cx="900" cy="110" r="40" fill="#f6efd9" />
            {[
              [150, 60],
              [300, 120],
              [460, 50],
              [620, 140],
              [720, 70],
              [1080, 160],
              [1010, 60],
            ].map(([x, y]) => (
              <circle key={x} className="scene-star" cx={x} cy={y} r="2.2" fill="#fbf6e9" />
            ))}
          </g>
        ),
      },
      {
        depth: 0.2,
        node: hills(
          "M0 320 L180 170 L300 250 L460 120 L620 260 L760 160 L920 270 L1060 190 L1200 250 V400 H0 Z",
          "#c7c3d4",
        ),
      },
      {
        depth: 0.45,
        node: (
          <g>
            {hills(
              "M0 340 L220 250 L380 320 L560 230 L760 330 L960 260 L1200 320 V400 H0 Z",
              "#aebba8",
            )}
            <path
              d="M556 236 C560 290 552 330 560 400"
              stroke="#e8eef0"
              strokeWidth="8"
              fill="none"
              opacity="0.8"
            />
          </g>
        ),
      },
      {
        depth: 0.85,
        node: (
          <g>
            {/* kurinji: the blue Strobilanthes that blooms on the hills */}
            {[70, 150, 1050, 1140].map((x) => (
              <g key={x} transform={`translate(${x} 376)`}>
                <circle r="24" fill="#90a483" />
                {[
                  [-8, -10],
                  [6, -14],
                  [12, -2],
                  [-12, 0],
                  [0, -4],
                ].map(([dx, dy]) => (
                  <circle key={`${dx}${dy}`} cx={dx} cy={dy} r="4" fill="#a8b4e0" />
                ))}
              </g>
            ))}
            <Grass fill="#93a684" />
          </g>
        ),
      },
    ],
  },
};

/** Birds fly in every scene but the night one. */
export const birdsFor = (id: SceneId): Layer | null =>
  id === "kurinji" ? null : { depth: 0.3, node: <Birds y={120} /> };
