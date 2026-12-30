# Reconnect the Music section

1. In the [Spotify developer dashboard](https://developer.spotify.com/dashboard), select the portfolio app. Register `http://127.0.0.1:8888/callback` exactly and save. Rotate the old client secret if it has ever appeared in Git history.
2. Set `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` in the ignored file `.env.local`. Keep both on the server.
3. From the project root run `node get-spotify-token.js` and visit [the local connection page](http://127.0.0.1:8888/connect) on the same Mac. Approve the account whose listening activity should appear publicly. The helper listens for one hour. If you get a redirect mismatch, add the exact callback above as a separate entry, click Add and Save, and start the connection again. The local helper verifies access to top artists and saves `SPOTIFY_REFRESH_TOKEN` without displaying it. It asks only for top items and current playback. These are displayed publicly on the portfolio.
4. Check the [local music section](http://127.0.0.1:3117/#music). Restart the development server if it has not reloaded the environment. For production follow [Vercel setup](VERCEL_SETUP.md).

Spotify [expires authorizations after six months](https://developer.spotify.com/blog/2026-06-18-refresh-token-expiration). Repeat steps 3 and 4 on expiry or revocation. Never commit credentials or paste them into chat.

The portfolio checks the account's top tracks every five minutes and checks the currently playing song every 15 seconds while the page is visible. The bottom-right panel lists up to 50 tracks for the selected period and shows the current song or top-ranked track by default. Visitors can browse without signing in. The music section shows the first five. Spotify controls the rankings. If a refresh fails, the site can show the last successful result for up to 30 minutes before displaying an unavailable message.

When Spotify rotates a refresh token the local server keeps the replacement encrypted in the ignored file `.env.spotify-session`. The original authorization in `.env.local` selects the session. A new authorization supersedes the previous one. Never commit either file.
