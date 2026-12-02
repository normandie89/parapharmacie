import Link from "next/link";
import { can, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE } from "@/lib/labels";
import { logout } from "@/app/admin/login/actions";
import { SidebarNav, type NavGroup } from "./sidebar-nav";

export async function Sidebar() {
  const user = await requireAdmin();
  const role = user.role;

  const [newOrders, newSubmissions] = await Promise.all([
    can(role, "orders") ? db.order.count({ where: { status: "NEW" } }) : 0,
    can(role, "submissions") ? db.formSubmission.count({ where: { status: "NEW" } }) : 0,
  ]);

  const groups: NavGroup[] = [
    { items: [{ href: "/admin", label: "Tableau de bord", icon: "📊" }] },
  ];
  if (can(role, "orders"))
    groups.push({
      title: "Ventes",
      items: [
        { href: "/admin/orders", label: "Commandes", icon: "🛒", badge: newOrders },
        { href: "/admin/submissions", label: "Formulaires", icon: "📨", badge: newSubmissions },
      ],
    });
  if (can(role, "catalog"))
    groups.push({
      title: "Catalogue",
      items: [
        { href: "/admin/products", label: "Produits", icon: "📦" },
        { href: "/admin/collections", label: "Collections", icon: "🗂️" },
        { href: "/admin/brands", label: "Marques", icon: "🏷️" },
      ],
    });
  if (can(role, "blog"))
    groups.push({
      title: "Contenu",
      items: [
        { href: "/admin/blog", label: "Articles", icon: "📝" },
        { href: "/admin/blog-categories", label: "Catégories blog", icon: "🔖" },
      ],
    });
  const settings = [];
  if (can(role, "seo")) settings.push({ href: "/admin/seo", label: "SEO (sitemap & robots)", icon: "🔍" });
  if (can(role, "users")) settings.push({ href: "/admin/users", label: "Utilisateurs", icon: "👥" });
  if (settings.length) groups.push({ title: "Paramètres", items: settings });

  return (
    <div className="flex h-full flex-col">
      <Link href="/admin" className="mb-6 flex items-center gap-2 px-3">
        <span className="flex size-8 items-center justify-center rounded-lg bg-brand-600 font-bold text-white">+</span>
        <span className="font-semibold text-slate-900">Back-office</span>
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
