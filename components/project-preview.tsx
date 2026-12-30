"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { Flame, Gamepad2, QrCode, Eye, X, Package, Store, Check } from "lucide-react";
import css from "./project-preview.module.css";

function projectKind(title: string) {
  const name = title.toLowerCase().replace(/[^a-z]/g,"");
  if (name.startsWith("thiswebsite")) return "site";
  return ["chameleon","gohelpme","devilstracker","maedo","excess"].includes(name) ? name : null;
}

// Read-only excerpts of the landing screens. Keep the previews independent
// of the apps' sign-in, location, and database connections.
function Screen({kind}: {kind:string}) {
  switch (kind) {
    case "site":
      return <Image src="/tristan-yi-night.png" width={600} height={315} alt="Tristan Yi's night skyline" />;
    case "gohelpme":
      return <div className={css.help}>
        <strong>⛈️ GoHelpMe</strong>
        <span>❗ Find Help</span><span>🤝 Volunteer</span><span>🗺️ View Map</span>
      </div>;
    case "devilstracker":
      return <div className={css.devils}>
        <Flame fill="currentColor"/><strong>The Devil&apos;s Tracker</strong>
        <p>Track Your Poker Fortune</p>
        <div>
          <span><Gamepad2/><b>Host Game</b>Create a new poker game and invite players</span>
          <span><QrCode/><b>Join Game</b>Scan QR code to join an existing game</span>
        </div>
      </div>;
    case "excess":
      return <div className={css.excess}>
        <strong>Excess</strong>
        <p>Connecting underserved communities with unclaimed resources. Find housing, food, and energy support.</p>
        <div>Find resources near you
          <span>Enter your zipcode (e.g., 30303)<b>Search</b></span>
        </div>
      </div>;
    case "chameleon":
      return <div className={css.frames}>
        <strong>chameleon</strong>
        <div>{[0,1,2,3,4,5].map(i=><span key={i}/>)}</div>
        <p>Frame-by-frame scene analysis</p>
      </div>;
    default:
      return <div className={css.sync}>
        <strong>maedo</strong>
        <div><Package/><span/><Store/><Store/><Store/><Check/></div>
        <p>List once. Sync across marketplaces.</p>
      </div>;
  }
}

export function ProjectPreview({title}: {title:string}) {
  const kind = projectKind(title);
  const dialog = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [hover,setHover] = useState(false);
  const [expanded,setExpanded] = useState(false);
  const point = useRef({x:0,y:0});

  useEffect(()=>{
    if (!hover) return;
    const el = card.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let x=0, y=0, raf=0, previous=0;
    const bounds = el.getBoundingClientRect();
    const tick = (now:number) => {
      const {x:mx,y:my} = point.current;
      const left = mx+34+bounds.width > innerWidth-18 ? mx-bounds.width-34 : mx+34;
      const top = Math.max(82,Math.min(innerHeight-bounds.height-28,my-bounds.height*.5));
      const dt = Math.min(64,now-previous);
      const factor = reduced || !previous ? 1 : 1-Math.exp(-dt/65);
      previous = now;
      x+=(left-x)*factor;
      y+=(top-y)*factor;
      const tilt = reduced ? 0 : Math.min(10,Math.max(-10,(left-x)*.16));
      el.style.transform = "translate3d("+x+"px,"+y+"px,0) perspective(850px) rotateY("+tilt+"deg) rotateZ("+(reduced?0:-3+tilt*.18)+"deg)";
      raf = Math.abs(left-x)+Math.abs(top-y)>.15 ? requestAnimationFrame(tick) : 0;
    };
    const move = () => { if (!raf) raf=requestAnimationFrame(tick); };
    const hide = () => setHover(false);
    const escape = (event:KeyboardEvent) => {if(event.key==="Escape") hide();};
    tick(performance.now());
    window.addEventListener("pointermove",move);
    window.addEventListener("scroll",hide,{passive:true});
    window.addEventListener("resize",hide);
    window.addEventListener("keydown",escape);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove",move);
      window.removeEventListener("scroll",hide);
      window.removeEventListener("resize",hide);
      window.removeEventListener("keydown",escape);
    };
  },[hover]);

  if (!kind) return <h3>{title}</h3>;
  function follow(e:PointerEvent) {
    if (e.pointerType !== "mouse" || innerWidth < 760 || expanded) return;
    point.current = {x:e.clientX,y:e.clientY};
    setHover(true);
  }
  const concept = kind==="chameleon" || kind==="maedo";
  return <>
    <h3><button className={css.trigger} aria-haspopup="dialog" aria-label={"Preview "+title}
      onPointerMove={follow} onPointerLeave={()=>setHover(false)}
      onClick={()=>{setHover(false);setExpanded(true);dialog.current?.showModal();}}>
      {title}<Eye size={16} aria-hidden="true"/>
    </button></h3>
    {hover && createPortal(<div className={css.float} ref={card} aria-hidden="true">
      <div className={css.surface}><Screen kind={kind}/></div>
    </div>,document.body)}
    <dialog className={css.dialog} ref={dialog} aria-label={title} onClose={()=>setExpanded(false)}
      onClick={e=>{if(e.target===e.currentTarget) dialog.current?.close();}}>
      <header>{concept ? "how it works" : title + " · preview"}<button aria-label="Close project preview" onClick={()=>dialog.current?.close()}><X size={20}/></button></header>
      {expanded && <div className={css.surface}><Screen kind={kind}/></div>}
    </dialog>
  </>;
}
