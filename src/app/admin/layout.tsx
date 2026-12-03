import type { Metadata } from "next";
import "../globals.css";

export const metadata: Metadata = {
  title: { default: "Back-office", template: "%s · Back-office" },
  robots: { index: false, follow: false },
};

// Root layout of the admin panel (French only)
export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="fr" className="admin-theme">
      <body className="min-h-screen bg-neutral-50">{children}</body>
    </html>
  );
}
