import { closing, links } from "../../lib/cv";

// The last section, like the friend's site Gal chose: a big "Thank you",
// the email, and a row of links. No form, no phone, no address (spec).
const social = [
  { label: "GitHub", href: links.github },
  { label: "LinkedIn", href: links.linkedin },
  { label: "Facebook", href: links.facebook },
  { label: "Instagram", href: links.instagram },
];

const linkStyle =
  "text-lg font-medium text-pink transition-colors hover:text-accent";

export default function Contact() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="page-width scroll-mt-20 py-24"
    >
      <div>
        <h2
          id="contact-title"
          className="text-5xl font-bold tracking-tight text-fg sm:text-7xl"
        >
          Thank you
        </h2>
        <span
          aria-hidden="true"
          className="mt-4 block h-[3px] w-56 rounded-full bg-gradient-to-r from-violet-500 via-pink to-accent sm:w-72"
        />

        <p className="mt-12 text-sm font-semibold tracking-wide text-muted uppercase">
          Get in touch:
        </p>
        <a
          href={`mailto:${links.email}`}
          className="mt-2 inline-block text-xl text-accent underline-offset-4 hover:underline sm:text-2xl"
        >
          {links.email}
        </a>

        <ul
          aria-label="Contact links"
          className="mt-8 flex flex-wrap gap-x-7 gap-y-3"
        >
          {social.map((item) => (
            <li key={item.label}>
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className={linkStyle}
              >
                {item.label}
              </a>
            </li>
          ))}
          <li>
            <a
              href={links.resume}
              target="_blank"
              rel="noopener noreferrer"
              className={linkStyle}
            >
              Resume
            </a>
          </li>
        </ul>
      </div>

      {/* The closing paragraph, under the links, in the same column. */}
      <div className="mt-12 max-w-3xl">
        <p className="text-base leading-relaxed text-fg/85 sm:text-lg">
          {closing.text}
        </p>
        <p className="mt-4 text-lg text-accent italic">{closing.signature}</p>
      </div>
    </section>
  );
}
