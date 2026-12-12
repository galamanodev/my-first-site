import type { ReactNode } from "react";
import type { SectionId } from "../../lib/cv";

export default function Section({
  id,
  title,
  children,
}: {
  id: SectionId;
  title: string;
  children?: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="mx-auto w-full max-w-5xl scroll-mt-20 px-4 py-20"
    >
      <h2
        id={`${id}-title`}
        className="mb-8 font-mono text-2xl font-semibold text-fg before:text-accent before:content-['#_']"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
