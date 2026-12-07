import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

// Full copy of the site's data as one JSON file (passwords excluded).
// Uploaded images are files on the server, not in this export.
export async function GET() {
  const admin = await requireAdmin("settings");
  const [
    adminUsers, brands, collections, products, productImages, blogCategories, blogPosts,
    orders, orderItems, orderHistory, blockedPhones, formSubmissions, settings, redirects, pages, auditLog,
  ] = await Promise.all([
    db.adminUser.findMany({ select: { id: true, name: true, email: true, role: true, active: true, createdAt: true, updatedAt: true } }),
    db.brand.findMany(),
    db.collection.findMany(),
    db.product.findMany({ include: { collections: { select: { id: true } } } }),
    db.productImage.findMany(),
    db.blogCategory.findMany(),
    db.blogPost.findMany(),
    db.order.findMany(),
    db.orderItem.findMany(),
    db.orderStatusHistory.findMany(),
    db.blockedPhone.findMany(),
    db.formSubmission.findMany(),
    db.setting.findMany(),
    db.redirect.findMany(),
    db.page.findMany(),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 20000 }),
  ]);
  const data = {
    exportedAt: new Date().toISOString(),
    note: "Sauvegarde Pharmacie Para. Les mots de passe ne sont pas inclus ; les images envoyées sont des fichiers sur le serveur.",
    adminUsers, brands, collections,
    products: products.map(({ collections, ...p }) => ({ ...p, collectionIds: collections.map((c) => c.id) })),
    productImages, blogCategories, blogPosts, orders, orderItems, orderHistory, blockedPhones, formSubmissions,
    settings, redirects, pages, auditLog,
  };
  await audit(admin, "Sauvegarde téléchargée");
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  return new Response(JSON.stringify(data, null, 1), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="sauvegarde-pharmacie-para-${stamp}.json"`,
      "cache-control": "no-store",
    },
  });
}
