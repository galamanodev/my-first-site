import { education } from "../../lib/cv";
import EducationArt from "./EducationArt";
import SectionLabel from "./SectionLabel";

// A graduation-cap icon, drawn for this site.
function CapIcon() {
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
      <path d="M2.5 9.5 12 5l9.5 4.5L12 14z" />
      <path d="M6.5 11.5v4.2c1.4 1.4 3.3 2.1 5.5 2.1s4.1-.7 5.5-2.1v-4.2" />
      <path d="M21.5 9.5v5" />
    </svg>
  );
}

// The illustration on the left and the cards on the right, like the demo.
export default function Education() {
  return (
    <section
      id="education"
      aria-labelledby="education-title"
      className="page-width scroll-mt-20 py-20"
    >
      <SectionLabel id="education-title">Education</SectionLabel>

      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div className="flex justify-center">
          <EducationArt className="w-full max-w-[440px]" />
        </div>

        <ul aria-label="Education history" className="flex flex-col gap-6">
          {education.map((item) => (
            <li
              key={item.title}
              className="rounded-lg border border-line bg-panel/60 px-6 pt-4 pb-7 transition-colors hover:border-violet-500/60"
            >
              <p className="mb-3 text-center text-sm text-accent">
                {item.years}
              </p>
              <div className="flex items-center gap-5">
                <CapIcon />
                <div>
                  <h3 className="text-lg font-semibold tracking-wide text-fg uppercase">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm text-fg/80">{item.place}</p>
                  {item.grades ? (
                    <ul
                      aria-label="Grades"
                      className="mt-3 flex flex-wrap gap-2"
                    >
                      {item.grades.map((grade) => (
                        <li
                          key={grade}
                          className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-medium text-accent"
                        >
                          {grade}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
