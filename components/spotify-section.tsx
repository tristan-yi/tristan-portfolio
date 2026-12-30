"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { ranges, useSpotifyData, type Range } from "./spotify-data";
import { RecordSleeve } from "./record-sleeve";
import { EditableText } from "./editable-text";
import css from "./portfolio.module.css";
import styles from "./spotify-section.module.css";

export function SpotifySection() {
  const root = useRef<HTMLDivElement>(null);
  const { range, requested, setRange, songs, live, chooseRef, ranked, loading, unavailable, artists, visible, setVisible } = useSpotifyData();
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "950px 0px" });
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, [setVisible]);

  const first = artists?.[0];
  const cover = first && songs.find(song=>song.artistIds?.includes(first.id))?.cover;
  const artwork = cover ?? first?.images?.[0]?.url;
  const artistName = first?.name ?? "";
  const longestWord = Math.max(...artistName.split(/\s+/).map(word=>word.length));
  const showRanges = loading || first || ranked || range !== "short_term";
  return (
    <div className={styles.wrap} ref={root}>
      {artwork && <div key={artwork} aria-hidden="true" className={styles.wash} style={{backgroundImage:"url("+JSON.stringify(artwork)+")"}}/>}
      <div className={styles.head}>
        <div>
          <EditableText as="h2" contentKey="section.music.title" defaultValue="Music" className={css.title} />
        </div>
        {showRanges && <div className={styles.ranges} role="group" aria-label="Spotify listening period">
          {(Object.keys(ranges) as Range[]).map(r =>
            <button key={r} aria-pressed={r === requested} onClick={() => setRange(r)}>{ranges[r]}</button>
          )}
        </div>}
      </div>
      <div className={styles.poster} data-record data-near={visible} data-waiting-artists={artists === undefined && !unavailable} aria-busy={loading || range !== requested}>
        <div className={styles.feature}>
          <div className={styles.label}>{first ? "#01 artist  /  past " + ranges[range] : "Spotify  /  past " + ranges[range]}</div>
          <RecordSleeve src={first?.images?.[0]?.url} period={range}/>
          <h3 key={first?.id} className={styles.title} data-length={longestWord > 12 || artistName.length > 18 ? "long" : artistName.length > 8 ? "medium" : "short"}>
            {first ? <a href={"https://open.spotify.com/artist/" + first.id}>{first.name}</a> : <>on<br/>repeat.</>}
          </h3>
        </div>
        <div className={styles.chart}>
          <h3>{loading ? "loading…" : "top tracks"}</h3>
          <ol key={range}>
            {songs.slice(0,5).map((song, i) => (
              <li key={song.id}>
                <button type="button" className={styles.row} onClick={() => chooseRef.current?.(song)}
                  aria-label={"Show " + song.title + " by " + song.artist + " in top tracks"}>
                  <span className={styles.number}>0{i + 1}</span>
                  {song.cover ? <Image unoptimized width={56} height={56} src={song.cover} alt="" /> : <span />}
                  <span className={styles.meta}><strong>{song.title}</strong><small>{song.artist}</small></span>
                  <ChevronRight size={16} aria-hidden="true"/>
                </button>
              </li>
            ))}
          </ol>
          {!ranked && !loading && <p className={styles.note}>
            {unavailable ? "Spotify is unavailable. Retrying automatically." : "No ranked tracks yet."}
          </p>}
        </div>
        {artists && artists.length > 1 && <ol className={styles.artists} start={2} aria-label="More top artists">
          {artists.slice(1, 5).map((artist, i) => <li key={artist.id}>
            <a href={"https://open.spotify.com/artist/" + artist.id}>
              {artist.images?.[0] && <Image unoptimized width={56} height={56} src={artist.images[0].url} alt="" />}
              <span><small>0{i+2}</small>{artist.name}</span>
            </a>
          </li>)}
        </ol>}
      </div>
      <div className={styles.foot}>
        <div aria-live="polite">
          {visible && live && <button className={styles.current} onClick={() => chooseRef.current?.(live)}>
            <ChevronRight size={14}/>On Spotify now · {live.title} — {live.artist}
          </button>}
        </div>
        <a href="https://open.spotify.com/user/kjq94n4jsrovc840u9qvpx0o5">Spotify <ArrowUpRight size={16}/></a>
      </div>
    </div>
  );
}
