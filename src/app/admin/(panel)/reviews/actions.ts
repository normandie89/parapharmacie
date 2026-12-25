"use server";

import { revalidatePath, updateTag } from "next/cache";
import { ReviewStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { str } from "@/lib/form";
import { TAGS } from "@/lib/cache-tags";

function done() {
  updateTag(TAGS.reviews);
  revalidatePath("/admin/reviews");
}

export async function setReviewStatus(fd: FormData) {
  const admin = await requireAdmin("catalog");
  const status = str(fd, "status") as ReviewStatus;
  if (!Object.values(ReviewStatus).includes(status)) return;
  const r = await db.review.update({
    where: { id: str(fd, "id") },
    data: { status },
    include: { product: { select: { nameFr: true } } },
  });
  await audit(admin, `Avis ${status === "APPROVED" ? "publié" : status === "REJECTED" ? "refusé" : "remis à valider"} : ${r.name} sur ${r.product.nameFr}`, "/admin/reviews");
  done();
}

/** Publish every review waiting, in one click. */
export async function approveAllPending() {
  const admin = await requireAdmin("catalog");
  const { count } = await db.review.updateMany({ where: { status: "PENDING" }, data: { status: "APPROVED" } });
  if (count) await audit(admin, `${count} avis publiés`, "/admin/reviews");
  done();
}

export async function deleteReview(fd: FormData) {
  const admin = await requireAdmin("catalog");
  const r = await db.review.delete({ where: { id: str(fd, "id") }, include: { product: { select: { nameFr: true } } } });
  await audit(admin, `Avis supprimé : ${r.name} sur ${r.product.nameFr}`, "/admin/reviews");
  done();
}
