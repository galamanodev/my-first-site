import { experience } from "../../lib/cv";
import LaptopArt from "./LaptopArt";

// A person-in-a-frame icon, drawn for this site.
function RoleIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-9 shrink-0 text-violet-400"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="12" cy="10.5" r="2.6" />
      <path d="M7.5 18c.7-2.2 2.4-3.4 4.5-3.4s3.8 1.2 4.5 3.4" />
    </svg>
  );
}

export default function Experience() {
  return (
    <section
      id="experience"
      aria-labelledby="experience-title"
      className="page-width scroll-mt-20 py-20"
    >
      <div className="relative mb-14 flex justify-center">
        <span
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 h-px w-48 -translate-x-1/2 bg-gradient-to-r from-transparent via-violet-500/60 to-transparent"
        />
        <h2
          id="experience-title"
          className="relative rounded-md bg-violet-950/80 px-4 py-2 text-lg font-medium text-fg"
        >
          Experience
        </h2>
      </div>

      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div className="flex justify-center">
          <LaptopArt className="w-full max-w-[380px]" />
        </div>

        <ul className="flex flex-col gap-6">
          {experience.map((job) => (
            <li
              key={job.role}
              className="flex items-center gap-5 rounded-lg border border-line bg-panel/60 px-6 py-7 transition-colors hover:border-violet-500/60"
            >
              <RoleIcon />
              <div>
                <h3 className="text-lg font-semibold tracking-wide text-fg uppercase">
                  {job.role}
                </h3>
                <p className="mt-1 text-sm text-fg/80">{job.place}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {job.summary}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
