"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Disc3, ListMusic, X } from "lucide-react";
import { ranges, type Song, useSpotifyData } from "./spotify-data";
import css from "./local-music-player.module.css";

function Sleeve({ song }: { song?: Song }) {
  return <span className={css.sleeve} aria-hidden="true">
    <span className={css.vinyl} />
    {song?.cover ? <Image key={song.cover} src={song.cover} width={112} height={112} alt="" unoptimized /> : <Disc3 />}
  </span>;
}

export function LocalMusicPlayer() {
  const { chooseRef, range, songs, live, loading, unavailable } = useSpotifyData();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<{ range: string; id: string }>();
  const selected = pick?.range === range ? songs.find(track => track.id === pick.id) : undefined;
  const song = selected ?? live ?? songs[0];
  const rank = songs.findIndex(track => track.id === song?.id);
  const isLive = !!live && song?.id === live.id;
  const label = song ? song.title + " by " + song.artist : "Spotify";
  const status = isLive ? "on Spotify now" : "top tracks · " + ranges[range];

  useEffect(() => {
    chooseRef.current = track => {
      setPick({range, id:track.id});
      setOpen(true);
    };
    return () => { chooseRef.current = null; };
  }, [chooseRef, range]);

  useEffect(() => {
    function dismiss() { setOpen(false); }
    window.addEventListener("music:close", dismiss);
    return () => window.removeEventListener("music:close", dismiss);
  }, []);

  useEffect(() => {
    if (!open) return;
    close.current?.focus({ preventScroll: true });
    function outside(event: Event) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
      }
    }
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  return (
    <div ref={root} data-corner-player className={css.player} data-spinning={isLive}>
      <button className={css.mini} ref={trigger} aria-expanded={open} aria-controls="song-panel"
        aria-label={(open ? "Collapse music" : "Show music") + " · " + label + " · " + status}
        onClick={() => setOpen(!open)}>
        <Sleeve song={song} />
        <span className={css.text} key={label}>
          <strong>{song?.title ?? (loading ? "loading…" : "music")}</strong>
          <small>{song?.artist ?? "Spotify"}</small>
        </span>
        {open ? <ChevronDown size={17}/> : <ListMusic size={17}/>}
      </button>
      <section className={css.panel} id="song-panel" aria-label="Spotify rankings" hidden={!open}>
        <header>
          <h3>top tracks · {ranges[range]}</h3>
          <button ref={close} className={css.close} aria-label="Close music" onClick={() => {
            setOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }}><X size={18}/></button>
        </header>
        {song && <div className={css.feature}>
          <Sleeve song={song}/>
          <div className={css.text} key={label}>
            <small>{isLive ? "on Spotify now" : "#" + String(rank+1).padStart(2,"0")}</small>
            <strong>{song.title}</strong>
            <span>{song.artist}</span>
          </div>
        </div>}
        {songs.length > 0 ? (
          <ol key={range} className={css.queue} aria-label="Spotify top tracks">
            {songs.map((track, i) => <li key={track.id}>
              <button aria-pressed={rank === i} onClick={() => setPick({range,id:track.id})}>
                <span>{String(i+1).padStart(2,"0")}</span>
                {track.cover ? <Image width={32} height={32} src={track.cover} alt="" unoptimized /> : <Disc3 size={20}/>}
                <span className={css.text}><strong>{track.title}</strong><small>{track.artist}</small></span>
              </button>
            </li>)}
          </ol>
        ) : <p className={css.error}>{loading ? "Loading Spotify…" : unavailable ?
          "Spotify is unavailable. Retrying automatically." : "No top tracks in this period."}</p>}
      </section>
    </div>
  );
}
