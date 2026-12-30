import { NextResponse } from "next/server";

import { grantStore } from "./spotify-session";

type Session = {
  slot: string;
  access?: { token: string; expires: number };
  rotated?: string;
  pending?: Promise<string>;
  revoked: boolean;
  retryAfter: number;
};
const runtime = globalThis as typeof globalThis & { portfolioSpotify?: Session };

function session() {
  const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret, SPOTIFY_REFRESH_TOKEN: seed } = process.env;
  if (!id || !secret || !seed) throw new Error("Missing Spotify configuration");
  const store = grantStore(id,seed);
  if (runtime.portfolioSpotify?.slot !== store.slot) {
    runtime.portfolioSpotify = { slot:store.slot, revoked:false, retryAfter:0 };
  }
  return { state:runtime.portfolioSpotify, store, id, secret };
}

function checkRateLimit(response: Response, state: Session) {
  if (response.status === 429) {
    const seconds = Number(response.headers.get("retry-after")) || 60;
    state.retryAfter = Date.now() + seconds * 1000;
  }
}

async function refresh({ state, store, id, secret }: ReturnType<typeof session>, retry = true): Promise<string> {
  const token = state.rotated ?? await store.read();
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    headers: { Authorization: "Basic " + Buffer.from(id + ":" + secret).toString("base64") },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: token }),
  });
  checkRateLimit(response, state);
  const data = await response.json();
  if (data.error === "invalid_grant") {
    // Another server may have just stored a replacement.
    const newer = await store.read();
    if (retry && newer !== token) {
      state.rotated = newer;
      return refresh({state,store,id,secret},false);
    }
    state.revoked = true;
    console.error("Spotify authorization expired or revoked. Run node get-spotify-token.js and redeploy.");
  }
  if (!response.ok || !data.access_token) throw new Error("Spotify authorization failed");
  if (data.refresh_token && data.refresh_token !== token) {
    state.rotated = data.refresh_token;
    try {
      await store.save(data.refresh_token);
    } catch {
      console.error("Could not persist rotated Spotify authorization. Check private storage.");
    }
  }
  state.access = { token: data.access_token, expires: Date.now() + (data.expires_in - 60) * 1000 };
  return state.access.token;
}

async function spotify(path: string, retry = true): Promise<Response> {
  const context = session();
  const state = context.state;
  const access = state.access;
  if (state.revoked || Date.now() < state.retryAfter) throw new Error("Spotify unavailable");
  const token = access && access.expires > Date.now() ? access.token :
    await (state.pending ??= refresh(context).finally(() => { state.pending = undefined; }));
  const response = await fetch("https://api.spotify.com/v1/me/" + path, {
    headers: { Authorization: "Bearer " + token },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  checkRateLimit(response, state);
  if (response.status === 401 && retry) {
    if (state.access?.token === token) state.access = undefined;
    return spotify(path, false);
  }
  if (!response.ok) throw new Error("Spotify request failed");
  return response;
}

function unavailable() {
  const state = runtime.portfolioSpotify;
  const wait = state?.revoked ? 900 : Math.max(60, Math.ceil(((state?.retryAfter ?? 0) - Date.now()) / 1000));
  return NextResponse.json({ error: "Spotify unavailable" }, {
    status: 503, headers: { "Cache-Control": "no-store", "Retry-After": String(wait) },
  });
}

export async function rankings(request: Request, kind: "artists" | "tracks") {
  const range = new URL(request.url).searchParams.get("time_range") ?? "short_term";
  if (!["short_term", "medium_term", "long_term"].includes(range)) {
    return NextResponse.json({ error: "Unknown range" }, { status: 400 });
  }
  try {
    const response = await spotify("top/" + kind + "?limit=" + (kind === "tracks" ? 50 : 5) + "&time_range=" + range);
    const { items } = await response.json();
    if (!Array.isArray(items)) return unavailable();
    // Include only display metadata.
    const result = kind === "tracks" ?
      items.filter(item => /^[a-zA-Z0-9]{22}$/.test(item.id)).map(item => ({
        id:item.id, name:item.name, artists:item.artists, album:{images:item.album?.images ?? []},
      })) : {items};
    return NextResponse.json(result, {
      headers: { "Cache-Control": "public, max-age=0, s-maxage=300" },
    });
  } catch {
    return unavailable();
  }
}

export async function nowPlaying() {
  try {
    const response = await spotify("player/currently-playing");
    const data = response.status === 204 ? null : await response.json();
    const track = data?.is_playing && data.currently_playing_type === "track" ? data.item : null;
    return NextResponse.json(track?.id ? {
      isPlaying: true, id: track.id, name: track.name,
      cover: track.album?.images?.[1]?.url ?? track.album?.images?.[0]?.url,
      artist: track.artists.map((a: { name: string }) => a.name).join(", "),
    } : { isPlaying: false }, { headers: { "Cache-Control": "public, max-age=0, s-maxage=8" } });
  } catch {
    return unavailable();
  }
}
