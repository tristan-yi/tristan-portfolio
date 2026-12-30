"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import type { AnalyticsStats, Visit, VisitorProfile } from "@/lib/analytics";
import css from "@/app/analytics/dashboard.module.css";

const regions = new Intl.DisplayNames(["en"],{type:"region"});
export function countryName(code?:string) {
  return code && /^[a-z]{2}$/i.test(code) ? regions.of(code.toUpperCase()) ?? code : code || "Unknown";
}
function place(v:Visit) {
  let city = v.city;
  try { if(city) city=decodeURIComponent(city); } catch { /* Preserve plain text. */ }
  return [city,v.country && countryName(v.country)].filter(Boolean).join(", ") || "Unknown";
}
const when = (iso:string) => new Date(iso).toLocaleString("en-US",{timeZone:"UTC",month:"short",day:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const size = 12;

function Events({items}:{items:Visit[]}) {
  return <ul className={css.events}>
    {items.map(v=><li key={v.id}>
      <span><b>{v.page}</b><small>{v.path}</small></span>
      <span>{place(v)}<small>{[v.device_type,v.browser,v.os].filter(Boolean).join(" · ") || "Unknown device"}</small></span>
      <span>{v.referrer ? <a href={v.referrer} target="_blank" rel="noreferrer">{v.referrer.split("//")[1]}</a> : "Direct / unknown"}
        {v.name && <small>Referrer label · {v.name}</small>}
      </span>
      <time dateTime={v.timestamp}>{when(v.timestamp)}</time>
    </li>)}
  </ul>;
}

function History({person,close}:{person:VisitorProfile;close:()=>void}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const modal=ref.current!;
    modal.showModal();
    return ()=>modal.close();
  },[]);
  return <dialog ref={ref} aria-label="Visitor history" className={css.dialog}
    onCancel={close} onClick={e=>{if(e.target===e.currentTarget) close()}}>
    <article>
      <header><h2>visitor history</h2><button aria-label="Close history" onClick={close}><X size={20}/></button></header>
      <p>{person.ip} · {person.totalVisits} visits · {person.pages.length} distinct pages</p>
      <p>First seen {when(person.firstVisit)} UTC</p>
      <p>Last seen {when(person.lastVisit)} UTC</p>
      <Events items={person.visits}/>
    </article>
  </dialog>;
}

export function Activity({stats,days}:{stats:AnalyticsStats; days:number}) {
  const [profiles,setProfiles] = useState(false);
  const [page,setPage] = useState(0);
  const [search,setSearch] = useState("");
  const [result,setResult] = useState<{visitors:VisitorProfile[];total:number;page:number;error?:boolean}>();
  const [fetching,setFetching] = useState(false);
  const [person,select] = useState<VisitorProfile>();
  const [retry,setRetry] = useState(0);
  useEffect(()=>{
    if (!profiles) return;
    const abort = new AbortController();
    async function load() {
      setFetching(true);
      try {
        const res = await fetch("/api/analytics/stats",{
          method:"POST",headers:{"Content-Type":"application/json"},signal:abort.signal,
          body:JSON.stringify({days,limit:size,offset:page*size})
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!abort.signal.aborted) setResult({...data,page});
      } catch {
        if (!abort.signal.aborted) setResult({visitors:[],total:0,page,error:true});
      } finally {
        if (!abort.signal.aborted) setFetching(false);
      }
    }
    void load();
    return ()=>abort.abort();
  },[profiles,page,days,stats.asOf,retry]);
  const needle=search.trim().toLowerCase();
  const recent=stats.recentVisits.filter(v=>!needle || [v.page,v.path,v.browser,v.os,v.device_type,v.name,v.country,place(v),v.referrer||"direct"].join(" ").toLowerCase().includes(needle));
  const total=profiles ? result?.total ?? 0 : recent.length;
  const start=(profiles && result ? result.page : page)*size;
  const busy=profiles && fetching;
  return <section className={css.activity} aria-busy={busy}>
    <div className={css.bar}>
      <div className={css.tabs}>
        <button aria-pressed={!profiles} onClick={()=>{setProfiles(false);setPage(0)}}>recent visits</button>
        <button aria-pressed={profiles} onClick={()=>{setProfiles(true);setPage(0)}}>all visitors</button>
      </div>
      {!profiles && <label><Search size={16}/><input type="search" placeholder="Search recent visits" aria-label="Search recent visits"
        value={search} onChange={e=>{setPage(0);setSearch(e.target.value)}}/></label>}
    </div>
    <p className={css.note}>{profiles?"Grouped by IP · addresses masked · select a row for history":"Latest "+stats.recentVisits.length+" visits"} · UTC</p>
    {!profiles ? <Events items={recent.slice(start,start+size)}/> :
      !result ? <p role="status">Loading visitors…</p> :
      result.error ? <p role="alert">Couldn’t load visitors. <button onClick={()=>setRetry(n=>n+1)}>Retry</button></p> :
      result.visitors.map(p=><button key={p.visits[0].id} className={css.person} disabled={busy} onClick={()=>select(p)}>
        <span><b>{place(p.visits[0])}</b><small>{p.ip}</small></span>
        <span>{p.visits[0].device_type || "Unknown device"}<small>{p.visits[0].browser} · {p.visits[0].os}</small></span>
        <span>{p.totalVisits} {p.totalVisits===1?"visit":"visits"}</span>
        <time dateTime={p.lastVisit}>{when(p.lastVisit)}</time>
        <ChevronRight size={16}/>
      </button>)}
    {total===0 && (!profiles || result && !result.error) && <p>{profiles?"No visitors with a recorded IP.":"No matching visits."}</p>}
    {(total>size || page>0) && <div className={css.pager}>
      <span role="status">{busy ? "Loading visitors…" : total ? (start+1)+"–"+Math.min(total,start+size)+" of "+total.toLocaleString() : "Page "+(page+1)}</span>
      <button aria-label="Previous page" disabled={busy || !page} onClick={()=>setPage(page-1)}><ChevronLeft size={18}/></button>
      <button aria-label="Next page" disabled={busy || start+size>=total} onClick={()=>setPage(page+1)}><ChevronRight size={18}/></button>
    </div>}
    {person && <History person={person} close={()=>select(undefined)}/>}
  </section>;
}
