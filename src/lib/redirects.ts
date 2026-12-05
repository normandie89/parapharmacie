// Redirections managed from the admin panel (Paramètres → Redirections).
// Used by src/proxy.ts on every request, so the list is kept in memory.
import { prisma } from "./db-core";

type Target = { id: string; to: string; permanent: boolean };
type Wildcard = Target & { prefix: string };
type Rules = { map: Map<string, Target>; wildcards: Wildcard[] };
type Cache = Rules & { loadedAt: number };

const TTL_MS = 30_000; // other server instances pick up changes within 30 s
const store = globalThis as unknown as { __redirectCache?: Cache | null };

/** "/Ancien-Produit/" -> "/ancien-produit" */
export function normalizePath(input: string): string {
  let p = input.trim();
  try {
    if (/^https?:\/\//i.test(p)) p = new URL(p).pathname;
    p = decodeURIComponent(p);
  } catch {
    /* keep as is */
  }
  p = p.split("?")[0].split("#")[0];
  if (!p.startsWith("/")) p = `/${p}`;
  p = p.replace(/\/{2,}/g, "/");
  if (p.length > 1) p = p.replace(/\/+$/, "");
  return p.toLowerCase();
}

/** Call after any change so this server reloads the list immediately. */
export function invalidateRedirects() {
  store.__redirectCache = null;
}

/** "/product/*" is a wildcard rule: "/product/abc" -> target with "*" replaced by "abc". */
export const isWildcard = (fromPath: string) => fromPath.endsWith("/*");

async function load(): Promise<Rules> {
  const cached = store.__redirectCache;
  if (cached && Date.now() - cached.loadedAt < TTL_MS) return cached;
  const rows = await prisma.redirect.findMany({
    where: { active: true },
    select: { id: true, fromPath: true, toPath: true, permanent: true },
  });
  const map = new Map<string, Target>();
  const wildcards: Wildcard[] = [];
  for (const r of rows) {
    const target = { id: r.id, to: r.toPath, permanent: r.permanent };
    if (isWildcard(r.fromPath)) wildcards.push({ ...target, prefix: r.fromPath.slice(0, -1) });
    else map.set(r.fromPath, target);
  }
  wildcards.sort((a, b) => b.prefix.length - a.prefix.length); // most specific first
  const rules = { map, wildcards, loadedAt: Date.now() };
  store.__redirectCache = rules;
  return rules;
}

/** Targets typed as "/path" must stay on this site; full "https://..." targets are allowed as typed. */
function sameSite(to: string) {
  if (/^https?:\/\//i.test(to)) return true;
  try {
    return new URL(to, "https://site.invalid").origin === "https://site.invalid";
  } catch {
    return false;
  }
}

export async function findRedirect(pathname: string): Promise<Target | null> {
  try {
    const { map, wildcards } = await load();
    if (map.size === 0 && wildcards.length === 0) return null;
    const path = normalizePath(pathname);
    let hit = map.get(path) ?? null;
    if (!hit) {
      const w = wildcards.find((r) => path.startsWith(r.prefix) && path.length > r.prefix.length);
      if (w) {
        // The captured part only ever becomes a path on this site: backslashes, control characters
        // and leading slashes are removed (browsers read "/\evil.com" as another website)
        const rest = path.slice(w.prefix.length).replace(/[\\\u0000-\u001f\u007f]/g, "").replace(/^\/+/, "");
        hit = { id: w.id, permanent: w.permanent, to: w.to.replace("*", rest) };
      }
    }
    if (hit && !sameSite(hit.to)) return null;
    if (hit) {
      // Count the hit without slowing the visitor down
      prisma.redirect
        .update({ where: { id: hit.id }, data: { hits: { increment: 1 }, lastHitAt: new Date() } })
        .catch(() => {});
    }
    return hit;
  } catch {
    return null; // never break the site because of redirects
  }
}

/** Creates/updates a 301 when a product, collection or page changes its URL. */
export async function recordSlugChange(oldSlug: string | null | undefined, newSlug: string) {
  if (!oldSlug || oldSlug === newSlug) return;
  const pairs: [string, string][] = [
    [`/${oldSlug}`, `/${newSlug}`],
    [`/ar/${oldSlug}`, `/ar/${newSlug}`],
  ];
  for (const [from, to] of pairs) {
    // Anything that pointed to the old URL now points to the new one (no redirect chains)
    await prisma.redirect.updateMany({ where: { toPath: from }, data: { toPath: to } });
    await prisma.redirect.upsert({
      where: { fromPath: from },
      update: { toPath: to, active: true, permanent: true },
      create: { fromPath: from, toPath: to, permanent: true, note: "Créée automatiquement (changement d'URL)" },
    });
  }
  // The new URL must not redirect anywhere
  await prisma.redirect.deleteMany({ where: { fromPath: { in: [`/${newSlug}`, `/ar/${newSlug}`] } } });
  invalidateRedirects();
}
