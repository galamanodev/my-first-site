import type { ReactNode } from "react";
import { project } from "../../lib/cv";
import SectionLabel from "./SectionLabel";

// Token colors, like the hero's code card.
const key = (text: string) => <span className="text-fg">{text}</span>;
const str = (text: string) => (
  <span className="text-amber-300">{`"${text}"`}</span>
);
const kw = (text: string) => <span className="text-pink">{text}</span>;

// The tools start on the `tools:` line and continue, 3 per line (so each
// line still fits on a 375px phone).
function toolLines(items: string[], perLine: number): ReactNode[][] {
  const rows: ReactNode[][] = [];
  for (let start = 0; start < items.length; start += perLine) {
    const row = items.slice(start, start + perLine);
    const isFirst = start === 0;
    const isLast = start + perLine >= items.length;
    rows.push([
      "  ",
      ...(isFirst ? [key("tools"), ": ["] : []),
      ...row.flatMap((item, index) =>
        index === 0 ? [str(item)] : [", ", str(item)],
      ),
      isLast ? "]," : ",",
    ]);
  }
  return rows;
}

const lines: ReactNode[][] = [
  [kw("const"), " project = {"],
  ["  ", key("name"), ": ", str(project.name), ","],
  ...toolLines(project.tools, 3),
  [
    "  ",
    key("myRole"),
    ": ",
    <span key="role" className="text-orange-400">{`"${project.myRole}"`}</span>,
    ",",
  ],
  ["  ", key("description"), ":"],
];

// The long description goes on its own lines under `description:`, as a
// block with a fixed 4-character indent, so every wrapped line starts at
// the same place (like well-formatted code).
function Description() {
  return (
    <span className="block pl-[4ch] text-cyan-300">
      {`"${project.description}"`}
      <span className="text-fg">,</span>
    </span>
  );
}

export default function Projects() {
  return (
    <section
      id="projects"
      aria-labelledby="projects-title"
      className="page-width scroll-mt-20 py-20"
    >
      <SectionLabel id="projects-title">Projects</SectionLabel>

      <figure
        aria-label={`Project: ${project.name}`}
        className="mx-auto max-w-3xl overflow-hidden rounded-lg border border-line bg-panel shadow-2xl shadow-violet-950/40"
      >
        <div className="relative flex items-center justify-center px-5 py-4">
          <div
            aria-hidden="true"
            className="absolute left-5 flex items-center gap-2"
          >
            <span className="size-3 rounded-full bg-red-400" />
            <span className="size-3 rounded-full bg-orange-400" />
            <span className="size-3 rounded-full bg-emerald-200" />
          </div>
          <h3 className="pr-2 pl-16 text-center text-sm font-medium text-accent sm:px-16 sm:text-lg">
            {project.name}
          </h3>
        </div>
        <div
          aria-hidden="true"
          className="h-px bg-gradient-to-r from-transparent via-violet-500 to-transparent"
        />
        {/* pre-wrap: the long description wraps inside the card, which
            never scrolls sideways. */}
        <pre className="p-4 font-mono text-[11px] leading-relaxed break-words whitespace-pre-wrap text-fg sm:px-8 sm:py-6 sm:text-[14px] xl:text-[15px]">
          <code>
            {lines.map((parts, lineIndex) => (
              <span key={lineIndex}>
                {parts.map((part, partIndex) => (
                  <span key={partIndex}>{part}</span>
                ))}
                {"\n"}
              </span>
            ))}
            <Description />
            {"};"}
          </code>
        </pre>
      </figure>
    </section>
  );
}
