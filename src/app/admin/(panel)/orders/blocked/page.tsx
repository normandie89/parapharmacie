import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { EmptyState, PageHeader, Table, Td } from "@/components/admin/ui";
import { TextField } from "@/components/admin/fields";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/admin/action-form";
import { blockPhone, unblockPhone } from "../actions";

export const metadata: Metadata = { title: "Numéros bloqués" };

export default async function BlockedPage() {
  await requireAdmin("orders");
  const list = await db.blockedPhone.findMany({ orderBy: { createdAt: "desc" } });
  const counts = await db.order.groupBy({ by: ["phone"], where: { phone: { in: list.map((b) => b.phone) } }, _count: true });
  const count = new Map(counts.map((c) => [c.phone, c._count]));

  return (
    <>
      <PageHeader
        back={{ href: "/admin/orders", label: "Commandes" }}
        title="Numéros bloqués"
        description="Ces numéros ne peuvent plus passer commande sur le site (fausses commandes, refus à la livraison). Le client voit un message l'invitant à appeler."
      />
      <section className="card mb-6 p-5">
        <ActionForm action={blockPhone} className="flex flex-wrap items-end gap-3">
          <TextField label="Numéro" name="phone" placeholder="06 12 34 56 78" required />
          <TextField label="Raison (optionnel)" name="reason" placeholder="ex : 2 refus à la livraison" />
          <SubmitButton className="btn-primary">Bloquer</SubmitButton>
        </ActionForm>
      </section>
      {list.length === 0 ? (
        <EmptyState title="Aucun numéro bloqué." />
      ) : (
        <Table head={["Numéro", "Raison", "Commandes", "Bloqué par", ""]}>
          {list.map((b) => (
            <tr key={b.phone}>
              <Td className="font-medium">
                <a className="hover:underline" href={`/admin/orders?q=${encodeURIComponent(b.phone)}`}>{b.phone}</a>
              </Td>
              <Td>{b.reason ?? "—"}</Td>
              <Td>{count.get(b.phone) ?? 0}</Td>
              <Td className="text-slate-500">{b.createdBy ?? "—"} · {formatDate(b.createdAt)}</Td>
              <Td>
                <ConfirmButton action={unblockPhone} hidden={{ phone: b.phone }} confirm={`Débloquer ${b.phone} ?`} className="btn-secondary">
                  Débloquer
                </ConfirmButton>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
