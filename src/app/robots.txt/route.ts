import { getRobotsTxt } from "@/lib/seo";

// Content is edited from the admin panel: Paramètres → SEO
export async function GET() {
  return new Response(await getRobotsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
