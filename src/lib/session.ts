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

// ─────────── Password reset links ───────────
// A signed link valid 30 minutes. It carries a fingerprint of the current password, so it
// stops working as soon as the password has been changed (each link works only once).

const RESET_MAX_AGE = 30 * 60;

function fingerprint(passwordHash: string) {
  return createHash("sha256").update(`reset:${passwordHash}`).digest("hex").slice(0, 24);
}

export async function signResetToken(userId: string, passwordHash: string): Promise<string> {
  return new SignJWT({ purpose: "reset", uid: userId, fp: fingerprint(passwordHash) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${RESET_MAX_AGE}s`)
    .sign(key());
}

/** The user id when the link is valid for this password, otherwise null. */
export async function verifyResetToken(token: string, lookup: (userId: string) => Promise<string | null>): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (payload.purpose !== "reset" || typeof payload.uid !== "string" || typeof payload.fp !== "string") return null;
    const hash = await lookup(payload.uid);
    return hash && fingerprint(hash) === payload.fp ? payload.uid : null;
  } catch {
    return null;
  }
}
