"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { AdminRole } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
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
  if (!id && password.length < 5) return { error: "Le mot de passe doit contenir au moins 5 caractères." };
  if (id && password && password.length < 5) return { error: "Le mot de passe doit contenir au moins 5 caractères." };
  if (id === me.id && (role !== "SUPER_ADMIN" || !active)) {
    return { error: "Vous ne pouvez pas retirer vos propres droits de super admin." };
  }

  const data = {
    name,
    email,
    role,
    active,
    ...(password ? { passwordHash: await bcrypt.hash(password, 10) } : {}),
  };
  try {
    if (id) await db.adminUser.update({ where: { id }, data });
    else await db.adminUser.create({ data: { ...data, passwordHash: data.passwordHash! } });
  } catch (e) {
    if (isUniqueError(e)) return { error: "Cet e-mail est déjà utilisé." };
    throw e;
  }
  redirect("/admin/users");
}

export async function deleteUser(fd: FormData) {
  const me = await requireAdmin("users");
  const id = str(fd, "id");
  if (id !== me.id) await db.adminUser.delete({ where: { id } });
  redirect("/admin/users");
}
