"use client";

import { useState } from "react";
import type { AnalyticsStats } from "@/lib/analytics";
import css from "@/app/analytics/dashboard.module.css";

const num = (n:number) => n.toLocaleString("en-US");
const date = (s:string,year=false) => new Date(s).toLocaleDateString("en-US",{month:"short",day:"numeric",year:year?"numeric":undefined,timeZone:"UTC"});

function delta(current:number,previous?:number) {
  if (previous === undefined) return null;
  if (!previous) return current ? "new" : "—";
  const change = (current-previous)/previous*100;
  return (change>0 ? "+" : "") + Number(change.toFixed(1)) + "%";
}

export function VisitsChart({stats}:{stats:AnalyticsStats}) {
  const [kind,setKind] = useState<"count"|"unique">("count");
  const [cursor,setCursor] = useState<number|null>(null);
  const series = stats.visitsOverTime;
  const length = series.length;
  const peak = series.reduce((best,p,i)=>p[kind]>series[best][kind] ? i : best,0);
  const high = series[peak][kind];
  const ticks = Math.max(1,Math.min(4,high));
  const max = ticks*Math.max(1, Math.ceil(high/ticks));
  const x = (i:number)=>length===1 ? 50 : 100*i/(length-1);
  const y = (i:number)=>100*(1-series[i][kind]/max);
  const line = series.map((_,i)=>(i?"L":"M")+x(i).toFixed(3)+" "+y(i).toFixed(3)).join(" ");
  const at = Math.min(length-1,cursor ?? peak);
  const shown = series[at];
  const labels = Math.min(length===7 ? 4 : 5,length);
  const metric = kind==="count"?"visits":"unique visitors";

  return <section className={css.overview} aria-label="Traffic overview">
    <div className={css.metrics}>
      {(["count","unique"] as const).map(id=>{
        const field = id==="count"?"totalVisits":"uniqueVisitors";
        return <button key={id} aria-pressed={kind===id} onClick={()=>{setKind(id);setCursor(null)}}>
          <span>{id==="count"?"visits":"unique visitors"}</span>
          <strong>{num(stats[field])}</strong>
          {stats.previous && <small>{delta(stats[field],stats.previous[field])}</small>}
        </button>;
      })}
      <div className={css.readout} aria-live="polite">
        <span>{cursor===null?"peak · ":""}{date(shown.date,true)}</span>
        <b>{num(shown[kind])} {metric}</b>
      </div>
    </div>
    <div className={css.plot}>
      {Array.from({length:ticks+1},(_,i)=><div className={css.gridline} key={i} style={{top:i*100/ticks+"%"}}>
        <span>{num(max-i*max/ticks)}</span>
      </div>)}
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs><linearGradient id="glow" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#ff7755" stopOpacity=".35"/><stop offset="1" stopColor="#ed4731" stopOpacity=".015"/>
        </linearGradient></defs>
        {length>1 && <>
          <path d={line+" L100 100 L0 100 Z"} fill="url(#glow)"/>
          <path d={line} fill="none" stroke="#ff896a" strokeWidth="2.4" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
        </>}
      </svg>
      <i className={css.guide} style={{left:x(at)+"%",top:y(at)+"%"}}/>
      <input aria-label="Explore daily traffic" type="range" min={0} max={length-1} value={at}
        aria-valuetext={date(shown.date,true)+", "+shown[kind]+" "+metric}
        onChange={e=>setCursor(Number(e.currentTarget.value))}
        onPointerMove={e=>{
          if (e.pointerType==="mouse") {
            const rect=e.currentTarget.getBoundingClientRect();
            setCursor(Math.round(Math.min(1,Math.max(0,(e.clientX-rect.left)/rect.width))*(length-1)));
          }
        }}
        onPointerLeave={e=>{if(e.pointerType==="mouse")setCursor(null)}}
        onBlur={()=>setCursor(null)}/>
      <div className={css.axis}>
        {Array.from({length:labels},(_,i)=>{
          const index = Math.round(i*(length-1)/Math.max(1,labels-1));
          return <span key={i}>{date(series[index].date,length>365)}</span>;
        })}
      </div>
    </div>
    <p className={css.note}>{stats.previous ? "Change vs. the previous "+length+" days at the same UTC cutoff." : "All recorded visits."} Unique visitors are estimated by IP. Dates in UTC.</p>
  </section>;
}
