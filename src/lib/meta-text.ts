// Google titles and descriptions built from what each page already has.
import type { Locale } from "@/i18n/config";

const MAX_DESCRIPTION = 158; // Google shows about 155-160 characters
const MAX_TITLE = 48; // + " — Pharmacie Para" stays under ~65 characters

/** Markdown (links, headings, lists, bold) to one line of plain text */
export function plainText(text: string | null | undefined) {
  return (text ?? "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(#{1,4}|>|-|\*|\d+\.)\s+/gm, "")
    .replace(/\*\*|__/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const sentence = (s: string) => (s && !/[.!?…؟]$/.test(s) ? `${s}.` : s);
/** "Lits électriques" -> "lits électriques" after a colon (not "ECG", not Arabic) */
const lowerFirst = (s: string) => (/^\p{Lu}\p{Ll}/u.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

/** Cut at a word boundary, with "…" */
export function clip(text: string, max = MAX_DESCRIPTION) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6)).replace(/[\s,;:.–-]+$/, "")}…`;
}

/** First "text + closing" pair that fits; else the last text alone, cut. */
function compose(pairs: [string, string][]) {
  const list = pairs.map(([t, c]) => [sentence(t.trim()), c] as const).filter(([t]) => t);
  for (const [t, c] of list) {
    const full = c ? `${t} ${c}` : t;
    if (full.length <= MAX_DESCRIPTION) return full;
  }
  return list.length ? clip(list[list.length - 1][0]) : "";
}

const CLOSING = {
  fr: {
    product: "Livraison partout au Maroc, paiement à la livraison.",
    productOnRequest: "Prix confirmé par téléphone, livraison partout au Maroc, paiement à la livraison.",
    collection: "Commandez en ligne : livraison partout au Maroc, paiement à la livraison.",
    short: "Paiement à la livraison partout au Maroc.",
    at: "chez Pharmacie Para",
  },
  ar: {
    product: "التوصيل إلى جميع أنحاء المغرب والدفع عند الاستلام.",
    productOnRequest: "السعر يُؤكَّد عبر الهاتف، التوصيل إلى جميع أنحاء المغرب والدفع عند الاستلام.",
    collection: "اطلبوا عبر الإنترنت: التوصيل إلى جميع أنحاء المغرب والدفع عند الاستلام.",
    short: "الدفع عند الاستلام في جميع أنحاء المغرب.",
    at: "لدى Pharmacie Para",
  },
} as const;

const joined = (locale: Locale, name: string, text: string) =>
  locale === "ar" ? `${name}: ${text}` : `${name} : ${lowerFirst(text)}`;

export function productDescription(locale: Locale, p: { name: string; shortDesc: string; priceOnRequest: boolean }) {
  const c = CLOSING[locale];
  const closing = p.priceOnRequest ? c.productOnRequest : c.product;
  const short = plainText(p.shortDesc);
  if (!short) return compose([[`${p.name} ${c.at}`, closing], [`${p.name} ${c.at}`, c.short]]);
  // Name first, so products sharing a summary (sizes of the same item) get distinct descriptions
  const named = joined(locale, p.name, short);
  return compose([[named, closing], [named, c.short], [named, ""], [short, closing], [short, ""]]);
}

export function collectionDescription(locale: Locale, col: { name: string; description: string }) {
  const c = CLOSING[locale];
  const text = plainText(col.description);
  if (!text) return compose([[`${col.name} ${c.at}`, c.collection], [`${col.name} ${c.at}`, c.short]]);
  const named = joined(locale, col.name, text);
  return compose([[named, c.collection], [named, c.short], [named, ""], [text, ""]]);
}

/** Description of a page-builder page: its first intro text */
export function pageDescription(locale: Locale, blocks: Record<string, unknown>[]) {
  const sfx = locale === "ar" ? "Ar" : "Fr";
  for (const b of blocks) {
    const text = plainText((b[`text${sfx}`] as string) || (b[`body${sfx}`] as string) || "");
    if (text.length >= 60) return clip(text);
  }
  return undefined;
}

/** "Spengler" + "Tensiomètre Spengler Lian" -> the name alone (no brand twice, no title cut by Google) */
export function productTitle(name: string, brand?: string | null) {
  if (!brand || name.toLowerCase().includes(brand.toLowerCase())) return name;
  const withBrand = `${brand} ${name}`;
  return withBrand.length <= MAX_TITLE ? withBrand : name;
}

/** A title typed in the admin that already names the site is used as is (no "— Pharmacie Para" twice) */
export function ownTitle(title: string | null | undefined) {
  if (!title) return undefined;
  return /pharmacie para/i.test(title) ? { absolute: title } : title;
}
