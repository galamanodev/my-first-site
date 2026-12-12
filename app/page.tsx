import Navbar from "./components/cv/Navbar";
import Section from "./components/cv/Section";
import { hero } from "./lib/cv";

export default function Home() {
  return (
    <>
      <Navbar />
      <main className="flex flex-1 flex-col">
        <section
          id="hero"
          aria-labelledby="hero-title"
          className="mx-auto w-full max-w-5xl scroll-mt-20 px-4 py-24"
        >
          <h1
            id="hero-title"
            className="max-w-3xl text-4xl font-bold leading-tight text-fg sm:text-5xl"
          >
            {hero.headline}
          </h1>
        </section>
        <Section id="about" title="About" />
        <Section id="experience" title="Experience" />
        <Section id="skills" title="Skills" />
        <Section id="education" title="Education" />
        <Section id="projects" title="Projects" />
        <Section id="contact" title="Contact" />
      </main>
    </>
  );
}
