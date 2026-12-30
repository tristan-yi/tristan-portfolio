"use client";

import { ProjectPreview } from "./project-preview";
import css from "./portfolio.module.css";
import { ExternalLink, Plus, Trash2, GripVertical } from "lucide-react";
import { EditableText } from "./editable-text";
import { EditableImage } from "./editable-image";
import { useAdmin } from "./admin-provider";
import { useDragReorder } from "@/hooks/use-drag-reorder";

interface Project {
  title: string;
  subtitle: string;
  award?: string;
  date: string;
  description: string;
  tags: string[];
  link?: { href: string; logo: string; label: string };
  isCustom?: boolean;
  customId?: number;
}

const defaultProjects: Project[] = [
  {
    title: "Excess",
    subtitle: "AI Voice Agent",
    award: "Deutsche Bank Hackathon — 1st Place",
    date: "Oct 2025",
    description: "AI voice agent bridging users to 800+ verified aid programs for housing, food, and energy assistance in underrepresented communities. ~60% lower cost than human ops.",
    tags: ["Python", "Flask", "Retell AI"],
    link: { href: "https://github.com/tristan-yi/deutchebank-hackathon", logo: "/Deutsche Bank.png", label: "Deutsche Bank" },
  },
  {
    title: "Devil's Tracker",
    subtitle: "Poker Session App",
    date: "Apr 2025",
    description: "Cross-platform mobile app managing poker sessions — QR-based encoding cut setup from 2min to 10sec, real-time Firebase sync across 30+ games.",
    tags: ["React Native", "TypeScript", "Node.js", "PostgreSQL"],
    link: { href: "https://github.com/tristan-yi/poker-tracker", logo: "/DevilsTracker.png", label: "Devil's Tracker" },
  },
  {
    title: "GoHelpMe",
    subtitle: "Disaster Response App",
    award: "CUHackIt — 1st Place",
    date: "Mar 2025",
    description: "Disaster-response platform connecting victims with volunteers via real-time geolocation. Backend handled 500+ live help requests during testing.",
    tags: ["React Native", "Expo", "Node.js", "Express", "PostgreSQL"],
    link: { href: "https://devpost.com/software/gohelpme", logo: "/GoHelpMe.jpeg", label: "GoHelpMe" },
  },
  {
    title: "This Website",
    subtitle: "Personal Portfolio",
    date: "2025",
    description: "The site you're on. Real-time Spotify integration, interactive travel map, photography gallery, analytics dashboard, and a goals checklist backed by Postgres.",
    tags: ["Next.js", "TypeScript", "Tailwind", "Spotify API"],
  },
];

function parseCustom(json: string | undefined): Project[] {
  if (!json) return [];
  try { return JSON.parse(json); } catch { return []; }
}

export function ProjectsSection() {
  const { isAdmin, overrides, setContent, getContent } = useAdmin();

  const customProjects = parseCustom(overrides["added_projects"]);
  const projects: Project[] = [
    ...defaultProjects,
    ...customProjects.map((p, i) => ({ ...p, isCustom: true, customId: i })),
  ];

  const addProject = () => {
    const newProj: Project = {
      title: "New Project",
      subtitle: "Subtitle",
      date: "2026",
      description: "Describe your project here.",
      tags: ["Tag"],
      link: { href: "#", logo: "", label: "Logo" },
    };
    const updated = [...customProjects, newProj];
    setContent("added_projects", JSON.stringify(updated));
  };

  const removeProject = (customIdx: number) => {
    const updated = customProjects.filter((_, i) => i !== customIdx);
    setContent("added_projects", JSON.stringify(updated));
  };

  const getKey = (p: Project, i: number) =>
    p.isCustom ? `cproj.${p.customId}` : `proj.${i}`;

  const projDrag = useDragReorder(projects, "proj_order", getKey);
  const orderedProjects = projDrag.orderedItems;

  return (
    <div className={css.projects}>
      <div className={css.projectHead}>
        <header>
          <EditableText contentKey="section.projects.title" defaultValue="projects" as="h2" className={css.title}/>
          <EditableText contentKey="section.projects.subtitle" defaultValue="2x Hackathon Winner" className={css.badge}/>
          {isAdmin && <button className={css.plus} aria-label="Add project" onClick={addProject}><Plus size={16}/></button>}
        </header>
      </div>
      <div className={css.list}>
        {orderedProjects.map((p, i) => {
          const key = getKey(p, projects.indexOf(p));
          const tags = getContent(`${key}.tags`, p.tags.join(", ")).split(",").map(t => t.trim()).filter(Boolean);
          return (
            <article key={key} className={`${css.row} ${projDrag.overIdx === i && projDrag.dragIdx !== i ? "drag-over" : ""}`} {...projDrag.bindDropTarget(i)}>
              {isAdmin && <>
                <div className={css.handle} {...projDrag.bindDragHandle(i)}><GripVertical size={16}/></div>
                {p.isCustom && <button aria-label="Remove project" onClick={() => removeProject(p.customId!)} className={css.remove}><Trash2 size={13}/></button>}
              </>}
              <div className={css.byline}>
                <EditableText contentKey={`${key}.date`} defaultValue={p.date} className={css.date}/>
                {(p.award || p.isCustom) && <EditableText contentKey={`${key}.award`} defaultValue={p.award || (isAdmin ? "Award" : "")} className={css.award}/>}
              </div>
              <div className={css.projectName}>
                {isAdmin ? <EditableText contentKey={`${key}.title`} defaultValue={p.title} as="h3" className={css.projectTitle}/> :
                  <div className={css.projectTitle}><ProjectPreview title={getContent(key+".title",p.title)}/></div>}
                <div className={css.meta}>
                  <EditableImage contentKey={`${key}.logo`} defaultSrc={p.link?.logo || ""} alt="" className={css.logo}/>
                  {p.link?.href && p.link.href !== "#" && <a aria-label={`Open ${getContent(key+".title", p.title)}`} href={p.link.href} target="_blank" rel="noopener noreferrer" className={css.jump}><ExternalLink size={19}/></a>}
                </div>
              </div>
              <div className={css.projectInfo}>
              <EditableText contentKey={`${key}.subtitle`} defaultValue={p.subtitle} as="p" className={css.maker}/>
              <EditableText contentKey={`${key}.desc`} defaultValue={p.description} as="p" className={css.copy} multiline/>
              <div className={css.tags}>
                {isAdmin ? <EditableText contentKey={`${key}.tags`} defaultValue={p.tags.join(", ")} /> : tags.map((tag, n) => <span key={n}>{tag}</span>)}
              </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
