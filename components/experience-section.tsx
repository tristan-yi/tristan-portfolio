"use client";

import { WorkDeck } from "./work-deck";
import { CompanyCover } from "./company-cover";
import { ExternalLink, Plus, Trash2, GripVertical } from "lucide-react";
import css from "./portfolio.module.css";
import { EditableText } from "./editable-text";
import { EditableImage } from "./editable-image";
import { useAdmin } from "./admin-provider";
import { useDragReorder } from "@/hooks/use-drag-reorder";

interface Experience {
  role: string;
  org: string;
  location: string;
  date: string;
  num: string;
  description: string;
  bgText: string;
  link?: { href: string; label: string; logo: string; useNext?: boolean };
  isCustom?: boolean;
  customId?: number;
}

const defaultExperiences: Experience[] = [
  {
    num: "01",
    role: "Market Platforms",
    org: "Kalshi",
    location: "NYC, NY",
    date: "Jan 2026 — Present",
    description: "Building features for the world's first regulated prediction market exchange.",
    bgText: "Kalshi",
    link: { href: "https://kalshi.com/", label: "Kalshi", logo: "/kalshi.png", useNext: true },
  },
  {
    num: "02",
    role: "SWE Intern",
    org: "Duke Code+",
    location: "Durham, NC",
    date: "May 2025 — Jan 2026",
    description: "AI fundraising platform. 1 of 4 from 300+ applicants. Projected $10M+ in gifts.",
    bgText: "Code+",
    link: { href: "https://codeplus.duke.edu/project/philanthropy-intelligence-using-aiml-connect-research-and-donors/", label: "Code+", logo: "/CodePlusLogo.png", useNext: true },
  },
  {
    num: "03",
    role: "SWE Intern",
    org: "Blue Devil Buddies",
    location: "Durham, NC",
    date: "Jun — Aug 2025",
    description: "Duke's largest mentorship matching system. 12.5K+ participants, 80% faster processing.",
    bgText: "BDB",
    link: { href: "https://dukestudentgovernment.org/affiliates/blue-devil-buddies/", label: "Blue Devil Buddies", logo: "/BlueDevilBuddies.png" },
  },
  {
    num: "04",
    role: "SDE Intern",
    org: "AspinRock",
    location: "Durham, NC",
    date: "Mar — Apr 2025",
    description: "AI stock forecasting. 1M+ daily records across 5,000+ companies. 35% accuracy improvement.",
    bgText: "Aspin",
    link: { href: "https://www.aspinrock.com/individual", label: "AspinRock", logo: "/aspinrock1_logo.jpeg" },
  },
  {
    num: "05",
    role: "Research Assistant",
    org: "Duke Fuqua",
    location: "Durham, NC",
    date: "Aug 2024 — Jul 2025",
    description: "Automated web-scraping for political finance analysis. 98% dataset accuracy.",
    bgText: "Fuqua",
    link: { href: "http://fuqua.duke.edu/", label: "Duke Fuqua", logo: "/DukeFuqua.png" },
  },
];

interface Leadership {
  role: string;
  org: string;
  date: string;
  description: string;
  link: { href: string; label: string; logo: string };
  isCustom?: boolean;
  customId?: number;
}

const defaultLeadership: Leadership[] = [
  {
    role: "Marketing Executive",
    org: "Catalyst",
    date: "Apr 2025 — Jan 2026",
    description: "Duke's largest pre-professional tech org — 150K+ social impressions, 30% attendance boost",
    link: { href: "https://www.instagram.com/dukecatalyst/", label: "Catalyst", logo: "/Catalyst.png" },
  },
  {
    role: "DukeLife Mentor",
    org: "DukeLife",
    date: "Jun 2025 — Present",
    description: "Mentoring first-gen/low-income students — ~25% increase in campus resource use",
    link: { href: "https://dukelife.duke.edu/", label: "DukeLife", logo: "/DukeLife.png" },
  },
];



function parseCustomItems<T>(json: string | undefined): T[] {
  if (!json) return [];
  try { return JSON.parse(json); } catch { return []; }
}

