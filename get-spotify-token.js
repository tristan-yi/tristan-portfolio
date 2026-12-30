// Run only on the owner's machine. No credentials are sent to the browser.
const http = require("node:http");
const fs = require("node:fs");
const crypto = require("node:crypto");
const dotenv = require("dotenv");
const file = ".env.local";
const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret } = dotenv.parse(fs.readFileSync(file));
if (!id || !secret) throw new Error("Configure the Spotify client in .env.local first.");
const origin = "http://127.0.0.1:8888";
const redirect = origin + "/callback";
const scopes = ["user-top-read", "user-read-currently-playing"];
let pending;
let busy = false;
const server = http.createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  if (req.method !== "GET" || req.headers.host !== "127.0.0.1:8888" || busy) {
    res.writeHead(400).end("Invalid request");
    return;
  }
  const url = new URL(origin + req.url);
  if (url.pathname === "/connect") {
    const state = crypto.randomBytes(32).toString("hex");
    const cookie = crypto.randomBytes(32).toString("hex");
    pending = { state, cookie, expires: Date.now() + 600000 };
    res.setHeader("Set-Cookie", "spotify_local="+cookie+"; Max-Age=600; Path=/callback; HttpOnly; SameSite=Lax");
    const params = new URLSearchParams({
      client_id: id, response_type: "code", redirect_uri: redirect, state,
      scope: scopes.join(" "), show_dialog: "true",
    });
    console.log("Spotify sign-in started.");
    res.writeHead(302, { Location: "https://accounts.spotify.com/authorize?" + params }).end();
    return;
  }
  if (url.pathname !== "/callback" || !pending || pending.expires < Date.now() ||
      url.searchParams.get("state") !== pending.state ||
      !req.headers.cookie?.split(/; */).includes("spotify_local="+pending.cookie)) {
    res.writeHead(400).end("Please start again in the same browser at " + origin + "/connect");
    return;
  }
  pending = undefined;
  res.setHeader("Set-Cookie", "spotify_local=; Max-Age=0; Path=/callback; HttpOnly; SameSite=Lax");
  busy = true;
  let reason = "Spotify sign-in was canceled.";
  try {
    const code = url.searchParams.get("code");
    if (!code) throw new Error();
    reason = "Spotify could not exchange the authorization code. Check the app settings.";
    const response = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST", signal: AbortSignal.timeout(15000),
      headers: { Authorization: "Basic " + Buffer.from(id + ":" + secret).toString("base64") },
      body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirect }),
    });
    const data = await response.json();
    if (!response.ok || !data.refresh_token || !data.access_token) throw new Error();
    reason = "The portfolio needs permission for top items and current playback.";
    if (!scopes.every(scope => data.scope?.split(" ").includes(scope))) throw new Error();
    const check = await fetch("https://api.spotify.com/v1/me/top/artists?limit=1", {
      headers: { Authorization: "Bearer " + data.access_token }, signal: AbortSignal.timeout(10000),
    });
    reason = "Spotify blocked the top artists request (HTTP " + check.status + "). Check the app's access settings.";
    if (!check.ok) throw new Error();
    reason = "Unable to update the local settings.";
    const config = fs.readFileSync(file, "utf8");
    const key = /^[ \t]*SPOTIFY_REFRESH_TOKEN[ \t]*=.*$/gm;
    const line = "SPOTIFY_REFRESH_TOKEN=" + JSON.stringify(data.refresh_token);
    const next = key.test(config) ? config.replace(key, () => line) : config + "\n" + line + "\n";
    const temp = file + "." + crypto.randomUUID();
    fs.writeFileSync(temp, next, {mode:0o600,flag:"wx"});
    fs.renameSync(temp, file);
    console.log("Spotify authorized. Top artists verified and refresh token saved locally.");
    res.writeHead(303,{Location: "http://127.0.0.1:3117/#music"}).end();
    server.close();
  } catch {
    busy = false;
    console.error(reason);
    res.writeHead(400).end(reason+" No token saved. Retry at "+origin+"/connect");
  }
});
server.listen(8888, "127.0.0.1", () => {
  console.log("Open " + origin + "/connect to reconnect Spotify.");
});
setTimeout(() => server.close(), 3600000).unref();
