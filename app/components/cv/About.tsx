import Image from "next/image";
import { about } from "../../lib/cv";

// Text on the left, photo in the middle, and a vertical "ABOUT ME" label on
// the right (on phones the label sits above the text, written normally).
export default function About() {
  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="page-width flex scroll-mt-20 flex-col gap-10 py-20 lg:flex-row lg:items-start lg:justify-between lg:gap-12"
    >
      <div className="flex flex-col items-start lg:order-3 lg:mt-[42px] lg:items-center">
        <h2
          id="about-title"
          className="rounded-md bg-violet-950/70 px-4 py-2 text-lg font-medium tracking-[0.2em] text-fg uppercase lg:px-2 lg:py-5 lg:[writing-mode:vertical-rl]"
        >
          {about.title}
        </h2>
        <span
          aria-hidden="true"
          className="hidden h-36 w-px bg-violet-500/40 lg:block"
        />
      </div>

      <div className="max-w-[560px] lg:order-1">
        {/* The photo and the label start 42px lower, on the line of the
            paragraph's first row of text (below "Who I am?"). */}
        <h3 className="mb-5 text-xl leading-none font-medium text-accent uppercase">
          {about.kicker}
        </h3>
        <p className="text-base leading-relaxed text-fg/90 lg:text-lg">
          {about.text}
        </p>
      </div>

      <Image
        src={about.photo.src}
        alt={about.photo.alt}
        width={about.photo.size}
        height={about.photo.size}
        sizes="(min-width: 1024px) 300px, 240px"
        className="size-60 rounded-lg object-cover motion-safe:transition motion-safe:duration-500 lg:order-2 lg:mt-[42px] lg:ml-auto lg:size-[300px] [@media(hover:hover)]:grayscale [@media(hover:hover)]:hover:grayscale-0"
      />
    </section>
  );
}
