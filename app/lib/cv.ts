// All the text on the CV page lives here. Components only display it,
// so fixing a sentence never means touching a component.

export const site = {
  title: "Gal Amano · Computer Science Student",
  description:
    "Gal Amano is a Computer Science student at HIT who builds with AI and thinks like a defender. CV, skills, projects and contact.",
};

export const hero = {
  headline:
    "Hello, I'm Gal Amano, a Computer Science student who builds with AI and thinks like a defender.",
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
