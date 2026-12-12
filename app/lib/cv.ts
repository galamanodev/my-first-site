// All the text on the CV page lives here. Components only display it,
// so fixing a sentence never means touching a component.

export const site = {
  title: "Gal Amano · Computer Science Student",
  description:
    "Gal Amano is a Computer Science student at HIT who builds with AI and thinks like a defender. CV, skills, projects and contact.",
};

// Parts with a `color` are highlighted; `lineBreak` starts a new line after the part.
export const hero: {
  headline: { text: string; color?: "pink" | "green"; lineBreak?: boolean }[];
  tagline: string;
} = {
  headline: [
    { text: "Hello,", lineBreak: true },
    { text: " I'm " },
    { text: "Gal Amano", color: "pink" },
    { text: ", a " },
    { text: "Computer Science student", color: "green" },
    { text: " who builds with AI and thinks like a defender." },
  ],
  tagline: "Learning fast, building faster.",
};

// The About section. Approved by Gal word for word on 2026-12-12.
export const about = {
  title: "About me",
  kicker: "Who I am?",
  text: "I'm Gal Amano, a third-year Computer Science student at HIT (Holon Institute of Technology), graduating in 2027. I love building software end to end, from the database and the backend to the interface people actually click on, and I pick up new tools fast. I'm a graduate of Magshimim, a three-year program in cyber and programming, and I served in the IDF as a network administrator, so I also care about how systems connect and how to keep them secure. These days I build a lot with AI tools: this site, including the chatbot in the corner, is one example. I'm looking for a full-time role in full-stack, backend or frontend development, or in security, and I'm open to any opportunity where I can learn fast and contribute.",
  photo: { src: "/me.jpg", alt: "Gal Amano", size: 600 },
};

// The Experience section. Approved by Gal on 2026-12-12: no dates on purpose.
export const experience: { role: string; place: string; summary: string }[] = [
  {
    role: "Network Administrator",
    place: "IDF",
    summary:
      "Maintained and supported the unit's computer network and its users.",
  },
  {
    role: "Kitchen Manager",
    place: "Alena Restaurant, Rishon LeZion",
    summary:
      "Led the kitchen team for two years: shift schedules, ordering supplies and full responsibility for daily operations.",
  },
];

// Same addresses as content/about-me.md (a test checks they match).
export const links = {
  github: "https://github.com/galamanodev",
  linkedin: "https://www.linkedin.com/in/gal-amano-a70558376/",
  facebook: "https://www.facebook.com/gal.amano.7",
  instagram: "https://www.instagram.com/gal_amano/",
  resume: "/resume.pdf",
};

// The "const coder = { ... }" card in the hero.
export const coder = {
  name: "Gal Amano",
  skills: [
    "Python",
    "Java",
    "C",
    "C#",
    "SQL",
    "React",
    "Next.js",
    "PostgreSQL",
    "Linux",
    "Git",
    "Vercel",
    "Claude Code",
  ],
  hardWorker: true,
  quickLearner: true,
  problemSolver: true,
};

export type SectionId =
  | "hero"
  | "about"
  | "experience"
  | "skills"
  | "education"
  | "projects"
  | "contact";

export const sections: { id: SectionId; label: string }[] = [
  { id: "hero", label: "Home" },
  { id: "about", label: "About" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "education", label: "Education" },
  { id: "projects", label: "Projects" },
  { id: "contact", label: "Contact" },
];
