import About from "./components/cv/About";
import Experience from "./components/cv/Experience";
import Hero from "./components/cv/Hero";
import Navbar from "./components/cv/Navbar";
import Section from "./components/cv/Section";
import Skills from "./components/cv/Skills";

export default function Home() {
  return (
    <>
      <Navbar />
      <main className="flex flex-1 flex-col">
        <Hero />
        <About />
        <Experience />
        <Skills />
        <Section id="education" title="Education" />
        <Section id="projects" title="Projects" />
        <Section id="contact" title="Contact" />
      </main>
    </>
  );
}
