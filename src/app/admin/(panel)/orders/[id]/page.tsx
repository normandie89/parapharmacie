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
import { blockPhone, deleteOrder, editOrder, unblockPhone, updateOrderNotes, updateOrderStatus } from "../actions";

export const metadata: Metadata = { title: "Commande" };

const EDITABLE = ["NEW", "CONFIRMED"];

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

  // Same phone number: earlier orders and blocking (fake / refused orders)
  const [byStatus, others, blocked, products] = await Promise.all([
    db.order.groupBy({ by: ["status"], where: { phone: order.phone, id: { not: order.id } }, _count: true }),
    db.order.findMany({
      where: { phone: order.phone, id: { not: order.id } },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, number: true, status: true, total: true, createdAt: true },
    }),
    db.blockedPhone.findUnique({ where: { phone: order.phone } }),
    EDITABLE.includes(order.status)
      ? db.product.findMany({ where: { status: { not: "ARCHIVED" } }, orderBy: { nameFr: "asc" }, select: { id: true, nameFr: true, stock: true } })
      : [],
  ]);
  const previous = byStatus.reduce((n, g) => n + g._count, 0);
  const failed = byStatus.filter((g) => g.status === "CANCELLED" || g.status === "RETURNED").reduce((n, g) => n + g._count, 0);
  const delivered = byStatus.find((g) => g.status === "DELIVERED")?._count ?? 0;
  const editable = EDITABLE.includes(order.status);
  const toConfirm = order.items.filter((i) => i.priceToConfirm);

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
            {toConfirm.length > 0 && <Badge tone="outline">Prix à confirmer</Badge>}
            {blocked && <Badge tone="dark">Numéro bloqué</Badge>}
            <a className="btn-secondary" href={`/admin/print/slips?ids=${order.id}`} target="_blank" rel="noreferrer">
              <Icon name="print" /> Bordereau
            </a>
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
              <div>
                <dt className="text-slate-500">Ville</dt>
                <dd className="font-medium">{order.city || "—"}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Adresse de livraison</dt>
                <dd className="whitespace-pre-line font-medium">{order.address || "À demander au client"}</dd>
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

          {toConfirm.length > 0 && (
            <div className="card border-2 border-black p-4 text-sm">
              <p className="font-semibold">{toConfirm.length} article(s) en prix à confirmer</p>
              <p className="mt-1 text-slate-600">
                Le client a commandé sans prix affiché. Donnez-lui le prix au téléphone, puis indiquez-le dans « Modifier la commande »
                ci-dessous. La commande ne peut pas être confirmée avant.
              </p>
            </div>
          )}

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
                  <Td>{item.priceToConfirm ? <Badge tone="outline">À confirmer</Badge> : formatPrice(item.unitPrice)}</Td>
                  <Td>{item.quantity}</Td>
                  <Td className="font-medium">{item.priceToConfirm ? "—" : formatPrice(item.lineTotal)}</Td>
                </tr>
              ))}
              <tr>
                <Td className="text-slate-500">Sous-total</Td>
                <Td />
                <Td />
                <Td>{formatPrice(order.subtotal)}</Td>
              </tr>
              <tr>
                <Td className="text-slate-500">Livraison</Td>
                <Td />
                <Td />
                <Td>{Number(order.shippingFee) > 0 ? formatPrice(order.shippingFee) : "—"}</Td>
              </tr>
              <tr className="bg-slate-50">
                <Td className="font-semibold">Total à encaisser</Td>
                <Td />
                <Td />
                <Td className="font-semibold">
                  {formatPrice(order.total)}
                  {toConfirm.length > 0 && <span className="block text-xs font-normal text-slate-500">+ prix à confirmer</span>}
                </Td>
              </tr>
            </Table>
          </section>

          <section className="card p-5 print:hidden">
            <h2 className="font-semibold">Modifier la commande</h2>
            <p className="mt-1 text-sm text-slate-500">
              {editable
                ? "Après l'appel : adresse, frais de livraison et articles. Le stock est mis à jour automatiquement."
                : "Les articles ne peuvent plus être modifiés une fois la commande expédiée, annulée ou retournée."}
            </p>
            <ActionForm action={editOrder} className="mt-4 space-y-4">
              <input type="hidden" name="id" value={order.id} />
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="Ville" name="city" defaultValue={order.city ?? ""} placeholder="ex : Casablanca" />
                <TextField label="Frais de livraison (DH)" name="shippingFee" inputMode="decimal" defaultValue={Number(order.shippingFee) ? String(order.shippingFee) : ""} placeholder="0" />
              </div>
              <TextArea label="Adresse de livraison" name="address" rows={2} defaultValue={order.address ?? ""} />
              {editable && (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3 text-xs font-medium text-slate-500">
                      <span>Article</span>
                      <span className="flex gap-3"><span className="w-28">Prix unitaire (DH)</span><span className="w-20">Qté (0 = retirer)</span></span>
                    </div>
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-3 text-sm">
                        <span className="min-w-0 truncate">
                          {item.productName}
                          {item.priceToConfirm && <span className="ms-2 text-xs font-semibold">· prix à confirmer</span>}
                        </span>
                        <span className="flex shrink-0 gap-3">
                          <input
                            name={`price_${item.id}`}
                            inputMode="decimal"
                            aria-label={`Prix unitaire de ${item.productName}`}
                            defaultValue={item.priceToConfirm ? "" : String(item.unitPrice)}
                            placeholder={item.priceToConfirm ? "à indiquer" : undefined}
                            className={item.priceToConfirm ? "input w-28 border-2 border-black" : "input w-28"}
                          />
                          <input type="number" name={`qty_${item.id}`} min={0} max={99} defaultValue={item.quantity} aria-label={`Quantité de ${item.productName}`} className="input w-20" />
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-[1fr_90px_130px]">
                    <SelectField
                      label="Ajouter un produit"
                      name="addProduct"
                      placeholder="—"
                      options={products.map((p) => ({ value: p.id, label: `${p.nameFr} (stock ${p.stock})` }))}
                    />
                    <TextField label="Qté" name="addQty" type="number" min={1} max={99} defaultValue="1" />
                    <TextField label="Prix unitaire" name="addPrice" inputMode="decimal" placeholder="prix du site" />
                  </div>
                </>
              )}
              <SubmitButton className="btn-primary">Enregistrer les modifications</SubmitButton>
            </ActionForm>
          </section>
        </div>

        <div className="space-y-6 print:hidden">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Ce numéro</h2>
            {previous === 0 ? (
              <p className="text-sm text-slate-500">Première commande avec ce numéro.</p>
            ) : (
              <>
                <p className="text-sm">
                  {previous} autre(s) commande(s) · {delivered} livrée(s) ·{" "}
                  <span className={failed ? "font-semibold" : undefined}>{failed} annulée(s) ou retournée(s)</span>
                </p>
                <ul className="mt-2 space-y-1 text-sm">
                  {others.map((o) => (
                    <li key={o.id} className="flex items-center justify-between gap-2">
                      <a href={`/admin/orders/${o.id}`} className="hover:underline">#{o.number} · {formatDate(o.createdAt)}</a>
                      <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>
                    </li>
                  ))}
                </ul>
                <a href={`/admin/orders?q=${encodeURIComponent(order.phone)}`} className="mt-2 inline-block text-sm underline">Toutes ses commandes</a>
              </>
            )}
            <div className="mt-4 border-t pt-4">
              {blocked ? (
                <>
                  <p className="mb-2 text-sm">
                    Bloqué{blocked.createdBy ? ` par ${blocked.createdBy}` : ""} le {formatDate(blocked.createdAt)}
                    {blocked.reason ? ` : ${blocked.reason}` : ""}. Ce numéro ne peut plus commander sur le site.
                  </p>
                  <ConfirmButton action={unblockPhone} hidden={{ phone: order.phone }} confirm="Débloquer ce numéro ?" className="btn-secondary w-full">
                    Débloquer le numéro
                  </ConfirmButton>
                </>
              ) : (
                <ActionForm action={blockPhone} className="space-y-2">
                  <input type="hidden" name="phone" value={order.phone} />
                  <TextField label="Bloquer ce numéro (fausse commande, refus…)" name="reason" placeholder="Raison (optionnel)" />
                  <SubmitButton className="btn-secondary w-full">Bloquer le numéro</SubmitButton>
                </ActionForm>
              )}
            </div>
          </section>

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