export function ExperienceSection() {
  const { isAdmin, getContent, setContent, overrides } = useAdmin();

  const customExps = parseCustomItems<Experience>(overrides["added_experiences"]);
  const experiences: Experience[] = [
    ...defaultExperiences,
    ...customExps.map((e, i): Experience => ({ ...e, isCustom: true, customId: i, num: String(defaultExperiences.length + i + 1).padStart(2, "0") })),
  ];

  const customLeads = parseCustomItems<Leadership>(overrides["added_leadership"]);
  const leadership: Leadership[] = [
    ...defaultLeadership,
    ...customLeads.map((l, i): Leadership => ({ ...l, isCustom: true, customId: i })),
  ];

  const addExperience = () => {
    const newExp: Experience = {
      num: "",
      role: "New Role",
      org: "New Company",
      location: "Location",
      date: "Date",
      description: "Description of your work.",
      bgText: "New",
      link: { href: "#", label: "Logo", logo: "" },
    };
    const updated = [...customExps, newExp];
    setContent("added_experiences", JSON.stringify(updated));
  };

  const removeExperience = (customIdx: number) => {
    const updated = customExps.filter((_, i) => i !== customIdx);
    setContent("added_experiences", JSON.stringify(updated));
  };

  const addLeadership = () => {
    const newLead: Leadership = {
      role: "New Role",
      org: "New Organization",
      date: "Date",
      description: "Description of your involvement.",
      link: { href: "#", label: "Link", logo: "" },
    };
    const updated = [...customLeads, newLead];
    setContent("added_leadership", JSON.stringify(updated));
  };

  const removeLeadership = (customIdx: number) => {
    const updated = customLeads.filter((_, i) => i !== customIdx);
    setContent("added_leadership", JSON.stringify(updated));
  };

  const getExpKey = (exp: Experience, i: number) =>
    exp.isCustom ? `cexp.${exp.customId}` : `exp.${i}`;

  const getLeadKey = (l: Leadership, i: number) =>
    l.isCustom ? `clead.${l.customId}` : `lead.${i}`;

  const expDrag = useDragReorder(experiences, "exp_order", getExpKey);
  const orderedExperiences = expDrag.orderedItems;

  const leadDrag = useDragReorder(leadership, "lead_order", getLeadKey);
  const orderedLeadership = leadDrag.orderedItems;

  function entry(item: Experience | Leadership, i: number) {
    const lead = !("num" in item);
    const key = lead ? getLeadKey(item, leadership.indexOf(item)) : getExpKey(item, experiences.indexOf(item));
    const drag = lead ? leadDrag : expDrag;
    const link = item.link;
    const remove = lead ? removeLeadership : removeExperience;
    const org = getContent(`${key}.org`, item.org);
    const logo = <EditableImage contentKey={key+".logo"} defaultSrc={link?.logo || ""} alt="" className={css.logo} />;
    return (
      <article key={key} className={`${css.row} ${drag.overIdx === i && drag.dragIdx !== i ? "drag-over" : ""}`} {...(lead ? drag.bindDropTarget(i) : {})}>
        {isAdmin && <>
          <div className={css.handle} {...drag.bindDragHandle(i)}><GripVertical size={16}/></div>
          {item.isCustom && <button aria-label={`Remove ${org}`} className={css.remove} onClick={() => remove(item.customId!)}><Trash2 size={13}/></button>}
        </>}
        {!lead && <CompanyCover name={getContent(key+".bgText",item.bgText || org)} hasLogo={!!getContent(key+".logo",link?.logo || "")}>{logo}</CompanyCover>}
        <div data-line className={css.line}>
          <div data-org className={css.org}>
            {lead && logo}
            <EditableText contentKey={`${key}.org`} defaultValue={item.org} as="h3" />
          </div>
          <div data-meta className={css.meta}>
            {!lead && item.location && item.location !== "Location" && <EditableText contentKey={key+".location"} defaultValue={item.location} className={css.date} />}
            <EditableText contentKey={`${key}.date`} defaultValue={item.date} className={css.date}/>
            {link?.href && link.href !== "#" && <a className={css.jump} aria-label={`Visit ${org}`} href={link.href} target="_blank" rel="noopener noreferrer"><ExternalLink size={16}/></a>}
          </div>
        </div>
        <EditableText contentKey={`${key}.role`} defaultValue={item.role} as="p" className={css.role}/>
        <EditableText contentKey={`${key}.desc`} defaultValue={item.description} as="p" className={css.copy} multiline/>
      </article>
    );
  }

  return (
    <>
      <WorkDeck
        title={<>
          <EditableText contentKey="section.experience.title" defaultValue="where i've worked" as="h2" className={css.title}/>
          {isAdmin && <button className={css.plus} aria-label="Add experience" onClick={addExperience}><Plus size={16}/></button>}
        </>}
        panels={orderedExperiences.map((item,i) => {
          const id=getExpKey(item, experiences.indexOf(item));
          return {
            id,
            name: getContent(id+".org", item.org),
            logo: getContent(id+".logo", item.link?.logo || ""),
            content: entry(item,i),
            drag: expDrag.bindDropTarget(i),
          };
        })}
      />
      <div id="leadership" className={`${css.story} ${css.leads}`}>
        <header className={css.rail}>
          <div>
            <EditableText contentKey="section.leadership.title" defaultValue="leadership" as="h2" className={css.subhead}/>
            {isAdmin && <button className={css.plus} aria-label="Add leadership" onClick={addLeadership}><Plus size={16}/></button>}
          </div>
        </header>
        <div className={css.list}>{orderedLeadership.map(entry)}</div>
      </div>
    </>
  );
}
