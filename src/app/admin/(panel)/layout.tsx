import { Suspense } from "react";
import { Sidebar } from "@/components/admin/sidebar";

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-e bg-white p-4 md:block">
        <Suspense fallback={<div className="h-full animate-pulse rounded-lg bg-slate-100" />}>
          <Sidebar />
        </Suspense>
      </aside>
      <div className="min-w-0 flex-1">
        {/* Mobile top bar */}
        <details className="border-b bg-white p-3 md:hidden">
          <summary className="cursor-pointer text-sm font-medium">☰ Menu</summary>
          <div className="mt-3">
            <Suspense fallback={null}>
              <Sidebar />
            </Suspense>
          </div>
        </details>
        <main className="mx-auto max-w-6xl p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
