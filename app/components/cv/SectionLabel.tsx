// The small centered section title ("Experience", "Skills", ...) with a
// faint purple line behind it.
export default function SectionLabel({
  id,
  children,
}: {
  id: string;
  children: string;
}) {
  return (
    <div className="relative mb-14 flex justify-center">
      <span
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 h-px w-48 -translate-x-1/2 bg-gradient-to-r from-transparent via-violet-500/60 to-transparent"
      />
      <h2
        id={id}
        className="relative rounded-md bg-violet-950/80 px-4 py-2 text-lg font-medium text-fg"
      >
        {children}
      </h2>
    </div>
  );
}
