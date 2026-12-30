"use client";

import { createContext, useContext, useEffect, useState, useRef, type MutableRefObject, type ReactNode } from "react";

type Artist = { id: string; name: string; images?: { url: string }[] };
type Track = { id: string; name: string; artists: Artist[]; album: { images: { url: string }[] } };
type Playing = { isPlaying: false } | { isPlaying: true; name: string; artist: string; id: string; cover?: string };
export const ranges = { short_term: "4 weeks", medium_term: "6 months", long_term: "1 year" };
export type Range = keyof typeof ranges;

function useSpotify<T>(path: string, interval: number, visible: boolean) {
  // Keep the latest successful ranking through a brief outage.
  // Never hold on to a now-playing status after a failed poll.
  const recent = useRef(new Map<string,{data:T; updated:number}>());
  const [result, setResult] = useState<{ path: string; data: T | null }>();
  useEffect(() => {
    if (!visible) return;
    let timer: ReturnType<typeof setTimeout>;
    let current: AbortController | undefined;
    async function update() {
      clearTimeout(timer);
      current?.abort();
      if (document.hidden) return;
      current = new AbortController();
      const { signal } = current;
      let delay = interval;
      try {
        const response = await fetch("/api/spotify/" + path, { signal, cache: "no-store" });
        if (!response.ok) {
          delay = Math.max(60000, (Number(response.headers.get("retry-after")) || 60) * 1000);
          throw new Error("Unavailable");
        }
        const data: T = await response.json();
        if (!signal.aborted) {
          if (path !== "now-playing") recent.current.set(path,{data,updated:Date.now()});
          setResult({ path, data });
        }
      } catch {
        if (!signal.aborted) {
          const last = recent.current.get(path);
          const data = last && Date.now() - last.updated < 1800000 ? last.data : null;
          setResult({ path, data });
        }
      } finally {
        if (!signal.aborted) timer = setTimeout(update, delay);
      }
    }
    function onVisibilityChange() {
      if (document.hidden && path === "now-playing") setResult(undefined);
      void update();
    }
    void update();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("online", update);
    return () => {
      current?.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("online", update);
    };
  }, [path, interval, visible]);
  return result?.path === path ? result.data : undefined;
}

export type Song = { id: string; title: string; artist: string; artistIds?: string[]; cover?: string };
type SpotifyData = {
  chooseRef: MutableRefObject<((song: Song) => void) | null>;
  live?: Song;
  range: Range;
  requested: Range;
  setRange: (range: Range) => void;
  setVisible: (visible: boolean) => void;
  artists?: Artist[];
  visible: boolean;
  songs: Song[];
  ranked: boolean;
  loading: boolean;
  unavailable: boolean;
};

const Spotify = createContext<SpotifyData | null>(null);

export function useSpotifyData() {
  const data = useContext(Spotify);
  if (!data) throw new Error("Missing SpotifyProvider");
  return data;
}

// The corner player stays visible even when the chart is below the fold.
export function SpotifyProvider({ children }: { children: ReactNode }) {
  const chooseRef = useRef<((song: Song) => void) | null>(null);
  const [requested, setRange] = useState<Range>("short_term");
  const [visible, setVisible] = useState(false);
  const nextTracks = useSpotify<Track[]>("top-tracks?time_range=" + requested, 300000, true);
  const nextArtists = useSpotify<{ items: Artist[] }>("top-artists?time_range=" + requested, 300000, visible);
  const playing = useSpotify<Playing>("now-playing", 15000, true);

  // Keep the previous sleeve, list and player together until the new period
  // is ready. On the initial visit the player only needs the tracks.
  const [last, setLast] = useState<{range: Range; tracks: Track[] | null; artists?: Artist[]}>();
  const ready = nextTracks !== undefined && (!visible || nextArtists !== undefined);
  if (ready && (last?.range !== requested || last.tracks !== nextTracks || last.artists !== nextArtists?.items)) {
    setLast({range: requested, tracks: nextTracks, artists: nextArtists?.items});
  }
  const pending = last && last.range !== requested && !ready;
  const range = pending ? last.range : requested;
  const tracks = pending ? last.tracks : nextTracks;
  // Undefined reserves space until the first artist response settles.
  const artists = pending ? last.artists : nextArtists === undefined ? undefined : nextArtists?.items ?? [];
  const ranked = Array.isArray(tracks) && tracks.length > 0;
  const live = playing?.isPlaying ? { ...playing, title: playing.name } : undefined;
  const asSong = (t: Track): Song => ({
    artistIds:t.artists.map(a=>a.id), title: t.name, artist: t.artists.map(a => a.name).join(", "),
    cover: t.album?.images?.[1]?.url ?? t.album?.images?.[0]?.url, id: t.id,
  });
  const songs = ranked ? tracks.map(asSong) : [];
  const loading = tracks === undefined;
  return <Spotify.Provider value={{ chooseRef, live, range, requested, setRange, songs, ranked, loading, unavailable: tracks === null, artists, visible, setVisible }}>
    {children}
  </Spotify.Provider>;
}
