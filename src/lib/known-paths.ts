// Addresses of the public site, used by src/proxy.ts to answer "404 Not Found" for pages that
// don't exist. The pages themselves stream their content, so by the time they find out a slug
// is unknown the "200 OK" status is already sent: the check has to happen before rendering.
// The list is kept in memory, like the redirects.
import { prisma } from "./db-core";

const TTL_MS = 60_000; // reloaded at least once a minute
const MISS_RELOAD_MS = 5_000; // an unknown address reloads the list at most every 5 s (new product just published)

type Known = { slugs: Set<string>; posts: Set<string>; loadedAt: number };
const store = globalThis as unknown as { __knownPaths?: Known | null };

/** Fixed pages, without the /ar prefix */
const FIXED = new Set(["/", "/catalogue", "/contact", "/marques", "/panier", "/blog"]);

async function load(): Promise<Known> {
  const [collections, products, pages, posts] = await Promise.all([
    prisma.collection.findMany({ where: { active: true }, select: { slug: true } }),
    prisma.product.findMany({ where: { status: "PUBLISHED" }, select: { slug: true } }),
    prisma.page.findMany({ where: { status: "PUBLISHED" }, select: { slug: true } }),
    prisma.blogPost.findMany({ where: { status: "PUBLISHED", publishedAt: { lte: new Date() } }, select: { slug: true } }),
  ]);
  const known = {
    slugs: new Set([...collections, ...products, ...pages].map((r) => r.slug)),
    posts: new Set(posts.map((r) => r.slug)),
    loadedAt: Date.now(),
  };
  store.__knownPaths = known;
  return known;
}

function matches(k: Known, path: string) {
  if (FIXED.has(path)) return true;
  const parts = path.split("/").filter(Boolean);
  if (parts.length === 1) return k.slugs.has(parts[0]);
  if (parts.length === 2 && parts[0] === "blog") return k.posts.has(parts[1]);
  return false;
}

/** Call after a publish or delete so this server reloads the list immediately. */
export function invalidateKnownPaths() {
  store.__knownPaths = null;
}

/**
 * true when the address (French form, without /ar) is a page of the site.
 * Never blocks a page on a database error: the page itself then decides.
 */
export async function isKnownPath(rawPath: string): Promise<boolean> {
  let path = rawPath;
  try {
    path = decodeURIComponent(rawPath);
  } catch {
    return false;
  }
  if (path.length > 1) path = path.replace(/\/+$/, "");
  try {
    let k = store.__knownPaths;
    if (!k || Date.now() - k.loadedAt > TTL_MS) k = await load();
    if (matches(k, path)) return true;
    if (Date.now() - k.loadedAt > MISS_RELOAD_MS) return matches(await load(), path);
    return false;
  } catch (e) {
    console.error("Known paths check failed:", e);
    return true;
  }
}
