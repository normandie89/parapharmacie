"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { createSession, MIN_PASSWORD } from "@/lib/auth";
import { str } from "@/lib/form";
import { emailConfigured, sendEmail } from "@/lib/notify";
import { clear, clientIp, hit, keyOf } from "@/lib/rate-limit";
import { siteUrl } from "@/lib/seo";
import { signResetToken, verifyResetToken } from "@/lib/session";
import type { ActionState } from "@/components/admin/action-form";

const HOUR = 60 * 60;
// Same answer whether or not the account exists, so nobody can find out which accounts exist
const SENT =
  "Si ce compte existe et a une adresse e-mail, un lien de réinitialisation vient d'y être envoyé. Il est valable 30 minutes.";

export async function requestReset(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const login = str(fd, "email").toLowerCase().slice(0, 200);
  if (!login) return { error: "Indiquez votre identifiant ou votre e-mail." };
  if (!emailConfigured()) {
    return { error: "L'envoi d'e-mails n'est pas configuré sur ce site : demandez à un super-administrateur de changer votre mot de passe dans Utilisateurs." };
  }
  // At most 5 requests per hour from one address, and 3 per account
  if ((await hit(keyOf("reset-ip", await clientIp()), HOUR)) > 5) return { success: SENT };
  if ((await hit(keyOf("reset-account", login), HOUR)) > 3) return { success: SENT };

  const user = await db.adminUser.findUnique({ where: { email: login } });
  if (user?.active && user.email.includes("@")) {
    const token = await signResetToken(user.id, user.passwordHash);
    const link = `${siteUrl()}/admin/mot-de-passe/${token}`;
    try {
      await sendEmail(
        user.email,
        "Réinitialisation de votre mot de passe – Back-office",
        `Bonjour ${user.name},\n\nUne demande de nouveau mot de passe a été faite pour votre compte du back-office.\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable 30 minutes, une seule fois) :\n${link}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail : votre mot de passe actuel reste valable.`,
      );
      await audit(user, "Lien de réinitialisation du mot de passe envoyé");
    } catch (e) {
      console.error("[reset] email not sent:", e instanceof Error ? e.message : e);
    }
  }
  return { success: SENT };
}

export async function resetPassword(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const token = str(fd, "token");
  const password = str(fd, "password").slice(0, 200);
  const confirm = str(fd, "confirm").slice(0, 200);
  const userId = await verifyResetToken(token, activeHash);
  if (!userId) return { error: "Ce lien n'est plus valable. Demandez-en un nouveau." };
  if (password.length < MIN_PASSWORD) return { error: `Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.` };
  if (password !== confirm) return { error: "Les deux mots de passe ne sont pas identiques." };

  const user = await db.adminUser.update({
    where: { id: userId },
    // New version: every session opened before the reset is signed out
    data: { passwordHash: await bcrypt.hash(password, 10), sessionVersion: { increment: 1 } },
  });
  await clear(keyOf("login-account", user.email));
  await createSession(user.id, user.sessionVersion);
  await audit(user, "Mot de passe réinitialisé par lien e-mail");
  redirect("/admin");
}

/** Current password hash of an active account (deactivated accounts cannot reset). */
async function activeHash(id: string) {
  const u = await db.adminUser.findUnique({ where: { id }, select: { passwordHash: true, active: true } });
  return u?.active ? u.passwordHash : null;
}

/** Used by the reset page to tell straight away whether the link still works. */
export async function resetLinkValid(token: string) {
  return Boolean(await verifyResetToken(token, activeHash));
}
