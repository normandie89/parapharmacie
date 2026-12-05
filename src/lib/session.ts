// Session token helpers (no DB access, safe to import from proxy.ts)
import { SignJWT, jwtVerify } from "jose";
import { createHash } from "node:crypto";
import { findDatabaseUrl } from "./database-url.mjs";

export const SESSION_COOKIE = "admin_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export type SessionPayload = { userId: string; v: number };

let cachedKey: Uint8Array | null = null;

/**
 * Signing key for admin sessions: AUTH_SECRET when set (recommended).
 * Otherwise it is derived from the database connection string, which contains the
 * database password and is only known to the server.
 */
function key() {
  if (cachedKey) return cachedKey;
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length >= 32) {
    cachedKey = new TextEncoder().encode(secret);
  } else {
    if (process.env.NODE_ENV === "production") {
      console.warn("[security] AUTH_SECRET is missing or shorter than 32 characters: set it in the hosting settings.");
    }
    const dbUrl = process.env.DATABASE_URL || findDatabaseUrl(process.env)?.value;
    if (!dbUrl) throw new Error("Set AUTH_SECRET (32+ characters) or a database URL");
    cachedKey = new Uint8Array(createHash("sha256").update(`admin-session:${dbUrl}`).digest());
  }
  return cachedKey;
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(key());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return typeof payload.userId === "string" && typeof payload.v === "number" ? { userId: payload.userId, v: payload.v } : null;
  } catch {
    return null;
  }
}
