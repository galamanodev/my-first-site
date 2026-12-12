// An isometric laptop with a cup next to it, drawn for this site in the
// site's colors (purple / pink, with orange outlines underneath).
// The orange outlines are animated: a line keeps running around each one
// (see .laptop-trace in globals.css; it stops for reduced motion).
// Purely decorative: hidden from screen readers.

type Point = [number, number];

// Isometric axes of the laptop base, like a real laptop: `V` is the long
// side (the width, left to right) and `U` is the short side (the depth,
// toward the screen). P(s, t) is a point on the base, s and t in [0, 1].
const A: Point = [70, 200];
const U: Point = [95, -48];
const V: Point = [170, 85];
const THICK: Point = [0, 9];
const SCREEN: Point = [10, -112];

const add = (p: Point, q: Point, k = 1): Point => [
  p[0] + q[0] * k,
  p[1] + q[1] * k,
];
const P = (s: number, t: number): Point => add(add(A, U, s), V, t);
// A point on the screen: t along the hinge, h up the screen.
const S = (t: number, h: number): Point => add(P(1, t), SCREEN, h);
const pts = (...points: Point[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const below = (p: Point, dy: number): Point => [p[0], p[1] + dy];

// A small parallelogram on the base, from (s0, t0) to (s1, t1).
const quad = (s0: number, t0: number, s1: number, t1: number) =>
  pts(P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1));

const ROWS = 5;
const COLS = 13;
const KEYS_S: [number, number] = [0.45, 0.92];
const KEYS_T: [number, number] = [0.07, 0.93];
const keys: string[] = [];
for (let row = 0; row < ROWS; row++) {
  for (let col = 0; col < COLS; col++) {
    const h = (KEYS_S[1] - KEYS_S[0]) / ROWS;
    const w = (KEYS_T[1] - KEYS_T[0]) / COLS;
    const s0 = KEYS_S[0] + row * h;
    const t0 = KEYS_T[0] + col * w;
    keys.push(quad(s0 + 0.015, t0 + 0.006, s0 + h - 0.015, t0 + w - 0.006));
  }
}

// Lines of "code" on the display: [indent, length, color].
const codeLines: [number, number, string][] = [
  [0.1, 0.3, "#c4b5fd"],
  [0.16, 0.45, "#c4b5fd"],
  [0.16, 0.32, "#f472b6"],
  [0.22, 0.38, "#c4b5fd"],
  [0.16, 0.25, "#16f2b3"],
  [0.1, 0.2, "#c4b5fd"],
];

// The two orange outlines on the "floor" (under the laptop and the cup).
const floorLaptop = pts(
  below(P(-0.12, -0.06), 16),
  below(P(1.1, -0.06), 16),
  below(P(1.1, 1.08), 16),
  below(P(-0.12, 1.08), 16),
);
const floorCup = pts([46, 170], [78, 154], [110, 170], [78, 186]);

export default function LaptopArt({ className }: { className?: string }) {
  return (
    <svg
      data-art="laptop"
      viewBox="0 0 380 330"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="laptop-top" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c4b5fd" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
        <linearGradient id="laptop-side" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#4c1d95" />
          <stop offset="100%" stopColor="#6d28d9" />
        </linearGradient>
        <linearGradient id="laptop-screen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#4c1d95" />
        </linearGradient>
        <linearGradient id="laptop-display" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e0b4b" />
          <stop offset="100%" stopColor="#4c1d95" />
        </linearGradient>
        <linearGradient id="laptop-cup" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
        <radialGradient id="laptop-glow">
          <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft glow under everything */}
      <ellipse cx="205" cy="245" rx="175" ry="70" fill="url(#laptop-glow)" />

      {/* Orange outlines on the "floor": almost all orange, with a short
          empty gap that keeps running around (pathLength = 100). */}
      <g fill="none" strokeLinejoin="round" strokeLinecap="round">
        {[floorLaptop, floorCup].map((outline, index) => (
          <polygon
            key={outline}
            points={outline}
            pathLength={100}
            className="laptop-trace"
            style={{ animationDelay: `${index * -1.3}s` }}
            stroke="#fb923c"
            strokeWidth="2.5"
          />
        ))}
      </g>

      {/* Screen (behind the base): lid, then the display */}
      <polygon
        points={pts(P(1, 0), P(1, 1), S(1, 1), S(0, 1))}
        fill="url(#laptop-screen)"
      />
      <polygon
        points={pts(S(0.05, 0.07), S(0.95, 0.07), S(0.95, 0.93), S(0.05, 0.93))}
        fill="url(#laptop-display)"
      />
      <g strokeWidth="3.2" strokeLinecap="round" opacity="0.85">
        {codeLines.map(([indent, length, color], line) => {
          const h = 0.8 - line * 0.12;
          const [x1, y1] = S(indent, h);
          const [x2, y2] = S(indent + length, h);
          return (
            <line key={line} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} />
          );
        })}
      </g>

      {/* Base: two front faces, then the top */}
      <polygon
        points={pts(P(0, 0), P(0, 1), add(P(0, 1), THICK), add(P(0, 0), THICK))}
        fill="#5b21b6"
      />
      <polygon
        points={pts(P(0, 1), P(1, 1), add(P(1, 1), THICK), add(P(0, 1), THICK))}
        fill="url(#laptop-side)"
      />
      <polygon
        data-part="base-top"
        points={pts(P(0, 0), P(1, 0), P(1, 1), P(0, 1))}
        fill="url(#laptop-top)"
      />

      {/* Keyboard and touchpad */}
      <g fill="#4c1d95" opacity="0.85">
        {keys.map((key) => (
          <polygon key={key} points={key} />
        ))}
      </g>
      <polygon
        points={quad(0.1, 0.38, 0.36, 0.62)}
        fill="#7c3aed"
        opacity="0.7"
      />

      {/* Cup */}
      <path
        d="M62 112 L66 160 A12 6 0 0 0 90 160 L94 112 Z"
        fill="url(#laptop-cup)"
      />
      <ellipse cx="78" cy="112" rx="16" ry="7" fill="#e9d5ff" />
      <ellipse cx="78" cy="113" rx="12" ry="4.5" fill="#6d28d9" />
      <text
        x="78"
        y="143"
        textAnchor="middle"
        fontFamily="monospace"
        fontSize="11"
        fontWeight="700"
        fill="#fdf4ff"
      >
        {"</>"}
      </text>
    </svg>
  );
}
