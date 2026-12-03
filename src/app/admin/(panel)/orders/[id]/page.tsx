import { Icon } from "@/components/admin/icons";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ORDER_STATUS, options } from "@/lib/labels";
import { formatDate, formatPrice, whatsappLink } from "@/lib/utils";
import { Badge, PageHeader, Table, Td } from "@/components/admin/ui";
import { SelectField, TextArea, TextField } from "@/components/admin/fields";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/admin/action-form";
import { PrintButton } from "@/components/admin/print-button";
import { deleteOrder, updateOrderNotes, updateOrderStatus } from "../actions";

export const metadata: Metadata = { title: "Commande" };

export default async function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  const admin = await requireAdmin("orders");
  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: {
      items: { include: { product: { select: { slug: true, images: { take: 1, orderBy: { sortOrder: "asc" } } } } } },
      history: { orderBy: { createdAt: "desc" }, include: { adminUser: { select: { name: true } } } },
    },
  });
  if (!order) notFound();

  const st = ORDER_STATUS[order.status];
  const waText = `Bonjour ${order.customerName}, nous vous contactons au sujet de votre commande n°${order.number}.`;

  return (
    <>
      <PageHeader
        back={{ href: "/admin/orders", label: "Commandes" }}
        title={`Commande #${order.number}`}
        description={`Passée le ${formatDate(order.createdAt, true)} · site en ${order.locale === "ar" ? "arabe" : "français"}`}
        actions={
          <>
            <Badge tone={st.tone}>{st.label}</Badge>
            <PrintButton />
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Client</h2>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Nom</dt>
                <dd className="font-medium">{order.customerName}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Téléphone</dt>
                <dd className="font-medium">{order.phone}</dd>
              </div>
            </dl>
            {order.message && (
              <div className="mt-4">
                <p className="text-sm text-slate-500">Message du client</p>
                <p className="mt-1 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm">{order.message}</p>
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2 print:hidden">
              <a href={`tel:${order.phone}`} className="btn-secondary"><Icon name="phone" /> Appeler</a>
              <a href={whatsappLink(order.phone, waText)} target="_blank" rel="noreferrer" className="btn-secondary">
                <Icon name="message" /> WhatsApp
              </a>
            </div>
          </section>

          <section>
            <h2 className="mb-3 font-semibold">Articles</h2>
            <Table head={["Produit", "Prix", "Qté", "Total"]}>
              {order.items.map((item) => (
                <tr key={item.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      {item.product?.images[0] && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.product.images[0].url} alt="" className="size-10 rounded border object-cover" />
                      )}
                      <span>{item.productName}</span>
                    </div>
                  </Td>
                  <Td>{formatPrice(item.unitPrice)}</Td>
                  <Td>{item.quantity}</Td>
                  <Td className="font-medium">{formatPrice(item.lineTotal)}</Td>
                </tr>
              ))}
              <tr className="bg-slate-50">
                <Td className="font-semibold">Total</Td>
                <Td />
                <Td />
                <Td className="font-semibold">{formatPrice(order.total)}</Td>
              </tr>
            </Table>
            <p className="mt-2 text-xs text-slate-500">Frais de livraison à convenir avec le client lors de la confirmation.</p>
          </section>
        </div>

        <div className="space-y-6 print:hidden">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Changer le statut</h2>
            <ActionForm action={updateOrderStatus} className="space-y-3">
              <input type="hidden" name="id" value={order.id} />
              <SelectField label="Nouveau statut" name="status" defaultValue={order.status} options={options(ORDER_STATUS)} />
              <TextField label="Note (optionnel)" name="note" placeholder="ex : client injoignable, rappel demain" />
              <SubmitButton className="btn-primary w-full">Mettre à jour</SubmitButton>
            </ActionForm>
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Notes internes</h2>
            <ActionForm action={updateOrderNotes} className="space-y-3">
              <input type="hidden" name="id" value={order.id} />
              <TextArea label="Visible uniquement par l'équipe" name="adminNotes" defaultValue={order.adminNotes ?? ""} />
              <SubmitButton className="btn-secondary w-full">Enregistrer</SubmitButton>
            </ActionForm>
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Historique</h2>
            <ol className="space-y-3 text-sm">
              {order.history.map((h) => (
                <li key={h.id} className="border-s-2 border-slate-200 ps-3">
                  <Badge tone={ORDER_STATUS[h.status].tone}>{ORDER_STATUS[h.status].label}</Badge>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDate(h.createdAt, true)} {h.adminUser ? `· ${h.adminUser.name}` : "· client"}
                  </p>
                  {h.note && <p className="mt-1 text-slate-700">{h.note}</p>}
                </li>
              ))}
            </ol>
          </section>

          {admin.role === "SUPER_ADMIN" && (
            <ConfirmButton
              action={deleteOrder}
              hidden={{ id: order.id }}
              confirm="Supprimer définitivement cette commande ?"
              className="btn-danger w-full"
            >
              Supprimer la commande
            </ConfirmButton>
          )}
        </div>
      </div>
    </>
  );
}
