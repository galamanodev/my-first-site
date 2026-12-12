import type { ReactNode } from "react";
import { coder } from "../../lib/cv";

// Token colors, like a code editor. All pass 4.5:1 on the panel color.
const key = (text: string) => <span className="text-fg">{text}</span>;
const str = (text: string) => (
  <span className="text-amber-300">{`"${text}"`}</span>
);
const lit = (value: string | number | boolean) => (
  <span className="text-orange-400">{String(value)}</span>
);
const kw = (text: string) => <span className="text-pink">{text}</span>;
const fn = (text: string) => <span className="text-accent">{text}</span>;
const self = () => <span className="text-cyan-300">this</span>;

// A string array that starts on the same line as its key and continues
// on the next lines, `perLine` items on each, so the card never scrolls sideways.
function listLines(
  name: string,
  items: string[],
  perLine: number,
): ReactNode[][] {
  const rows: ReactNode[][] = [];
  for (let start = 0; start < items.length; start += perLine) {
    const row = items.slice(start, start + perLine);
    const isFirst = start === 0;
    const isLast = start + perLine >= items.length;
    rows.push([
      "  ",
      ...(isFirst ? [key(name), ": ["] : []),
      ...row.flatMap((item, index) =>
        index === 0 ? [str(item)] : [", ", str(item)],
      ),
      isLast ? "]," : ",",
    ]);
  }
  return rows;
}

// One entry per line of code. Strings are written out with their spaces,
// so nothing depends on how JSX handles whitespace.
const lines: ReactNode[][] = [
  [kw("const"), " coder = {"],
  ["  ", key("name"), ": ", str(coder.name), ","],
  ...listLines("skills", coder.skills, 4),
  ["  ", key("hardWorker"), ": ", lit(coder.hardWorker), ","],
  ["  ", key("quickLearner"), ": ", lit(coder.quickLearner), ","],
  ["  ", key("problemSolver"), ": ", lit(coder.problemSolver), ","],
  ["  ", fn("hireable"), ": ", kw("function"), "() {"],
  ["    ", kw("return"), " ("],
  ["      ", self(), ".hardWorker &&"],
  ["      ", self(), ".problemSolver &&"],
  ["      ", self(), ".skills.length ", kw(">="), " ", lit(5)],
  ["    );"],
  ["  },"],
  ["};"],
];

export default function CodeCard() {
  return (
    <figure
      aria-label="Code card about Gal"
      className="min-w-0 overflow-hidden rounded-lg border border-line bg-panel shadow-2xl shadow-violet-950/40"
    >
      <div aria-hidden="true">
        <div className="flex items-center gap-2 px-5 py-4">
          <span className="size-3 rounded-full bg-red-400" />
          <span className="size-3 rounded-full bg-orange-400" />
          <span className="size-3 rounded-full bg-emerald-200" />
        </div>
        <div className="h-px bg-gradient-to-r from-transparent via-violet-500 to-transparent" />
      </div>
      {/* Lines are kept short; pre-wrap is the safety net so the card
          never scrolls sideways, even on a very narrow screen. */}
      <pre className="p-4 font-mono text-[12px] leading-relaxed break-words whitespace-pre-wrap text-fg sm:px-8 sm:py-6 sm:text-[14px] lg:text-[13px] xl:text-base xl:leading-6">
        <code>
          {lines.map((parts, lineIndex) => (
            <span key={lineIndex}>
              {parts.map((part, partIndex) => (
                <span key={partIndex}>{part}</span>
              ))}
              {lineIndex < lines.length - 1 ? "\n" : ""}
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}
