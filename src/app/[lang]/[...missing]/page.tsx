import type { Metadata } from "next";
import { notFound } from "next/navigation";

// Addresses that are not pages of the site (src/proxy.ts sends unknown ones here). Calling
// notFound() before anything streams gives a real "404 Not Found" status, with the site's
// own "Page introuvable" page (../not-found.tsx).
export const metadata: Metadata = { robots: { index: false } };

export default function MissingPage() {
  notFound();
}
