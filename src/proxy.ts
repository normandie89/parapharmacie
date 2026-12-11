import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";
import { findRedirect } from "@/lib/redirects";

/**
 * URL scheme
 *   x.com/...      -> French  (internally served by app/[lang] with lang = "fr")
 *   x.com/ar/...   -> Arabic
 *   x.com/fr/...   -> redirected to x.com/... (one URL per page, better for SEO)
 */
// Public forms (order, contact, login) are small: only signed-in admins may send big
// submissions (image uploads, up to 25 MB in next.config.ts)
const PUBLIC_MAX_BODY = 64 * 1024;

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // One address per page: www.site.ma/... -> site.ma/... (301). Only for page views: a form sent
  // to the www address keeps working instead of losing its content in a redirect.
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(",")[0].trim().toLowerCase();
  if (host.startsWith("www.") && (request.method === "GET" || request.method === "HEAD")) {
    return NextResponse.redirect(`https://${host.slice(4)}${pathname}${request.nextUrl.search}`, 301);
  }

  if (
    request.method !== "GET" &&
    request.method !== "HEAD" &&
    !(pathname.startsWith("/admin") && (await verifySession(request.cookies.get(SESSION_COOKIE)?.value)))
  ) {
    const length = Number(request.headers.get("content-length") ?? NaN);
    if (!Number.isFinite(length)) return new NextResponse("Length Required", { status: 411 });
    if (length > PUBLIC_MAX_BODY) return new NextResponse("Payload Too Large", { status: 413 });
  }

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
