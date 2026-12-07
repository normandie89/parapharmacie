import { connection } from "next/server";
import { getSitemapXml } from "@/lib/seo";

// Generated automatically, or replaced by a custom one from the admin panel: Paramètres → SEO.
// Built on each request from cached data; CDNs keep it 5 minutes at most.
export async function GET() {
  await connection();
  return new Response(await getSitemapXml(), {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300, s-maxage=300" },
  });
}
