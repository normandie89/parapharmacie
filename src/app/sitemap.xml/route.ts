import { getSitemapXml } from "@/lib/seo";

// Generated automatically, or replaced by a custom one from the admin panel: Paramètres → SEO
export async function GET() {
  return new Response(await getSitemapXml(), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
