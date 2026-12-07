import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { AdminRole } from "@prisma/client";
import { db } from "./db";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession, verifySession } from "./session";

export async function createSession(userId: string, version: number) {
  const token = await signSession({ userId, v: version });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

/** Logs out: removes the cookie and cancels every copy of it (other devices included). */
export async function deleteSession() {
  const jar = await cookies();
  const session = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (session) {
    await db.adminUser.updateMany({ where: { id: session.userId }, data: { sessionVersion: { increment: 1 } } });
  }
  jar.delete(SESSION_COOKIE);
}

/** Current admin user, or null. Cached for the duration of one request. */
export const getCurrentAdmin = cache(async () => {
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await db.adminUser.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true, active: true, sessionVersion: true },
  });
  if (!user?.active || user.sessionVersion !== session.v) return null;
  const { sessionVersion: _v, ...admin } = user;
  return admin;
});

export type CurrentAdmin = NonNullable<Awaited<ReturnType<typeof getCurrentAdmin>>>;

/** Which sections each role can access. SUPER_ADMIN can access everything. */
export const PERMISSIONS = {
  dashboard: ["SUPER_ADMIN", "ORDER_MANAGER", "EDITOR"],
  orders: ["SUPER_ADMIN", "ORDER_MANAGER"],
  submissions: ["SUPER_ADMIN", "ORDER_MANAGER"],
  catalog: ["SUPER_ADMIN", "EDITOR"],
  blog: ["SUPER_ADMIN", "EDITOR"],
  seo: ["SUPER_ADMIN", "EDITOR"],
  home: ["SUPER_ADMIN", "EDITOR"], // home page texts and top bar
  users: ["SUPER_ADMIN"],
  settings: ["SUPER_ADMIN"], // shop details, alerts, backup, activity log
} as const satisfies Record<string, readonly AdminRole[]>;

export type Section = keyof typeof PERMISSIONS;

export function can(role: AdminRole, section: Section): boolean {
  return (PERMISSIONS[section] as readonly AdminRole[]).includes(role);
}

/**
 * Use at the top of every admin page AND every admin server action.
 * Redirects to the login page when not signed in or not allowed.
 */
export async function requireAdmin(section: Section = "dashboard"): Promise<CurrentAdmin> {
  const user = await getCurrentAdmin();
  if (!user) redirect("/admin/login");
  if (!can(user.role, section)) redirect("/admin?forbidden=1");
  return user;
}

/** Minimum length for admin passwords */
export const MIN_PASSWORD = 10;
