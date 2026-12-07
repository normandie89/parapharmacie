"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { SubmissionStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { optStr, str } from "@/lib/form";
import type { ActionState } from "@/components/admin/action-form";

export async function updateSubmission(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin("submissions");
  const id = str(fd, "id");
  const status = str(fd, "status") as SubmissionStatus;
  if (!Object.values(SubmissionStatus).includes(status)) return { error: "Statut invalide." };
  await db.formSubmission.update({ where: { id }, data: { status, adminNotes: optStr(fd, "adminNotes") } });
  revalidatePath(`/admin/submissions/${id}`);
  return { success: "Enregistré." };
}

export async function deleteSubmission(fd: FormData) {
  const admin = await requireAdmin("submissions");
  const m = await db.formSubmission.delete({ where: { id: str(fd, "id") } });
  await audit(admin, `Message supprimé : ${m.name} (${m.phone})`);
  redirect("/admin/submissions");
}
