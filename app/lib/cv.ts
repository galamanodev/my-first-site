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
