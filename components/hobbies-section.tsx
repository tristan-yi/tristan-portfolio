"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { ArrowUpRight } from "lucide-react";
import css from "./portfolio.module.css";
import { useAdmin } from "./admin-provider";
import { EditableText } from "./editable-text";


const TravelMap = dynamic(() => import("./travel-map").then(m => m.TravelMap), { ssr: false });
const PhotographyGallery = dynamic(() => import("./photography-gallery").then(m => m.PhotographyGallery), { ssr: false });

export function HobbiesSection() {
  const [isTravelMapOpen, setIsTravelMapOpen] = useState(false);
  const [isPhotographyOpen, setIsPhotographyOpen] = useState(false);
  const { isAdmin } = useAdmin();
  const hobbies = [
    { title: "photography", desc: "Photos from my travels and everyday life.", open: () => setIsPhotographyOpen(true) },
    { title: "traveling", desc: "Explore my map and photos.", open: () => setIsTravelMapOpen(true) },
  ];
  return (
    <>
      {isTravelMapOpen && <TravelMap isOpen onClose={() => setIsTravelMapOpen(false)} />}
      {isPhotographyOpen && <PhotographyGallery isOpen onClose={() => setIsPhotographyOpen(false)} />}
      <div className={css.actions}>
        {hobbies.map((hobby, idx) => (
          <div key={idx} className={css.action}>
            <EditableText contentKey={`hobby.${idx}.title`} defaultValue={hobby.title} as="h3" className={css.actionTitle}/>
            <EditableText contentKey={`hobby.${idx}.desc`} defaultValue={hobby.desc} as="p" className={css.description}/>
            <button className={css.open} style={isAdmin ? {left:"auto"} : undefined} onClick={hobby.open} aria-label={"Open " + hobby.title}><ArrowUpRight /></button>
          </div>
        ))}
      </div>
    </>
  );
}
