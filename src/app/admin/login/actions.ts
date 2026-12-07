"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, deleteSession } from "@/lib/auth";
import { str } from "@/lib/form";
import { audit } from "@/lib/audit";
import { clear, clientIp, hit, keyOf, peek } from "@/lib/rate-limit";
import type { ActionState } from "@/components/admin/action-form";

// Used when the email is unknown, so response time does not reveal which emails exist
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

// Password guessing protection (15-minute windows)
const WINDOW = 15 * 60;
const MAX_PER_IP = 20; // attempts from one address, any account
const MAX_PER_ACCOUNT = 6; // failed attempts on one account, from anywhere
const LOCKED = "Trop de tentatives. Réessayez dans 15 minutes.";

export async function login(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd, "email").toLowerCase().slice(0, 200);
  const password = str(fd, "password").slice(0, 200);
  const ipKey = keyOf("login-ip", await clientIp());
  const accountKey = keyOf("login-account", email);
  if ((await hit(ipKey, WINDOW)) > MAX_PER_IP || (await peek(accountKey)) >= MAX_PER_ACCOUNT) {
    return { error: LOCKED };
  }
  const user = await db.adminUser.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || !user.active) {
    const fails = await hit(accountKey, WINDOW);
    return { error: fails >= MAX_PER_ACCOUNT ? LOCKED : "Identifiant ou mot de passe incorrect." };
  }
  await clear(accountKey);
  await createSession(user.id, user.sessionVersion);
  await audit(user, "Connexion");
  redirect("/admin");
}

export async function logout() {
  await deleteSession();
  redirect("/admin/login");
}
