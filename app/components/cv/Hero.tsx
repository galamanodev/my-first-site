import { hero, links } from "../../lib/cv";
import CodeCard from "./CodeCard";

// Icon paths from Tabler Icons (MIT License, Copyright (c) 2020-2024 Paweł Kuna).
function GitHubIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 19c-4.3 1.4 -4.3 -2.5 -6 -3m12 5v-3.5c0 -1 .1 -1.4 -.5 -2c2.8 -.3 5.5 -1.4 5.5 -6a4.6 4.6 0 0 0 -1.3 -3.2a4.2 4.2 0 0 0 -.1 -3.2s-1.1 -.3 -3.5 1.3a12.3 12.3 0 0 0 -6.2 0c-2.4 -1.6 -3.5 -1.3 -3.5 -1.3a4.2 4.2 0 0 0 -.1 3.2a4.6 4.6 0 0 0 -1.3 3.2c0 4.6 2.7 5.7 5.5 6c-.6 .6 -.6 1.2 -.5 2v3.5" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z" />
      <path d="M8 11l0 5" />
      <path d="M8 8l0 .01" />
      <path d="M12 16l0 -5" />
      <path d="M16 16v-3a2 2 0 0 0 -4 0" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 10v4h3v7h4v-7h3l1 -4h-4v-2a1 1 0 0 1 1 -1h3v-4h-3a5 5 0 0 0 -5 5v2h-3" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 8a4 4 0 0 1 4 -4h8a4 4 0 0 1 4 4v8a4 4 0 0 1 -4 4h-8a4 4 0 0 1 -4 -4z" />
      <path d="M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" />
      <path d="M16.5 7.5v.01" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2" />
      <path d="M7 11l5 5l5 -5" />
      <path d="M12 4l0 12" />
    </svg>
  );
}

const iconLink =
  "flex size-10 items-center justify-center rounded-md text-pink transition-transform hover:scale-110 [&_svg]:size-7";

const colorClass = { pink: "text-pink", green: "text-accent" };

export default function Hero() {
  return (
    <section
      id="hero"
      aria-labelledby="hero-title"
      className="bg-grid page-width grid scroll-mt-20 items-center gap-12 py-16 lg:grid-cols-2 lg:py-24"
    >
      <div className="min-w-0">
        <h1
          id="hero-title"
          className="text-[2rem] leading-[1.35] font-bold text-fg lg:text-[2.6rem] lg:leading-[56px]"
        >
          {hero.headline.map((part) => (
            <span key={part.text}>
              {part.color ? (
                <strong className={colorClass[part.color]}>{part.text}</strong>
              ) : (
                part.text
              )}
              {part.lineBreak ? <br /> : null}
            </span>
          ))}
        </h1>
        <p className="mt-6 font-mono text-lg text-muted">{hero.tagline}</p>
        <div className="mt-8 flex items-center gap-4">
          <a
            href={links.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className={iconLink}
          >
            <GitHubIcon />
          </a>
          <a
            href={links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            className={iconLink}
          >
            <LinkedInIcon />
          </a>
          <a
            href={links.facebook}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Facebook"
            className={iconLink}
          >
            <FacebookIcon />
          </a>
          <a
            href={links.instagram}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
            className={iconLink}
          >
            <InstagramIcon />
          </a>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <a
            href="#contact"
            className="flex h-12 items-center rounded-full border border-pink-500 px-7 text-sm font-semibold tracking-wider text-fg uppercase transition-colors hover:bg-pink-500/15"
          >
            Contact me
          </a>
          <a
            href={links.resume}
            download
            className="flex h-12 items-center gap-2 rounded-full bg-gradient-to-r from-pink-600 to-violet-600 px-7 text-sm font-semibold tracking-wider text-white uppercase transition-opacity hover:opacity-90"
          >
            Download Resume
            <DownloadIcon />
          </a>
        </div>
      </div>
      <CodeCard />
    </section>
  );
}
