import type { Locale } from "@/i18n/config";

/** "Crème Hydratante 50ml" -> "creme-hydratante-50ml" */
export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

type Num = number | string | { toString(): string };

export function toNumber(value: Num | null | undefined): number {
  if (value === null || value === undefined) return 0;
  return typeof value === "number" ? value : Number(value.toString());
}

export function formatPrice(value: Num, locale: Locale = "fr"): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-MA" : "fr-MA", {
    style: "currency",
    currency: "MAD",
  }).format(toNumber(value));
}

export function formatDate(date: Date, withTime = false, locale: "fr" | "ar" = "fr"): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : "fr-MA", {
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" } : {}),
    timeZone: "Africa/Casablanca",
  }).format(date);
}

/** Pick the French or Arabic version of a field, falling back to French. */
export function localized<T extends Record<string, unknown>>(
  obj: T,
  field: string,
  locale: Locale,
): string {
  const suffix = locale === "ar" ? "Ar" : "Fr";
  const value = obj[`${field}${suffix}`] ?? obj[`${field}Fr`];
  return typeof value === "string" ? value : "";
}

/** Moroccan mobile/landline: 06XXXXXXXX, 07XXXXXXXX, 05XXXXXXXX, +2126XXXXXXXX ... */
export function normalizeMoroccanPhone(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, "");
  const m = digits.match(/^(?:\+212|00212|212|0)([5-7]\d{8})$/);
  return m ? `0${m[1]}` : null;
}

/** WhatsApp link for a Moroccan number stored as 06XXXXXXXX */
export function whatsappLink(phone: string, text?: string): string {
  const intl = `212${phone.replace(/^0/, "")}`;
  return `https://wa.me/${intl}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
