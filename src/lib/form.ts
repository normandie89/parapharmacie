import "server-only";

// Small helpers to read FormData values in server actions

export function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

/** Empty string -> null (for optional DB columns) */
export function optStr(fd: FormData, key: string): string | null {
  return str(fd, key) || null;
}

export function bool(fd: FormData, key: string): boolean {
  return fd.get(key) === "on" || fd.get(key) === "true";
}

export function int(fd: FormData, key: string, fallback = 0): number {
  const n = Number.parseInt(str(fd, key), 10);
  return Number.isFinite(n) ? n : fallback;
}

/** Accepts "199,90" or "199.90". Returns null when empty, NaN when invalid. */
export function price(fd: FormData, key: string): number | null {
  const raw = str(fd, key).replace(",", ".").replace(/\s/g, "");
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : Number.NaN;
}

/** Detects Prisma unique constraint errors (e.g. duplicated slug) */
export function isUniqueError(e: unknown): boolean {
  return typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "P2002";
}
