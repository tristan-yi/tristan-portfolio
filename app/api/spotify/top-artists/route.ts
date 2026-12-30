import { rankings } from "@/lib/spotify";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return rankings(request, "artists");
}
