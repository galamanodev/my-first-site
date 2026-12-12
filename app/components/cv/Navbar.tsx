import { sections } from "../../lib/cv";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/90 backdrop-blur">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-5xl items-center gap-1 overflow-x-auto px-4 py-3 font-mono text-sm"
      >
        {sections.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            className="shrink-0 rounded px-3 py-1.5 text-muted transition-colors hover:text-accent focus-visible:text-accent"
          >
            {section.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
