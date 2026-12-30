# Spotify on Vercel

Follow [Spotify setup](SPOTIFY_SETUP.md) to authorize the portfolio account locally.

In the linked Vercel project, open Settings → Environment Variables. Set these server-side values for Production from the local ignored file. Mark secrets as sensitive.

- `SPOTIFY_CLIENT_ID`
- `SPOTIFY_CLIENT_SECRET`
- `SPOTIFY_REFRESH_TOKEN`

Deploy the updated source after saving the values. Changing variables alone leaves existing deployments unchanged.

Check the live Music section and verify that both `/api/spotify/top-artists?time_range=short_term` and `/api/spotify/top-tracks?time_range=short_term` return HTTP 200. Check `/api/spotify/now-playing` during active playback. A 503 means data is unavailable. Check server logs for a reauthorization message and confirm the secret and token belong to the same Spotify app.

Keep the existing `POSTGRES_URL` configured for server-side storage. The server uses a separate `portfolio_spotify_grants` table to retain encrypted replacement refresh tokens across instances. Its database role needs permission to create and write that table. A fresh authorization changes the session key. Use a fresh authorization for production and keep local development on a separate grant if possible.
