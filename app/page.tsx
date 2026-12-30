import { SpotifyProvider } from "@/components/spotify-data";
import { ShootingStar, Dawn } from "@/components/night-air";
import { ArrowDown, ArrowUp, ArrowUpRight } from "lucide-react";
import dynamic from "next/dynamic";
import { NightBats } from "@/components/night-bats";
import { Rooftop } from "@/components/rooftop";
import styles from "./home.module.css";
import night from "@/components/portfolio.module.css";
import Image from "next/image";
const SpotifySection = dynamic(() => import("@/components/spotify-section").then(m => m.SpotifySection), { ssr: true, loading: () => null });
import { ClientLocalMusicPlayer } from "@/components/client-local-music";
import { HobbiesSection } from "@/components/hobbies-section";
import { GoalsSection } from "@/components/goals-section";
import { ExperienceSection } from "@/components/experience-section";
import { ProjectsSection } from "@/components/projects-section";
import { Nav } from "@/components/nav";
import { PhotoFan } from "@/components/photo-fan";
import { EditableText } from "@/components/editable-text";
const techStack = {
  "Languages": ["TypeScript", "JavaScript", "Python", "Java", "C", "C#", "Swift"],
  "Frameworks": ["React", "Next.js", "Flask", "HTML/CSS"],
  "Databases": ["PostgreSQL", "MongoDB", "Neo4j", "Firebase"],
  "Tools": ["Docker", "AWS", "Git", "CI/CD", "REST APIs"],
};

export default function Home() {
  return (
    <SpotifyProvider>
    <div className={night.page} data-arrival="boot">
      <Nav />
      <canvas className={styles.arrival} data-wing-pass aria-hidden="true" />

      {/* ── Hero ── */}
      <section id="home" className={styles.home}>
        <NightBats />
        <Rooftop />
        <div className={styles.identity}>
          <EditableText contentKey="hero.name" defaultValue="tristan yi" as="h1" className={styles.name} />
          <EditableText contentKey="hero.subtitle" defaultValue="cs @ duke · software engineer" as="p" className={styles.subtitle} />
          <div className={styles.links}>
            <a href="mailto:triyi0513@gmail.com">email <ArrowUpRight /></a>
            <a href="https://github.com/tristan-yi" target="_blank" rel="noopener noreferrer">github <ArrowUpRight /></a>
            <a href="https://linkedin.com/in/tristan-yi" target="_blank" rel="noopener noreferrer">linkedin <ArrowUpRight /></a>
          </div>
        </div>
        <a href="#hobbies" aria-label="Scroll to hobbies" className={styles.down}><ArrowDown /></a>
      </section>

      <ShootingStar />
      <main className={night.body}>
        <section id="hobbies" className={night.chapter}>
          <div className={night.personal}>
            <div>
              <EditableText contentKey="section.hobbies.title" defaultValue="hobbies" as="h2" className={night.title} />
              <HobbiesSection />
            </div>
            <PhotoFan />
          </div>
        </section>

        <section id="experience" className={night.chapter}>
          <ExperienceSection />
          <section id="tools" aria-labelledby="tools-title" className={`${night.story} ${night.tech}`}>
            <h2 className={night.subhead} id="tools-title">tools <span>&amp;</span> languages</h2>
            <dl>
              {Object.entries(techStack).map(([category, items]) => (
                <div key={category}>
                  <dt><EditableText contentKey={`tech.${category}.label`} defaultValue={category} /></dt>
                  <dd><EditableText contentKey={`tech.${category}.items`} defaultValue={items.join(" · ")} /></dd>
                </div>
              ))}
            </dl>
          </section>
        </section>

        <section id="projects" className={night.chapter}>
          <ProjectsSection />
        </section>

        <section id="music" className={night.chapter}>
          <SpotifySection />
        </section>

        <section id="goals" className={night.chapter}>
          <div className={night.story}>
            <h2 className={night.title}><EditableText contentKey="section.goals.title" defaultValue="goals" /></h2>
            <GoalsSection />
          </div>
        </section>
      </main>
      <footer className={night.outro}>
        <Dawn />
        <Image className={night.sleep} src="/snorlax-pixel.gif" width={80} height={80} alt="Snorlax" unoptimized />
        <div className={night.footer}>
          <a href="#home">back to top <ArrowUp size={16}/></a>
          <div>
            <a href="mailto:triyi0513@gmail.com">email</a>
            <a href="https://github.com/tristan-yi">github</a>
            <a href="https://linkedin.com/in/tristan-yi">linkedin</a>
          </div>
        </div>
      </footer>
      <ClientLocalMusicPlayer />
    </div>
    </SpotifyProvider>
  );
}
