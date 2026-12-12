import { sections } from "../../lib/cv";

export default function Navbar() {
  const [home, ...rest] = sections;
  return (
    <header className="sticky top-0 z-40 bg-ink/80 backdrop-blur">
      <nav
        aria-label="Main"
        className="page-width flex items-center justify-between gap-6 py-4"
      >
        <a
          href={`#${home.id}`}
          className="shrink-0 text-2xl font-bold tracking-wide text-accent uppercase"
        >
          Gal Amano
        </a>
        {/* p-1.5: overflow-x-auto also clips vertically, so leave room for
            the keyboard focus outline. */}
        <div className="flex items-center gap-1 overflow-x-auto p-1.5">
          {rest.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="shrink-0 rounded px-3 py-1.5 text-sm font-medium tracking-wide text-fg uppercase transition-colors hover:text-pink"
            >
              {section.label}
            </a>
          ))}
        </div>
      </nav>
    </header>
  );
}
