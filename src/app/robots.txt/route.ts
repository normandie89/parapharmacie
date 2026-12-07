import { connection } from "next/server";
import { getRobotsTxt } from "@/lib/seo";

// Content is edited from the admin panel: Paramètres → SEO.
// Built on each request (the content itself is cached in memory and refreshed when saved),
// and CDNs keep it 5 minutes at most, so a change is visible quickly.
export async function GET() {
  await connection();
  return new Response(await getRobotsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300, s-maxage=300" },
  });
}
