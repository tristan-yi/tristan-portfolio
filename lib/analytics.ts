import { neon } from '@neondatabase/serverless';

export interface AnalyticsEvent {
  id?: string;
  page: string;
  path: string;
  referrer?: string;
  user_agent?: string;
  ip?: string;
  country?: string;
  city?: string;
  device_type?: string;
  browser?: string;
  os?: string;
  name?: string;
  timestamp?: Date;
}

// Get database connection
function getDb() {
  if (!process.env.POSTGRES_URL) {
    console.warn('POSTGRES_URL environment variable is not set - analytics will be disabled');
    return null;
  }
  try {
    return neon(process.env.POSTGRES_URL);
  } catch (error) {
    console.error('Failed to initialize database connection:', error);
    return null;
  }
}

// Log a visit/event
export async function logVisit(event: AnalyticsEvent): Promise<void> {
  try {
    const sql = getDb();
    if (!sql) {
      // Silently fail if database is not configured
      return;
    }
    
    // Create table if it doesn't exist (idempotent)
    await sql`
      CREATE TABLE IF NOT EXISTS analytics_events (
        id SERIAL PRIMARY KEY,
        page VARCHAR(255) NOT NULL,
        path VARCHAR(255) NOT NULL,
        referrer TEXT,
        user_agent TEXT,
        ip VARCHAR(45),
        country VARCHAR(100),
        city VARCHAR(100),
        device_type VARCHAR(50),
        browser VARCHAR(100),
        os VARCHAR(100),
        name VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;
    
    // Add name column if it doesn't exist (for existing databases)
    try {
      await sql`ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS name VARCHAR(255)`;
    } catch (e) {
      // Column might already exist, ignore
    }
    
    await sql`
      INSERT INTO analytics_events (
        page, path, referrer, user_agent, ip, country, city, device_type, browser, os, name
      ) VALUES (
        ${event.page},
        ${event.path},
        ${event.referrer || null},
        ${event.user_agent || null},
        ${event.ip || null},
        ${event.country || null},
        ${event.city || null},
        ${event.device_type || null},
        ${event.browser || null},
        ${event.os || null},
        ${event.name || null}
      )
    `;
  } catch (error) {
    console.error('Error logging visit:', error);
    // Don't throw - analytics shouldn't break the site
  }
}

// Reporting uses only SELECTs. The tracker above owns ingestion and table setup.
export type Visit = Pick<AnalyticsEvent,"name"|"country"|"city"|"browser"|"os"|"device_type"|"referrer"|"page"|"path"> & {
  id:string;
  timestamp:string;
};
export type VisitorProfile = {
  ip:string; firstVisit:string; lastVisit:string; totalVisits:number;
  pages:string[]; visits:Visit[];
};
export type Daily = { date:string; count:number; unique:number };
export type Ranking = { label:string; count:number };
export type AnalyticsStats = {
  asOf:string;
  totalVisits:number;
  uniqueVisitors:number;
  previous:{totalVisits:number;uniqueVisitors:number} | null;
  visitsOverTime:Daily[];
  rankings:Record<"sources"|"pages"|"countries"|"devices"|"browsers", Ranking[]>;
  recentVisits:Visit[];
};

const day = 86_400_000;
function period(days:number, now:Date) {
  const today = Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate());
  return days ? today - (days-1)*day : 0;
}

function visit(row:Record<string,unknown>):Visit {
  // Avoid returning arbitrary query strings or credentials from incoming URLs.
  let referrer: string | undefined;
  if (row.referrer) {
    try {
      const url = new URL(String(row.referrer));
      if (["https:","http:"].includes(url.protocol)) referrer = url.origin;
    } catch { /* Missing or invalid referrer. */ }
  }
  return {
    id:String(row.id), page:String(row.page), path:String(row.path).split(/[?#]/)[0],
    name:row.name as string, city:row.city as string, country:row.country as string,
    browser:row.browser as string, device_type:row.device_type as string, os:row.os as string,
    timestamp:new Date(row.created_at as string).toISOString(), referrer,
  };
}

export async function getAnalyticsStats(days = 30):Promise<AnalyticsStats> {
  const sql = getDb();
  if (!sql) throw new Error("Reporting unavailable");
  const now = new Date();
  const start = period(days,now);
  const startISO = new Date(start).toISOString();
  const previousStart = new Date(start-days*day).toISOString();
  const previousEnd = new Date(+now-days*day).toISOString();

  // Compare the same elapsed portion of the previous period, including today
  // only through the current UTC time. Both totals share a single snapshot.
  const [data] = await sql`
    WITH windowed AS (
      SELECT id, page, path, country, city, device_type, browser, os, name, created_at, referrer,
        NULLIF(ip,'') AS ip, created_at >= ${startISO}::timestamp AS current_period
      FROM analytics_events
      WHERE created_at >= ${previousStart}::timestamp AND created_at <= ${now.toISOString()}::timestamp
        AND (created_at >= ${startISO}::timestamp OR created_at <= ${previousEnd}::timestamp)
    ), selected AS (
      SELECT * FROM windowed WHERE current_period
    ), daily AS (
      SELECT to_char(created_at, 'YYYY-MM-DD') AS date, count(*) AS count, count(DISTINCT ip) AS visitors
      FROM selected GROUP BY 1
    ), breakdown AS (
      SELECT dimension, label, count(*) AS count
      FROM selected
      CROSS JOIN LATERAL (VALUES
        ('pages',coalesce(nullif(page,''),'Unknown')),
        ('countries',coalesce(nullif(country,''),'Unknown')),
        ('browsers',coalesce(nullif(browser,''),'Unknown')),
        ('devices',coalesce(nullif(device_type,''),'Unknown')),
        ('sources',coalesce(substring(lower(referrer) from '^https?://(?:www[.])?([a-z0-9.-]+)'), 'Direct / unknown'))
      ) AS categories(dimension,label)
      GROUP BY 1,2
    ), ranked AS (
      SELECT *,row_number() OVER (PARTITION BY dimension ORDER BY count DESC,label) AS rank
      FROM breakdown
    ), recent AS (
      SELECT id,page,path,referrer,country,city,device_type,browser,os,name,created_at
      FROM selected ORDER BY created_at DESC,id DESC LIMIT 200
    )
    SELECT
      count(*) FILTER (WHERE current_period) AS visits,
      count(DISTINCT ip) FILTER (WHERE current_period) AS visitors,
      count(*) FILTER (WHERE NOT current_period) AS prior_visits,
      count(DISTINCT ip) FILTER (WHERE NOT current_period) AS prior_visitors,
      (SELECT json_agg(daily ORDER BY date) FROM daily) AS daily,
      (SELECT json_agg(ranked ORDER BY rank) FROM ranked WHERE rank <= 30) AS breakdown,
      (SELECT json_agg(recent ORDER BY created_at DESC,id DESC) FROM recent) AS recent
    FROM windowed
  `;
  const rankings:AnalyticsStats["rankings"] = {pages:[],sources:[],countries:[],browsers:[],devices:[]};
  for (const row of data.breakdown ?? []) {
    rankings[row.dimension as keyof typeof rankings].push({label:row.label,count:Number(row.count)});
  }
  const counts = new Map<string,Daily>();
  for (const row of data.daily ?? []) {
    counts.set(row.date,{date:row.date,count:Number(row.count),unique:Number(row.visitors)});
  }
  const first = days ? start : Date.parse(data.daily?.[0]?.date ?? now.toISOString());
  const visitsOverTime:Daily[] = [];
  for (let time=first; time<=+now; time+=day) {
    const date = new Date(time).toISOString().slice(0,10);
    visitsOverTime.push(counts.get(date) ?? {date,count:0,unique:0});
  }
  return {
    asOf:now.toISOString(), totalVisits:Number(data.visits), uniqueVisitors:Number(data.visitors),
    previous:days ? {totalVisits:Number(data.prior_visits),uniqueVisitors:Number(data.prior_visitors)} : null,
    rankings, recentVisits:(data.recent ?? []).map(visit), visitsOverTime,
  };
}

function mask(ip:string) {
  if (ip.includes(":")) return ip.split(":").slice(0,2).join(":") + ":…";
  const parts = ip.split(".");
  return parts.length === 4 ? parts.slice(0,2).join(".") + ".x.x" : "Unknown";
}

// Load only the open page, with all its histories in one query. No raw IP
// or user agent needs to travel to the browser.
export async function getAllVisitors(days=30,limit=12,offset=0) {
  const sql = getDb();
  if (!sql) throw new Error("Reporting unavailable");
  const now = new Date();
  const start = new Date(period(days,now)).toISOString();
  const rows = await sql`
    WITH selected AS (
      SELECT id, ip, page, path, referrer, country, city, device_type, browser, os, name, created_at
      FROM analytics_events
      WHERE created_at BETWEEN ${start}::timestamp AND ${now.toISOString()}::timestamp AND ip IS NOT NULL AND ip <> ''
    ), profiles AS (
      SELECT ip, max(created_at) AS last_visit, count(*) OVER () AS total
      FROM selected GROUP BY ip ORDER BY last_visit DESC,ip
      LIMIT ${limit} OFFSET ${offset}
    )
    SELECT p.total, s.* FROM profiles p JOIN selected s ON s.ip = p.ip
    ORDER BY p.last_visit DESC, p.ip, s.created_at DESC, s.id DESC
  `;
  const byIP = new Map<string,Visit[]>();
  for (const row of rows) {
    if (!byIP.has(row.ip)) byIP.set(row.ip,[]);
    byIP.get(row.ip)!.push(visit(row));
  }
  const visitors:VisitorProfile[] = Array.from(byIP,([ip,visits])=>({
    ip:mask(ip), firstVisit:visits[visits.length-1].timestamp, lastVisit:visits[0].timestamp,
    totalVisits:visits.length, pages:Array.from(new Set(visits.map(v=>v.page))), visits,
  }));
  return {visitors,total:Number(rows[0]?.total ?? 0)};
}
