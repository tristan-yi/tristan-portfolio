"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { ArrowUpRight } from "lucide-react";
import css from "./portfolio.module.css";
import { useAdmin } from "./admin-provider";
import { EditableText } from "./editable-text";

const GoalsChecklist = dynamic(
  () => import("./goals-checklist").then((m) => m.GoalsChecklist),
  { ssr: false }
);

export function GoalsSection() {
  const [isOpen, setIsOpen] = useState(false);

  const { isAdmin } = useAdmin();
  return (
    <>
      {isOpen && <GoalsChecklist isOpen onClose={() => setIsOpen(false)} />}
      <div className={css.action}>
        <EditableText contentKey="goals.card.title" defaultValue="2026 goals" as="h3" className={css.actionTitle}/>
        <EditableText contentKey="goals.card.desc" defaultValue="What I'm working towards this year." as="p" className={css.description}/>
        <button className={css.open} style={isAdmin ? {left:"auto"} : undefined} onClick={() => setIsOpen(true)} aria-label="Open goals checklist"><ArrowUpRight /></button>
      </div>
    </>
  );
}
