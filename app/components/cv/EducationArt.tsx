// The Education illustration, drawn for this site: a pink isometric
// platform with a laptop showing a small dashboard, a gear and a cube on it,
// and icons floating around (a cloud with a lock, an envelope, a progress
// badge, small cubes). Floating parts use .edu-float (see globals.css; they
// stand still for reduced motion). Purely decorative.

type Point = [number, number];

const add = (p: Point, q: Point, k = 1): Point => [
  p[0] + q[0] * k,
  p[1] + q[1] * k,
];
const pts = (...points: Point[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

// The platform: a diamond seen from above-left. L = left corner;
// a = toward the back-right corner, b = toward the front-right corner.
const L: Point = [60, 215];
const A_AXIS: Point = [150, -75];
const B_AXIS: Point = [150, 75];
const PLAT = (p: number, q: number): Point => add(add(L, A_AXIS, p), B_AXIS, q);
const SLAB = 18; // pink slab thickness
const UNDER = 14; // purple layer under it

// The laptop, standing on the platform, in real-life proportions: the base
// is about 1.43 times wider than deep (q is the width, p the depth), and the
// open screen is about as tall as the base is deep (closed, it covers it).
const LIFT: Point = [0, -6];
const BASE = (p: number, q: number): Point =>
  add(PLAT(0.3 + p * 0.52, 0.12 + q * 0.75), LIFT);
// Up, and leaning slightly back (toward the back corner).
const RISE: Point = [12, -82];
const SCR = (q: number, h: number): Point => add(BASE(1, q), RISE, h);
const quad = (p0: number, q0: number, p1: number, q1: number) =>
  pts(BASE(p0, q0), BASE(p1, q0), BASE(p1, q1), BASE(p0, q1));
const scrQuad = (q0: number, h0: number, q1: number, h1: number) =>
  pts(SCR(q0, h0), SCR(q1, h0), SCR(q1, h1), SCR(q0, h1));

// A full keyboard: 5 rows of 14 keys, at the back half of the base.
const keys: string[] = [];
const KEY_ROWS = 5;
const KEY_COLS = 14;
for (let row = 0; row < KEY_ROWS; row++) {
  for (let col = 0; col < KEY_COLS; col++) {
    const h = 0.46 / KEY_ROWS;
    const w = 0.88 / KEY_COLS;
    const p0 = 0.46 + row * h;
    const q0 = 0.06 + col * w;
    keys.push(quad(p0 + 0.012, q0 + 0.006, p0 + h - 0.012, q0 + w - 0.006));
  }
}

// A gear lying on the platform (flattened circle with teeth).
function gearPath(cx: number, cy: number, r: number, teeth: number) {
  const parts: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const angle = (Math.PI * i) / teeth;
    const radius = i % 2 === 0 ? r : r * 0.78;
    const half = Math.PI / teeth / 2;
    for (const da of [-half, half]) {
      const x = cx + radius * Math.cos(angle + da);
      const y = cy + radius * 0.5 * Math.sin(angle + da);
      parts.push(
        `${parts.length === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`,
      );
    }
  }
  return parts.join(" ") + " Z";
}

// An isometric cube with its top-front corner at (x, y).
function Cube({
  x,
  y,
  s,
  colors,
}: {
  x: number;
  y: number;
  s: number;
  colors: [string, string, string];
}) {
  const top: Point = [x, y - s];
  return (
    <g>
      <polygon
        points={pts(
          top,
          [x + s, y - s * 1.5],
          [x, y - s * 2],
          [x - s, y - s * 1.5],
        )}
        fill={colors[0]}
      />
      <polygon
        points={pts(top, [x - s, y - s * 1.5], [x - s, y - s * 0.5], [x, y])}
        fill={colors[1]}
      />
      <polygon
        points={pts(top, [x + s, y - s * 1.5], [x + s, y - s * 0.5], [x, y])}
        fill={colors[2]}
      />
    </g>
  );
}

const TEAL: [string, string, string] = ["#67e8f9", "#0891b2", "#0e7490"];
const BLUE: [string, string, string] = ["#a5b4fc", "#6366f1", "#4338ca"];
const PINK: [string, string, string] = ["#f9a8d4", "#db2777", "#9d174d"];

export default function EducationArt({ className }: { className?: string }) {
  const gear = PLAT(0.12, 0.84);
  // The cube and the gear sit on free corners of the platform, in front of
  // the laptop, so nothing overlaps it.
  const cube = PLAT(0.13, 0.13);
  return (
    <svg
      data-art="education"
      viewBox="0 0 420 340"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="edu-top" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f472b6" />
          <stop offset="100%" stopColor="#e11d48" />
        </linearGradient>
        <linearGradient id="edu-lid" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#6d28d9" />
        </linearGradient>
        <linearGradient id="edu-screen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>
        <linearGradient id="edu-base" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ddd6fe" />
          <stop offset="100%" stopColor="#8b5cf6" />
        </linearGradient>
        <radialGradient id="edu-glow">
          <stop offset="0%" stopColor="#db2777" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#db2777" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="210" cy="250" rx="200" ry="80" fill="url(#edu-glow)" />

      {/* Dotted lines from the floating icons to the laptop */}
      <g
        stroke="#a78bfa"
        strokeWidth="1.5"
        strokeDasharray="3 5"
        fill="none"
        opacity="0.6"
      >
        {(
          [
            [[96, 112], SCR(0, 0.6)],
            [[318, 78], SCR(0.75, 0.95)],
            [[350, 160], SCR(1, 0.45)],
          ] as [Point, Point][]
        ).map(([from, to]) => {
          const mid: Point = [
            (from[0] + to[0]) / 2,
            Math.max(from[1], to[1]) + 12,
          ];
          return (
            <path
              key={from.join()}
              d={`M${from[0]} ${from[1]} Q${mid[0]} ${mid[1]} ${to[0].toFixed(1)} ${to[1].toFixed(1)}`}
            />
          );
        })}
      </g>

      {/* Platform: purple layer, then the pink slab with rounded corners */}
      <g strokeLinejoin="round" strokeWidth="16">
        <polygon
          points={pts(
            add(PLAT(0, 0), [0, SLAB + UNDER]),
            add(PLAT(0, 1), [0, SLAB + UNDER]),
            add(PLAT(1, 1), [0, SLAB + UNDER]),
            add(PLAT(1, 0), [0, SLAB + UNDER]),
          )}
          fill="#4c1d95"
          stroke="#4c1d95"
        />
        <polygon
          points={pts(
            PLAT(0, 0),
            PLAT(0, 1),
            add(PLAT(0, 1), [0, SLAB + UNDER]),
            add(PLAT(0, 0), [0, SLAB + UNDER]),
          )}
          fill="#5b21b6"
          stroke="#5b21b6"
        />
        <polygon
          points={pts(
            PLAT(0, 1),
            PLAT(1, 1),
            add(PLAT(1, 1), [0, SLAB + UNDER]),
            add(PLAT(0, 1), [0, SLAB + UNDER]),
          )}
          fill="#4c1d95"
          stroke="#4c1d95"
        />
        <polygon
          points={pts(
            PLAT(0, 0),
            PLAT(0, 1),
            add(PLAT(0, 1), [0, SLAB]),
            add(PLAT(0, 0), [0, SLAB]),
          )}
          fill="#be185d"
          stroke="#be185d"
        />
        <polygon
          points={pts(
            PLAT(0, 1),
            PLAT(1, 1),
            add(PLAT(1, 1), [0, SLAB]),
            add(PLAT(0, 1), [0, SLAB]),
          )}
          fill="#9d174d"
          stroke="#9d174d"
        />
        <polygon
          points={pts(PLAT(0, 0), PLAT(0, 1), PLAT(1, 1), PLAT(1, 0))}
          fill="url(#edu-top)"
          stroke="url(#edu-top)"
        />
      </g>
      {/* A thin light edge on the platform */}
      <polygon
        points={pts(PLAT(0, 0), PLAT(0, 1), PLAT(1, 1), PLAT(1, 0))}
        fill="none"
        stroke="#fbcfe8"
        strokeOpacity="0.35"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Cube and gear on the platform */}
      <Cube x={cube[0]} y={cube[1]} s={14} colors={TEAL} />
      <path d={gearPath(gear[0], gear[1] + 4, 24, 9)} fill="#4c1d95" />
      <path d={gearPath(gear[0], gear[1], 24, 9)} fill="#8b5cf6" />
      <ellipse cx={gear[0]} cy={gear[1]} rx="8" ry="4" fill="#4c1d95" />

      {/* Laptop: screen lid (with a thin bezel around the display), a small
          dashboard on the display, the hinge, then the base */}
      <polygon
        data-part="screen-lid"
        points={pts(BASE(1, 0), BASE(1, 1), SCR(1, 1), SCR(0, 1))}
        fill="url(#edu-lid)"
      />
      <polygon points={scrQuad(0.035, 0.06, 0.965, 0.94)} fill="#1e1b4b" />
      <polygon
        points={scrQuad(0.05, 0.09, 0.95, 0.91)}
        fill="url(#edu-screen)"
      />
      <polygon points={scrQuad(0.08, 0.8, 0.92, 0.9)} fill="#4338ca" />
      <polygon points={scrQuad(0.1, 0.12, 0.17, 0.45)} fill="#22d3ee" />
      <polygon points={scrQuad(0.2, 0.12, 0.27, 0.62)} fill="#f472b6" />
      <polygon points={scrQuad(0.3, 0.12, 0.37, 0.36)} fill="#a78bfa" />
      <polygon points={scrQuad(0.4, 0.12, 0.47, 0.7)} fill="#22d3ee" />
      <g stroke="#c4b5fd" strokeWidth="3" strokeLinecap="round" opacity="0.8">
        {[0.62, 0.5, 0.38, 0.26].map((h, i) => {
          const [x1, y1] = SCR(0.56, h);
          const [x2, y2] = SCR(i % 2 === 0 ? 0.9 : 0.8, h);
          return <line key={h} x1={x1} y1={y1} x2={x2} y2={y2} />;
        })}
      </g>
      <polygon
        points={pts(
          BASE(0, 0),
          BASE(0, 1),
          add(BASE(0, 1), [0, 6]),
          add(BASE(0, 0), [0, 6]),
        )}
        fill="#6d28d9"
      />
      <polygon
        points={pts(
          BASE(0, 1),
          BASE(1, 1),
          add(BASE(1, 1), [0, 6]),
          add(BASE(0, 1), [0, 6]),
        )}
        fill="#5b21b6"
      />
      <polygon
        data-part="base-top"
        points={pts(BASE(0, 0), BASE(1, 0), BASE(1, 1), BASE(0, 1))}
        fill="url(#edu-base)"
      />
      {/* Hinge: a darker strip where the screen meets the base */}
      <polygon points={quad(0.955, 0.04, 1, 0.96)} fill="#5b21b6" />
      <g fill="#6d28d9" opacity="0.85">
        {keys.map((key) => (
          <polygon key={key} points={key} />
        ))}
      </g>
      {/* Touchpad, centered under the keyboard */}
      <polygon
        points={quad(0.1, 0.34, 0.38, 0.66)}
        fill="#a78bfa"
        opacity="0.75"
      />

      {/* Floating icons */}
      <g className="edu-float" style={{ animationDelay: "0s" }}>
        {/* Cloud with a lock */}
        <path
          d="M58 112 a18 18 0 0 1 4-35 a24 24 0 0 1 45-6 a16 16 0 0 1 12 41 z"
          fill="#6366f1"
        />
        <rect x="80" y="88" width="16" height="13" rx="2.5" fill="#e0e7ff" />
        <path
          d="M83 88 v-4 a5 5 0 0 1 10 0 v4"
          fill="none"
          stroke="#e0e7ff"
          strokeWidth="2.5"
        />
      </g>
      <g className="edu-float" style={{ animationDelay: "-1.2s" }}>
        {/* Envelope */}
        <rect x="300" y="48" width="38" height="27" rx="4" fill="#818cf8" />
        <path
          d="M302 51 L319 64 L336 51"
          fill="none"
          stroke="#e0e7ff"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </g>
      <g className="edu-float" style={{ animationDelay: "-2.1s" }}>
        {/* Progress badge */}
        <rect
          x="346"
          y="140"
          width="52"
          height="26"
          rx="13"
          fill="#1e1b4b"
          stroke="#22d3ee"
          strokeWidth="1.5"
        />
        <text
          x="372"
          y="158"
          textAnchor="middle"
          fontSize="13"
          fontWeight="700"
          fill="#67e8f9"
          fontFamily="sans-serif"
        >
          96%
        </text>
      </g>
      <g className="edu-float" style={{ animationDelay: "-0.6s" }}>
        <Cube x={372} y={250} s={10} colors={BLUE} />
      </g>
      <g className="edu-float" style={{ animationDelay: "-1.7s" }}>
        <Cube x={40} y={272} s={9} colors={PINK} />
      </g>
      <g className="edu-float" style={{ animationDelay: "-2.6s" }}>
        {/* A small "code" card */}
        <rect
          x="150"
          y="20"
          width="44"
          height="30"
          rx="5"
          fill="#312e81"
          stroke="#a78bfa"
          strokeWidth="1.2"
        />
        <text
          x="172"
          y="40"
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill="#f9a8d4"
          fontFamily="monospace"
        >
          {"{ }"}
        </text>
      </g>
    </svg>
  );
}
