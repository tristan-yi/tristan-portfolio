"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Download, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/components/admin-provider";
import { VisitsChart } from "@/components/analytics/visits-chart";
import { Activity, countryName } from "@/components/analytics/activity";
import type { AnalyticsStats } from "@/lib/analytics";
import css from "./dashboard.module.css";

type Dimension = keyof AnalyticsStats["rankings"];
function Breakdown({stats,options}:{stats:AnalyticsStats; options:Dimension[]}) {
  const [choice,choose] = useState(options[0]);
  const [more,expand] = useState(false);
  const items = stats.rankings[choice];
  return <section className={css.breakdown}>
    <div className={css.tabs}>
      {options.map(key=><button key={key} aria-pressed={choice===key} onClick={()=>{choose(key);expand(false)}}>{key}</button>)}
    </div>
    <ol>
      {items.slice(0,more?items.length:5).map(({label,count})=>{
        const share = count / Math.max(1,stats.totalVisits)*100;
        const title = choice==="countries"?countryName(label):label;
        return <li key={label}>
          <span title={title}>{title}</span>
          <span className={css.meter}><i style={{width:share+"%"}}/></span>
          <b>{count.toLocaleString()}</b><small>{share<1?"<1":Math.round(share)}%</small>
        </li>;
      })}
    </ol>
    {items.length>5 && <button className={css.more} onClick={()=>expand(!more)}>{more?"Show fewer":"Show top "+items.length}</button>}
  </section>;
}

function download(stats:AnalyticsStats) {
  const csv = ["Date (UTC),Visits,Unique visitors",...stats.visitsOverTime.map(row=>[row.date,row.count,row.unique].join(","))].join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  link.download = "tristanyi-"+stats.visitsOverTime[0].date+"-to-"+stats.asOf.slice(0,10)+".csv";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}

export default function AnalyticsPage() {
  const router = useRouter();
  const {isAdmin,loaded} = useAdmin();
  const [days,setDays] = useState(30);
  const [retry,setRetry] = useState(0);
  const [report,setReport] = useState<{days:number;stats:AnalyticsStats}>();
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState(false);
  useEffect(()=>{
    if (!loaded) return;
    if (!isAdmin) {
      const redirect = setTimeout(()=>{
        if (!document.cookie.split(";").some(c=>c.trim()==="analytics_unlocked=true")) router.replace("/");
      },150);
      return ()=>clearTimeout(redirect);
    }
    const escape = (e:KeyboardEvent)=>{
      if (e.key==="Escape" && !document.querySelector("dialog[open]") && !(e.target instanceof HTMLInputElement)) router.push("/");
    };
    window.addEventListener("keydown",escape);
    return ()=>window.removeEventListener("keydown",escape);
  },[loaded,isAdmin,router]);

  useEffect(()=>{
    if (!isAdmin) return;
    const abort = new AbortController();
    async function refresh() {
      setLoading(true);
      setError(false);
      try {
        const res = await fetch("/api/analytics/stats?days="+days,{cache:"no-store",signal:abort.signal});
        if (res.status===401) {router.replace("/");return;}
        if (!res.ok) throw new Error();
        const stats:AnalyticsStats = await res.json();
        if (!abort.signal.aborted) setReport({stats,days});
      } catch {
        if (!abort.signal.aborted) setError(true);
      } finally {
        if (!abort.signal.aborted) setLoading(false);
      }
    }
    void refresh();
    return ()=>abort.abort();
  },[isAdmin,days,retry,router]);

  const stats = report?.days===days ? report.stats : undefined;
  if (!isAdmin) return <main className={css.page}><p role="status">Checking access…</p></main>;
  return <main className={css.page}>
    <div className={css.shell}>
      <header className={css.toolbar}>
        <Link href="/"><ArrowLeft size={17}/>tristanyi.com</Link>
        <div>
          {stats && <time dateTime={stats.asOf}>Updated {new Date(stats.asOf).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})}</time>}
          <button aria-label="Refresh analytics" title="Refresh" onClick={()=>setRetry(i=>i+1)} disabled={loading}><RefreshCw size={17} className={loading?css.spin:""}/></button>
          <button onClick={()=>stats && download(stats)} disabled={!stats} aria-label="Download daily totals as CSV"><Download size={17}/> CSV</button>
        </div>
      </header>
      <div className={css.heading}>
        <h1>analytics<span aria-hidden="true"/></h1>
        <div className={css.period} role="group" aria-label="Reporting period">
          {[7,30,90,0].map(n=><button key={n} aria-pressed={days===n} onClick={()=>setDays(n)}>{n?n+" days":"Lifetime"}</button>)}
        </div>
      </div>
      {error && <p role="alert" className={css.notice}>Couldn’t load this report. {stats && "Showing your last successful refresh. "}<button onClick={()=>setRetry(i=>i+1)}>Try again</button></p>}
      {!stats && loading && <p className={css.notice} role="status">Loading visits…</p>}
      {stats && <>
        {stats.totalVisits===0 && <p className={css.notice}>No visits recorded in this period.</p>}
        <VisitsChart key={days} stats={stats}/>
        {!!stats.totalVisits && <>
          <div className={css.split}>
            <Breakdown stats={stats} options={["sources","pages"]}/>
            <Breakdown stats={stats} options={["countries","devices","browsers"]}/>
          </div>
          <Activity key={days} stats={stats} days={days}/>
        </>}
      </>}
    </div>
  </main>;
}
