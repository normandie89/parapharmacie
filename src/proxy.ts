import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

/**
 * URL scheme
 *   x.com/...      -> French  (internally served by app/[lang] with lang = "fr")
 *   x.com/ar/...   -> Arabic
 *   x.com/fr/...   -> redirected to x.com/... (one URL per page, better for SEO)
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Admin: optimistic check only (real check happens in every page/action via requireAdmin)
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!request.cookies.has(SESSION_COOKIE) && !pathname.startsWith("/admin/login")) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/ar" || pathname.startsWith("/ar/")) return NextResponse.next();

  if (pathname === "/fr" || pathname.startsWith("/fr/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }

  const url = request.nextUrl.clone();
  url.pathname = `/fr${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Skip Next internals, uploaded images, API routes and files with an extension (robots.txt, sitemap.xml…)
  matcher: ["/((?!_next|uploads|api|.*\\..*).*)"],
};
