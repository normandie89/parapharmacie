"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Icon, type IconName } from "./icons";

export type NavItem = { href: string; label: string; icon: IconName; badge?: number };
export type NavGroup = { title?: string; items: NavItem[] };

export function SidebarNav({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  const matches = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(href + "/");
  // Only the most specific link is active (/admin/orders/blocked is not also "Commandes")
  const best = groups
    .flatMap((g) => g.items.map((i) => i.href))
    .filter(matches)
    .sort((a, b) => b.length - a.length)[0];
  const isActive = (href: string) => href === best;

  return (
    <nav className="space-y-5">
      {groups.map((group, i) => (
        <div key={i}>
          {group.title && (
            <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {group.title}
            </p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
                    isActive(item.href)
                      ? "bg-black font-medium text-white"
                      : "text-neutral-600 hover:bg-neutral-100 hover:text-black",
                  )}
                >
                  <Icon name={item.icon} className="size-[18px] shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {!!item.badge && (
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", isActive(item.href) ? "bg-white text-black" : "bg-black text-white")}>
                      {item.badge}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
