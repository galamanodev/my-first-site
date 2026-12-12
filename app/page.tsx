import About from "./components/cv/About";
import Education from "./components/cv/Education";
import Experience from "./components/cv/Experience";
import Hero from "./components/cv/Hero";
import Navbar from "./components/cv/Navbar";
import Projects from "./components/cv/Projects";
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
        <Education />
        <Projects />
        <Section id="contact" title="Contact" />
      </main>
    </>
  );
}
