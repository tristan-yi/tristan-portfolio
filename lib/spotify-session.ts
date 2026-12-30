// Spotify can replace its refresh token. Keep replacements out of the public
// content table and scope each saved value to the original, server-only grant.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { readFile, writeFile, rename } from "node:fs/promises";
import { join } from "node:path";
import { neon } from "@neondatabase/serverless";

export function grantStore(id: string, seed: string) {
  const key = createHash("sha256").update("spotify-session-v1:"+id+":"+seed).digest();
  const slot = createHash("sha256").update(key).digest("hex");
  const local = join(process.cwd(), ".env.spotify-session");
  const deployed = process.env.VERCEL === "1";
  const sql = deployed && process.env.POSTGRES_URL ? neon(process.env.POSTGRES_URL) : null;
  async function prepare() {
    if (sql) await sql`CREATE TABLE IF NOT EXISTS portfolio_spotify_grants (
      slot text PRIMARY KEY, sealed text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`;
  }
  async function read() {
    let sealed: string | undefined;
    if (sql) {
      await prepare();
      const rows = await sql`SELECT sealed FROM portfolio_spotify_grants WHERE slot = ${slot}`;
      sealed = rows[0]?.sealed;
    } else if (!deployed) {
      try {
        const saved = JSON.parse(await readFile(local, "utf8"));
        if (saved.slot === slot) sealed = saved.sealed;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
    }
    if (!sealed) return seed;
    const bytes = Buffer.from(sealed, "base64");
    const decipher = createDecipheriv("aes-256-gcm",key,bytes.subarray(0,12));
    decipher.setAuthTag(bytes.subarray(12,28));
    return Buffer.concat([decipher.update(bytes.subarray(28)),decipher.final()]).toString();
  }
  async function save(value:string) {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm",key,iv);
    const encrypted = Buffer.concat([cipher.update(value,"utf8"),cipher.final()]);
    const sealed = Buffer.concat([iv,cipher.getAuthTag(),encrypted]).toString("base64");
    if (sql) {
      await sql`INSERT INTO portfolio_spotify_grants(slot,sealed) VALUES (${slot},${sealed})
        ON CONFLICT(slot) DO UPDATE SET sealed=EXCLUDED.sealed, updated_at=now()`;
    } else if (!deployed) {
      const temp = local+"."+randomBytes(8).toString("hex");
      await writeFile(temp, JSON.stringify({slot,sealed}), {mode:0o600,flag:"wx"});
      await rename(temp,local);
    } else {
      throw new Error("Configure POSTGRES_URL to persist Spotify token rotation.");
    }
  }
  return { read, save, slot };
}
