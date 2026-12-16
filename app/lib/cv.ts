// All the text on the CV page lives here. Components only display it,
// so fixing a sentence never means touching a component.

export const site = {
  url: "https://gal-amano.com",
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
  kicker: "Who I am",
  text: "I'm Gal Amano, a third-year Computer Science student at HIT (Holon Institute of Technology), graduating in 2027. I love building software end to end, from the database and the backend to the interface people actually click on, and I pick up new tools fast. I'm a graduate of Magshimim, a three-year program in cybersecurity and programming, and I served in the IDF as a network administrator, so I also care about how systems connect and how to keep them secure. These days I build a lot with AI tools: this site, including the chatbot in the corner, is one example. I'm looking for a full-time role in full-stack, backend or frontend development, or in security, and I'm open to any opportunity where I can learn fast and contribute.",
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

// The Education section. Agreed with Gal on 2026-12-12: the degree and
// Magshimim only (no high school, the AIDD workshop goes to Projects).
export const education: {
  years: string;
  title: string;
  place: string;
  grades?: string[];
}[] = [
  {
    years: "2024 – Present",
    title: "B.Sc. Computer Science",
    place: "HIT – Holon Institute of Technology · Third year, graduating 2027",
    grades: ["GPA 86", "Algorithms 2: 96", "Probability: 96"],
  },
  {
    years: "2018 – 2021",
    title: "Magshimim",
    place: "Three-year program in cybersecurity and programming",
  },
];

// The Projects section: only this site (Gal's decision on 2026-12-12; the
// repository is private, so no links). Approved word for word.
export const project = {
  name: "Personal Portfolio + AI Chat",
  tools: [
    "Next.js",
    "React",
    "TypeScript",
    "Tailwind",
    "Claude API",
    "Vitest",
    "GitHub Actions",
    "Vercel",
  ],
  myRole: "Solo Developer",
  description:
    "This site, built during the AIDD (AI-Driven Development) workshop with Claude Code. A CV page with an AI chatbot in the corner that answers questions about me: it runs on the Claude API, streams its answers, and is protected by rate and usage limits. Every change went through a small pull request with automated tests.",
};

// The Skills section: one tile per tool, and what Gal did with it.
// Lines approved by Gal word for word on 2026-12-12. Logos: Devicon (MIT),
// in public/skills. Each tile looks like an app icon: `bg` is the brand
// color, and `tone` says how the logo is drawn on it: "white" (a white
// silhouette), "original" (its own colors) or "invert" (black turned white).
export const skills: {
  name: string;
  logo: string;
  bg: string;
  tone: "white" | "original" | "invert";
  detail: string;
}[] = [
  {
    name: "Python",
    logo: "/skills/python.svg",
    bg: "#3776AB",
    tone: "white",
    detail: "Built a face recognition system at Magshimim",
  },
  {
    name: "C",
    logo: "/skills/c.svg",
    bg: "#283593",
    tone: "white",
    detail: "My first programming language, learned in depth at Magshimim",
  },
  {
    name: "C++",
    logo: "/skills/cplusplus-plain.svg",
    bg: "#00599C",
    tone: "white",
    detail: "One of the first programming languages I learned",
  },
  {
    name: "C#",
    logo: "/skills/csharp-plain.svg",
    bg: "#68217A",
    tone: "white",
    detail: "Comfortable with the language and its object-oriented style",
  },
  {
    name: "HTML",
    logo: "/skills/html5-plain.svg",
    bg: "#E34F26",
    tone: "white",
    detail: "Building web pages, including this site",
  },
  {
    name: "CSS",
    logo: "/skills/css3-plain.svg",
    bg: "#663399",
    tone: "white",
    detail: "Layout and styling for this site",
  },
  {
    name: "JavaScript",
    logo: "/skills/javascript-plain.svg",
    bg: "#000000",
    tone: "original",
    detail: "The programming language of the web, running in every browser",
  },
  {
    name: "TypeScript",
    logo: "/skills/typescript-plain.svg",
    bg: "#3178C6",
    tone: "white",
    detail: "This site and its chatbot are written in TypeScript",
  },
  {
    name: "React",
    logo: "/skills/react.svg",
    bg: "#20232A",
    tone: "original",
    detail: "The interface of this site, including the chat window",
  },
  {
    name: "Next.js",
    logo: "/skills/nextjs.svg",
    bg: "#000000",
    tone: "invert",
    detail: "This site: the pages and the server route behind the chatbot",
  },
  {
    name: "Tailwind",
    logo: "/skills/tailwindcss.svg",
    bg: "#0F172A",
    tone: "original",
    detail: "All of this site's design",
  },
  {
    name: "Vercel",
    logo: "/skills/vercel.svg",
    bg: "#000000",
    tone: "white",
    detail: "Deploying this site",
  },
  {
    name: "PostgreSQL",
    logo: "/skills/postgresql-plain.svg",
    bg: "#336791",
    tone: "white",
    detail: "Familiar with relational databases and SQL",
  },
  {
    name: "Linux",
    logo: "/skills/linux.webp",
    bg: "#FCC624",
    tone: "original",
    detail:
      "Daily work at Magshimim, and as a network administrator in the IDF",
  },
  {
    name: "Git & GitHub",
    logo: "/skills/git.svg",
    bg: "#F05032",
    tone: "white",
    detail:
      "Every change to this site goes through Git, with pull requests and automated tests on GitHub",
  },
  {
    name: "Claude Code",
    logo: "/skills/claude.svg",
    bg: "#D97757",
    tone: "white",
    detail: "My everyday work tool. I use it for everything",
  },
];

// The closing paragraph in Contact. Approved by Gal on 2026-12-12 (the last
// line follows the friend's site, at Gal's request).
// One paragraph, under the links (Gal asked for a single column).
export const closing = {
  text: "From my first lines of C at Magshimim to this site, I've kept building and learning. I care about code that is clean and secure, and does what it promises. I'm graduating in 2027 and looking for a full-time role in development (full-stack, backend or frontend) or in security, with a team I can learn from. If that sounds like you, I'd love to talk.",
  signature: "— Gal Amano",
};

// Same addresses as content/about-me.md (a test checks they match).
export const links = {
  github: "https://github.com/galamanodev",
  linkedin: "https://www.linkedin.com/in/gal-amano/",
  facebook: "https://www.facebook.com/gal.amano.7",
  instagram: "https://www.instagram.com/gal_amano/",
  email: "gal.amano.dev@gmail.com",
  resume: "/resume.pdf",
};

// The "const coder = { ... }" card in the hero.
export const coder = {
  name: "Gal Amano",
  skills: [
    "Python",
    "C",
    "C++",
    "C#",
    "JavaScript",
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
