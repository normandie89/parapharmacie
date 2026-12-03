import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-6">
      {back && (
        <Link href={back.href} className="mb-2 inline-block text-sm text-slate-500 hover:text-slate-800">
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
          {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

// Black & white palette: statuses are told apart by fill / outline, not by color
const tones = {
  gray: "bg-neutral-100 text-neutral-700",
  green: "bg-black text-white",
  blue: "bg-neutral-600 text-white",
  amber: "border border-black bg-white text-black",
  red: "border border-dashed border-neutral-400 bg-white text-neutral-500",
  purple: "bg-neutral-300 text-black",
  dark: "bg-black text-white",
  outline: "border border-neutral-400 bg-white text-neutral-600",
} as const;
export type Tone = keyof typeof tones;

export function Badge({ tone = "gray", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", tones[tone])}>
      {children}
    </span>
  );
}

export function EmptyState({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <p className="text-sm text-slate-500">{title}</p>
      {action}
    </div>
  );
}

/** Simple table wrapper */
export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            {head.map((h, i) => (
              <th key={i} className="px-4 py-3 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn("px-4 py-3 align-middle", className)}>{children}</td>;
}

export function Thumb({ src }: { src?: string | null }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="size-10 rounded-md border object-cover" />
  ) : (
    <div className="size-10 rounded-md border bg-slate-100" />
  );
}

export function Pagination({
  page,
  pageCount,
  buildHref,
}: {
  page: number;
  pageCount: number;
  buildHref: (page: number) => string;
}) {
  if (pageCount <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
      <span>
        Page {page} / {pageCount}
      </span>
      <div className="flex gap-2">
        {page > 1 && (
          <Link className="btn-secondary" href={buildHref(page - 1)}>
            Précédent
          </Link>
        )}
        {page < pageCount && (
          <Link className="btn-secondary" href={buildHref(page + 1)}>
            Suivant
          </Link>
        )}
      </div>
    </div>
  );
}

/** GET form for search / filters on list pages */
export function FilterBar({ children }: { children: ReactNode }) {
  return (
    <form className="mb-4 flex flex-wrap items-end gap-3" method="get">
      {children}
      <button className="btn-secondary" type="submit">
        Filtrer
      </button>
    </form>
  );
}
