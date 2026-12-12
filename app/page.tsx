import About from "./components/cv/About";
import Contact from "./components/cv/Contact";
import Education from "./components/cv/Education";
import Experience from "./components/cv/Experience";
import Footer from "./components/cv/Footer";
import Hero from "./components/cv/Hero";
import Navbar from "./components/cv/Navbar";
import Projects from "./components/cv/Projects";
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
        <Contact />
      </main>
      <Footer />
    </>
  );
}
