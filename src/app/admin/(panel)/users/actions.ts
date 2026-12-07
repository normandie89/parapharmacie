"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { AdminRole } from "@prisma/client";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { MIN_PASSWORD, requireAdmin } from "@/lib/auth";
import { bool, isUniqueError, str } from "@/lib/form";
import type { ActionState } from "@/components/admin/action-form";

export async function saveUser(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireAdmin("users");
  const id = str(fd, "id") || null;
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  const role = str(fd, "role") as AdminRole;
  const active = bool(fd, "active");

  if (!name || !email) return { error: "Nom et identifiant obligatoires." };
  if (!Object.values(AdminRole).includes(role)) return { error: "Rôle invalide." };
  const tooShort = `Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.`;
  if (!id && password.length < MIN_PASSWORD) return { error: tooShort };
  if (id && password && password.length < MIN_PASSWORD) return { error: tooShort };
  if (password.length > 200) return { error: "Mot de passe trop long (200 caractères maximum)." };
  if (password && password.toLowerCase() === email) return { error: "Le mot de passe ne doit pas être l'identifiant." };
  if (id === me.id && (role !== "SUPER_ADMIN" || !active)) {
    return { error: "Vous ne pouvez pas retirer vos propres droits de super admin." };
  }

  const data = {
    name,
    email,
    role,
    active,
    // A new password also logs this user out everywhere
    ...(password ? { passwordHash: await bcrypt.hash(password, 12), sessionVersion: { increment: 1 } } : {}),
  };
  try {
    if (id) await db.adminUser.update({ where: { id }, data });
    else await db.adminUser.create({ data: { name, email, role, active, passwordHash: data.passwordHash! } });
  } catch (e) {
    if (isUniqueError(e)) return { error: "Cet e-mail est déjà utilisé." };
    throw e;
  }
  await audit(
    me,
    `Utilisateur ${id ? "modifié" : "créé"} : ${name} (${email})${password && id ? ", nouveau mot de passe" : ""}`,
    "/admin/users",
  );
  // Changing my own password logs me out too: sign in again with the new one
  if (id === me.id && password) redirect("/admin/login");
  redirect("/admin/users");
}

export async function deleteUser(fd: FormData) {
  const me = await requireAdmin("users");
  const id = str(fd, "id");
  if (id !== me.id) {
    const u = await db.adminUser.delete({ where: { id } });
    await audit(me, `Utilisateur supprimé : ${u.name} (${u.email})`);
  }
  redirect("/admin/users");
}
