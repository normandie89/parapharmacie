"use server";

import { revalidatePath, updateTag } from "next/cache";
import { Prisma, ProductStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { str } from "@/lib/form";
import { TAGS } from "@/lib/cache-tags";
import { audit } from "@/lib/audit";
import { decodeCsv, parseAmount, parseCsv } from "@/lib/csv";
import { productWhere, readProductFilters } from "@/lib/product-filters";
import { PRODUCT_STATUS } from "@/lib/labels";
import { toNumber } from "@/lib/utils";
import type { ActionState } from "@/components/admin/action-form";

type Patch = { price?: number; salePrice?: number | null; priceOnRequest?: boolean; stock?: number; status?: ProductStatus };
type Current = { id: string; nameFr: string; price: Prisma.Decimal; salePrice: Prisma.Decimal | null; priceOnRequest: boolean; stock: number; status: ProductStatus };

const MAX_PRICE = 10_000_000;

/** Only the values that really change; null when a value is invalid */
function diff(cur: Current, next: Patch): { patch: Patch; error?: string } {
  const patch: Patch = {};
  const price = next.price ?? toNumber(cur.price);
  if (next.price !== undefined) {
    if (Number.isNaN(next.price) || next.price > MAX_PRICE) return { patch, error: "prix invalide" };
    if (next.price !== toNumber(cur.price)) patch.price = next.price;
  }
  if (next.salePrice !== undefined) {
    if (next.salePrice !== null && (Number.isNaN(next.salePrice) || next.salePrice > MAX_PRICE)) return { patch, error: "prix promo invalide" };
    if (next.salePrice !== null && next.salePrice >= price) return { patch, error: "le prix promo doit être inférieur au prix" };
    const curSale = cur.salePrice === null ? null : toNumber(cur.salePrice);
    if (next.salePrice !== curSale) patch.salePrice = next.salePrice;
  }
  if (next.priceOnRequest !== undefined && next.priceOnRequest !== cur.priceOnRequest) patch.priceOnRequest = next.priceOnRequest;
  if (next.stock !== undefined) {
    if (!Number.isInteger(next.stock) || next.stock < 0 || next.stock > 1_000_000) return { patch, error: "stock invalide" };
    if (next.stock !== cur.stock) patch.stock = next.stock;
  }
  if (next.status !== undefined && next.status !== cur.status) patch.status = next.status;
  return { patch };
}

const SELECT = { id: true, nameFr: true, price: true, salePrice: true, priceOnRequest: true, stock: true, status: true } as const;

async function applyPatches(patches: { id: string; patch: Patch }[]) {
  const changed = patches.filter((p) => Object.keys(p.patch).length > 0);
  for (let i = 0; i < changed.length; i += 50) {
    await db.$transaction(changed.slice(i, i + 50).map((p) => db.product.update({ where: { id: p.id }, data: p.patch })));
  }
  if (changed.length) updateTag(TAGS.products);
  return changed.length;
}

// ─────────────── Table: the products of the current page ───────────────

export async function saveBulkTable(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("catalog");
  const ids = str(fd, "ids").split(",").filter(Boolean).slice(0, 200);
  const current = await db.product.findMany({ where: { id: { in: ids } }, select: SELECT });
  const errors: string[] = [];
  const patches: { id: string; patch: Patch }[] = [];
  for (const cur of current) {
    const field = (k: string) => str(fd, `p.${cur.id}.${k}`);
    const stockRaw = field("stock");
    const status = field("status") as ProductStatus;
    const { patch, error } = diff(cur, {
      price: parseAmount(field("price")) ?? Number.NaN,
      salePrice: parseAmount(field("salePrice")),
      priceOnRequest: fd.get(`p.${cur.id}.priceOnRequest`) === "on",
      stock: /^\d+$/.test(stockRaw) ? Number(stockRaw) : Number.NaN,
      status: status in PRODUCT_STATUS ? status : cur.status,
    });
    if (error) errors.push(`${cur.nameFr} : ${error}`);
    else patches.push({ id: cur.id, patch });
  }
  if (errors.length) return { error: `Rien n'a été enregistré. ${errors.slice(0, 5).join(" · ")}` };
  const n = await applyPatches(patches);
  if (n) await audit(admin, `Modification en masse : ${n} produit(s)`, "/admin/products/bulk");
  revalidatePath("/admin/products/bulk");
  return { success: n ? `${n} produit(s) mis à jour.` : "Aucun changement." };
}

// ─────────────── One change for every product of the filters ───────────────

export async function applyToSelection(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("catalog");
  const filters = readProductFilters((k) => str(fd, `f.${k}`));
  const op = str(fd, "op");
  const value = parseAmount(str(fd, "value").replace("%", ""));
  const where = productWhere(filters);
  const products = await db.product.findMany({ where, select: SELECT, take: 5000 });
  if (!products.length) return { error: "Aucun produit ne correspond aux filtres." };

  const need = (min: number, max: number) => value !== null && !Number.isNaN(value) && value >= min && value <= max;
  let patches: { id: string; patch: Patch }[];
  let label: string;
  const priced = products.filter((p) => !p.priceOnRequest);
  const round = (n: number) => Math.round(n * 100) / 100;

  switch (op) {
    case "pricePct":
      if (!need(-90, 500) || value === 0) return { error: "Indiquez un pourcentage entre -90 et 500 (ex : 10 ou -5)." };
      patches = priced.map((p) => {
        const price = round(toNumber(p.price) * (1 + value! / 100));
        const sale = p.salePrice !== null && toNumber(p.salePrice) >= price ? null : undefined;
        return { id: p.id, patch: { price, ...(sale === null ? { salePrice: null } : {}) } };
      });
      label = `prix ${value! > 0 ? "+" : ""}${value}%`;
      break;
    case "promoPct":
      if (!need(1, 90)) return { error: "Indiquez une remise entre 1 et 90 %." };
      patches = priced.map((p) => ({ id: p.id, patch: { salePrice: round(toNumber(p.price) * (1 - value! / 100)) } }));
      label = `promotion -${value}%`;
      break;
    case "promoClear":
      patches = products.filter((p) => p.salePrice !== null).map((p) => ({ id: p.id, patch: { salePrice: null } }));
      label = "promotions retirées";
      break;
    case "stockSet":
      if (!need(0, 1_000_000) || !Number.isInteger(value)) return { error: "Indiquez un stock (nombre entier)." };
      patches = products.map((p) => ({ id: p.id, patch: { stock: value! } }));
      label = `stock = ${value}`;
      break;
    case "PUBLISHED":
    case "DRAFT":
    case "ARCHIVED":
      patches = products.map((p) => ({ id: p.id, patch: { status: op as ProductStatus } }));
      label = `statut « ${PRODUCT_STATUS[op as ProductStatus].label} »`;
      break;
    default:
      return { error: "Choisissez une action." };
  }
  // Keep only real changes
  patches = patches
    .map(({ id, patch }) => ({ id, patch: diff(products.find((p) => p.id === id)!, patch).patch }))
    .filter((p) => Object.keys(p.patch).length);
  const n = await applyPatches(patches);
  await audit(admin, `Action groupée (${label}) : ${n} produit(s)`, "/admin/products/bulk");
  revalidatePath("/admin/products/bulk");
  const skipped = op === "pricePct" || op === "promoPct" ? products.length - priced.length : 0;
  return { success: `${n} produit(s) mis à jour (${label}).${skipped ? ` ${skipped} produit(s) « prix à confirmer » ignoré(s).` : ""}` };
}

// ─────────────── Excel import ───────────────

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");
const COLUMNS: Record<string, keyof Patch | "id" | "sku"> = {
  id: "id",
  reference: "sku", sku: "sku", ref: "sku",
  prix: "price", price: "price",
  prixpromo: "salePrice", promo: "salePrice", saleprice: "salePrice",
  prixsurdemande: "priceOnRequest", surdemande: "priceOnRequest", prixaconfirmer: "priceOnRequest", aconfirmer: "priceOnRequest",
  stock: "stock", quantite: "stock",
  statut: "status", status: "status",
};
const STATUS_WORDS: Record<string, ProductStatus> = {
  publie: "PUBLISHED", published: "PUBLISHED", enligne: "PUBLISHED",
  brouillon: "DRAFT", draft: "DRAFT",
  archive: "ARCHIVED", archived: "ARCHIVED",
};

export async function importProductsCsv(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("catalog");
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choisissez le fichier exporté puis modifié dans Excel." };
  if (file.size > 3 * 1024 * 1024) return { error: "Fichier trop lourd (3 Mo maximum)." };
  const rows = parseCsv(decodeCsv(await file.arrayBuffer()));
  if (rows.length < 2) return { error: "Le fichier est vide." };

  const header = rows[0].map((h) => COLUMNS[norm(h)]);
  if (!header.includes("id") && !header.includes("sku")) return { error: "Colonne « id » introuvable : partez du fichier exporté depuis cette page." };
  if (rows.length > 5001) return { error: "5000 lignes maximum par import." };

  const all = await db.product.findMany({ select: { ...SELECT, sku: true } });
  const byId = new Map(all.map((p) => [p.id, p]));
  const bySku = new Map(all.filter((p) => p.sku).map((p) => [p.sku!.toLowerCase(), p]));

  const errors: string[] = [];
  const patches: { id: string; patch: Patch }[] = [];
  const seen = new Set<string>();
  for (const [i, row] of rows.slice(1).entries()) {
    const line = i + 2;
    const cell = (k: string) => {
      const idx = header.indexOf(k as never);
      return idx >= 0 ? (row[idx] ?? "").trim().replace(/^'/, "") : undefined;
    };
    const id = cell("id");
    const sku = cell("sku");
    const cur = (id && byId.get(id)) || (sku && bySku.get(sku.toLowerCase())) || null;
    if (!cur) {
      errors.push(`ligne ${line} : produit introuvable`);
      continue;
    }
    if (seen.has(cur.id)) continue;
    seen.add(cur.id);

    const next: Patch = {};
    const price = cell("price");
    if (price !== undefined) next.price = parseAmount(price) ?? Number.NaN;
    const sale = cell("salePrice");
    if (sale !== undefined) next.salePrice = parseAmount(sale);
    const por = cell("priceOnRequest");
    if (por !== undefined && por !== "") next.priceOnRequest = /^(oui|yes|1|vrai|true|x)$/i.test(por);
    const stock = cell("stock");
    if (stock !== undefined) next.stock = /^\d+$/.test(stock) ? Number(stock) : Number.NaN;
    const status = cell("status");
    if (status !== undefined && status !== "") {
      const s = STATUS_WORDS[norm(status)] ?? (status.toUpperCase() in PRODUCT_STATUS ? (status.toUpperCase() as ProductStatus) : undefined);
      if (!s) {
        errors.push(`ligne ${line} (${cur.nameFr}) : statut « ${status} » inconnu`);
        continue;
      }
      next.status = s;
    }
    const { patch, error } = diff(cur, next);
    if (error) errors.push(`ligne ${line} (${cur.nameFr}) : ${error}`);
    else patches.push({ id: cur.id, patch });
  }

  const n = await applyPatches(patches);
  if (n) await audit(admin, `Import Excel des produits : ${n} produit(s) mis à jour`, "/admin/products/bulk");
  revalidatePath("/admin/products/bulk");
  const summary = `${n} produit(s) mis à jour, ${patches.length - n} sans changement.`;
  if (errors.length) return { error: `${summary} ${errors.length} ligne(s) ignorée(s) : ${errors.slice(0, 6).join(" · ")}${errors.length > 6 ? "…" : ""}` };
  return { success: summary };
}
