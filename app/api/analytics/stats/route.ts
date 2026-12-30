import { NextRequest, NextResponse } from "next/server";
import { getAnalyticsStats, getAllVisitors } from "@/lib/analytics";

export const dynamic = "force-dynamic";
const headers = {"Cache-Control":"private, no-store"};
const allowed = (request:NextRequest) => request.cookies.get("analytics_unlocked")?.value === "true";
const error = (status:number) => NextResponse.json({error:status === 401 ? "Unauthorized" : "Report unavailable"},{status,headers});

function range(value:unknown) {
  const days = Number(value ?? 30);
  return [0,7,30,90].includes(days) ? days : 30;
}

export async function GET(request:NextRequest) {
  if (!allowed(request)) return error(401);
  try {
    const report = await getAnalyticsStats(range(request.nextUrl.searchParams.get("days")));
    return NextResponse.json(report,{headers});
  } catch {
    return error(503);
  }
}

// Existing visitor pagination contract. Only reads records.
export async function POST(request:NextRequest) {
  if (!allowed(request)) return error(401);
  try {
    const params = await request.json();
    const limit = Math.max(1,Math.min(100,Math.trunc(Number(params.limit)) || 12));
    const offset = Math.max(0,Math.trunc(Number(params.offset)) || 0);
    return NextResponse.json(await getAllVisitors(range(params.days),limit,offset),{headers});
  } catch {
    return error(503);
  }
}
