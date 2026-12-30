import { Nav } from "@/components/nav";
import { ClientLocalMusicPlayer } from "@/components/client-local-music";
import { SpotifyProvider } from "@/components/spotify-data";
import { SpotifySection } from "@/components/spotify-section";
import night from "@/components/portfolio.module.css";

export default function MusicPage() {
  return (
    <SpotifyProvider>
      <div className={night.page}>
        <Nav />
        <main className={night.body}>
          <section id="music" className={night.chapter}>
            <SpotifySection />
          </section>
        </main>
        <ClientLocalMusicPlayer />
      </div>
    </SpotifyProvider>
  );
}
