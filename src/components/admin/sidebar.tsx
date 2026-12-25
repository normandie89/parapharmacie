import Link from "next/link";
import { can, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE } from "@/lib/labels";
import { logout } from "@/app/admin/login/actions";
import { LogoMark } from "@/components/store/logo-mark";
import { SidebarNav, type NavGroup } from "./sidebar-nav";

export async function Sidebar() {
  const user = await requireAdmin();
  const role = user.role;

  const [newOrders, newSubmissions, pendingReviews] = await Promise.all([
    can(role, "orders") ? db.order.count({ where: { status: "NEW" } }) : 0,
    can(role, "submissions") ? db.formSubmission.count({ where: { status: "NEW" } }) : 0,
    can(role, "catalog") ? db.review.count({ where: { status: "PENDING" } }) : 0,
  ]);

  const groups: NavGroup[] = [
    { items: [{ href: "/admin", label: "Tableau de bord", icon: "dashboard" }] },
  ];
  if (can(role, "orders"))
    groups.push({
      title: "Ventes",
      items: [
        { href: "/admin/orders", label: "Commandes", icon: "orders", badge: newOrders },
        { href: "/admin/submissions", label: "Formulaires", icon: "inbox", badge: newSubmissions },
        { href: "/admin/orders/blocked", label: "Numéros bloqués", icon: "block" },
      ],
    });
  if (can(role, "catalog"))
    groups.push({
      title: "Catalogue",
      items: [
        { href: "/admin/products", label: "Produits", icon: "products" },
        { href: "/admin/collections", label: "Collections", icon: "collections" },
        { href: "/admin/brands", label: "Marques", icon: "brands" },
        { href: "/admin/reviews", label: "Avis clients", icon: "star", badge: pendingReviews },
      ],
    });
  if (can(role, "blog"))
    groups.push({
      title: "Contenu",
      items: [
        { href: "/admin/blog", label: "Articles", icon: "articles" },
        { href: "/admin/blog-categories", label: "Catégories blog", icon: "categories" },
        { href: "/admin/pages", label: "Pages", icon: "pages" },
      ],
    });
  if (can(role, "home")) {
    const content = groups.find((g) => g.title === "Contenu");
    const item = { href: "/admin/home", label: "Page d'accueil", icon: "home" as const };
    if (content) content.items.unshift(item);
    else groups.push({ title: "Contenu", items: [item] });
  }
  const settings: NavGroup["items"] = [];
  if (can(role, "seo")) {
    settings.push({ href: "/admin/redirects", label: "Redirections 301", icon: "redirects" });
    settings.push({ href: "/admin/seo", label: "SEO (sitemap & robots)", icon: "seo" });
  }
  if (can(role, "users")) settings.push({ href: "/admin/users", label: "Utilisateurs", icon: "users" });
  if (can(role, "settings")) {
    settings.push({ href: "/admin/settings", label: "Paramètres", icon: "settings" });
    settings.push({ href: "/admin/activity", label: "Journal d'activité", icon: "history" });
  }
  if (settings.length) groups.push({ title: "Paramètres", items: settings });

  return (
    <div className="flex h-full flex-col">
      <Link href="/admin" className="mb-6 flex items-center gap-2 px-3">
        <LogoMark className="size-9 shrink-0" />
        <span className="leading-tight">
          <span className="block text-sm font-extrabold tracking-wide text-slate-900">PARA</span>
          <span className="block text-xs text-slate-500">Back-office</span>
        </span>
      </Link>
      <div className="flex-1 overflow-y-auto">
        <SidebarNav groups={groups} />
      </div>
      <div className="mt-4 border-t pt-4">
        <div className="px-3 text-sm">
          <p className="font-medium text-slate-900">{user.name}</p>
          <p className="text-xs text-slate-500">{ROLE[user.role]}</p>
        </div>
        <div className="mt-3 flex gap-2 px-3">
          <Link href="/" target="_blank" className="btn-secondary flex-1 px-2 py-1.5 text-xs">
            Voir le site ↗
          </Link>
          <form action={logout} className="flex-1">
            <button className="btn-secondary w-full px-2 py-1.5 text-xs">Déconnexion</button>
          </form>
        </div>
      </div>
    </div>
  );
}
