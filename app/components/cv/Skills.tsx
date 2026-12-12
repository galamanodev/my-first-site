"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { skills } from "../../lib/cv";
import SectionLabel from "./SectionLabel";

const HINT = "Hover or tap a tool to see what I did with it";

// How the logo is drawn on its brand-colored tile.
const TONE = {
  white: "brightness-0 invert", // a white silhouette
  invert: "invert", // a black logo turned white
  original: "", // its own colors
};

// Tiles of tool logos. Hovering, focusing or tapping a tile shows what Gal
// did with that tool in the line under the tiles (Escape clears it).
export default function Skills() {
  // `hovered` follows the mouse / keyboard focus; `pinned` is set by a tap.
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const active = hovered ?? pinned;
  const skill = skills.find((item) => item.name === active);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setHovered(null);
        setPinned(null);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <section
      id="skills"
      aria-labelledby="skills-title"
      className="page-width scroll-mt-20 py-20"
    >
      <SectionLabel id="skills-title">Skills</SectionLabel>

      {/* 7 tiles per row on wider screens, 4 on phones; a short last row is
          centered. The max widths are exactly N tiles plus the gaps. */}
      <ul className="mx-auto flex max-w-[304px] flex-wrap justify-center gap-4 sm:max-w-[624px] sm:gap-5">
        {skills.map((item) => {
          const isActive = item.name === active;
          return (
            <li key={item.name}>
              <button
                type="button"
                aria-label={item.name}
                aria-pressed={item.name === pinned}
                onMouseEnter={() => setHovered(item.name)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(item.name)}
                onBlur={() => setHovered(null)}
                onClick={() => {
                  // A second tap closes it. On touch screens the tap also
                  // fired an emulated mouseenter / focus, so clear that too.
                  const next = pinned === item.name ? null : item.name;
                  setPinned(next);
                  if (next === null) setHovered(null);
                }}
                style={{ backgroundColor: item.bg }}
                className={`flex size-16 items-center justify-center rounded-2xl border border-white/10 shadow-md shadow-black/40 motion-safe:transition motion-safe:duration-200 sm:size-[72px] ${
                  isActive
                    ? "shadow-lg ring-2 shadow-violet-600/50 ring-white/70 motion-safe:-translate-y-1.5 motion-safe:-rotate-6"
                    : "motion-safe:hover:-translate-y-0.5"
                }`}
              >
                <Image
                  src={item.logo}
                  alt=""
                  width={40}
                  height={40}
                  className={`size-9 sm:size-10 ${TONE[item.tone]}`}
                />
              </button>
            </li>
          );
        })}
      </ul>

      <p
        id="skill-detail"
        data-testid="skill-detail"
        aria-live="polite"
        className="mx-auto mt-10 min-h-14 max-w-2xl px-2 text-center text-base leading-relaxed"
      >
        {skill ? (
          <>
            <strong className="font-semibold text-accent after:mx-2 after:text-muted after:content-['—']">
              {skill.name}
            </strong>
            <span className="text-fg/90">{skill.detail}</span>
          </>
        ) : (
          <span className="text-muted">{HINT}</span>
        )}
      </p>
    </section>
  );
}
