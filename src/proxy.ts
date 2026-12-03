import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";
import { findRedirect } from "@/lib/redirects";

/**
 * URL scheme
 *   x.com/...      -> French  (internally served by app/[lang] with lang = "fr")
 *   x.com/ar/...   -> Arabic
 *   x.com/fr/...   -> redirected to x.com/... (one URL per page, better for SEO)
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Redirections managed in the admin panel (Paramètres → Redirections)
  if (!pathname.startsWith("/admin")) {
    const redirect = await findRedirect(pathname);
    if (redirect) {
      const target = new URL(redirect.to, request.url);
      if (!target.search && request.nextUrl.search) target.search = request.nextUrl.search;
      return NextResponse.redirect(target, redirect.permanent ? 301 : 302);
    }
  }

  // Admin: optimistic check only (real check happens in every page/action via requireAdmin)
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!request.cookies.has(SESSION_COOKIE) && !pathname.startsWith("/admin/login")) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    return NextResponse.next();
  }

  // Files (public/ assets, robots.txt, sitemap.xml, old .html URLs without a redirect)
  if (/\.[a-z0-9]+$/i.test(pathname)) return NextResponse.next();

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
  // Skip Next internals, uploaded images and API routes.
  // Paths with an extension still go through, so old URLs like /page.html can be redirected.
  matcher: ["/((?!_next|uploads|api|favicon\\.ico|icon\\.svg|apple-icon\\.png).*)"],
};
