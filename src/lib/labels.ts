import type {
  AdminRole,
  OrderStatus,
  PostStatus,
  ProductStatus,
  ReviewStatus,
  SubmissionStatus,
  SubmissionType,
} from "@prisma/client";
import type { Tone } from "@/components/admin/ui";

// French labels + badge colors for every enum shown in the admin panel

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone }> = {
  NEW: { label: "Nouvelle", tone: "blue" },
  CONFIRMED: { label: "Confirmée", tone: "purple" },
  SHIPPED: { label: "Expédiée", tone: "amber" },
  DELIVERED: { label: "Livrée", tone: "green" },
  CANCELLED: { label: "Annulée", tone: "gray" },
  RETURNED: { label: "Retournée", tone: "red" },
};

export const PRODUCT_STATUS: Record<ProductStatus, { label: string; tone: Tone }> = {
  DRAFT: { label: "Brouillon", tone: "gray" },
  PUBLISHED: { label: "Publié", tone: "green" },
  ARCHIVED: { label: "Archivé", tone: "amber" },
};

export const POST_STATUS: Record<PostStatus, { label: string; tone: Tone }> = {
  DRAFT: { label: "Brouillon", tone: "gray" },
  PUBLISHED: { label: "Publié", tone: "green" },
};

export const REVIEW_STATUS: Record<ReviewStatus, { label: string; tone: Tone }> = {
  PENDING: { label: "À valider", tone: "amber" },
  APPROVED: { label: "Publié", tone: "green" },
  REJECTED: { label: "Refusé", tone: "red" },
};

export const SUBMISSION_STATUS: Record<SubmissionStatus, { label: string; tone: Tone }> = {
  NEW: { label: "Nouveau", tone: "blue" },
  READ: { label: "Lu", tone: "gray" },
  ANSWERED: { label: "Répondu", tone: "green" },
  ARCHIVED: { label: "Archivé", tone: "amber" },
};

export const SUBMISSION_TYPE: Record<SubmissionType, string> = {
  CONTACT: "Contact",
  PRODUCT_REQUEST: "Demande de produit",
};

export const ROLE: Record<AdminRole, string> = {
  SUPER_ADMIN: "Super admin",
  ORDER_MANAGER: "Gestionnaire commandes",
  EDITOR: "Éditeur contenu",
};

export function options<T extends string>(record: Record<T, { label: string } | string>) {
  return (Object.keys(record) as T[]).map((value) => {
    const v = record[value];
    return { value, label: typeof v === "string" ? v : v.label };
  });
}
