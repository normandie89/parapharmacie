"use server";

import { requireAdmin } from "@/lib/auth";
import { cleanHtml } from "@/lib/sanitize";

/** Returns the HTML of an "HTML" block exactly as the site will show it (cleaned). */
export async function previewHtml(html: string): Promise<string> {
  await requireAdmin("blog");
  return cleanHtml(String(html).slice(0, 100_000));
}
