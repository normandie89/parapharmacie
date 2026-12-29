// Content blocks of the page builder (Admin → Pages).
// A page is an ordered list of these blocks, stored as JSON in Page.blocks.
import { z } from "zod";

export const TABLE_MAX_ROWS = 60;
export const TABLE_MAX_COLS = 8;

const s = z.string().max(20_000).catch("");
const img = z.string().max(500).catch("");

const heroBlock = z.object({
  type: z.literal("hero"),
  titleFr: s, titleAr: s, textFr: s, textAr: s,
  image: img,
  ctaFr: s, ctaAr: s, ctaHref: s,
});
const textBlock = z.object({ type: z.literal("text"), titleFr: s, titleAr: s, bodyFr: s, bodyAr: s });
const imageBlock = z.object({ type: z.literal("image"), image: img, captionFr: s, captionAr: s, wide: z.boolean().catch(false) });
const imageTextBlock = z.object({
  type: z.literal("imageText"),
  image: img, titleFr: s, titleAr: s, bodyFr: s, bodyAr: s,
  imageRight: z.boolean().catch(false),
  ctaFr: s, ctaAr: s, ctaHref: s,
});
const cardItem = z.object({ image: img, titleFr: s, titleAr: s, textFr: s, textAr: s, href: s });
const cardsBlock = z.object({ type: z.literal("cards"), titleFr: s, titleAr: s, items: z.array(cardItem).max(24).catch([]) });
const productsBlock = z.object({
  type: z.literal("products"),
  titleFr: s, titleAr: s,
  source: z.enum(["featured", "collection", "manual"]).catch("featured"),
  collection: s, // collection slug
  products: s, // product slugs, comma separated
  limit: z.number().int().min(1).max(24).catch(8),
});
const faqItem = z.object({ qFr: s, qAr: s, aFr: s, aAr: s });
const faqBlock = z.object({ type: z.literal("faq"), titleFr: s, titleAr: s, items: z.array(faqItem).max(50).catch([]) });
const ctaBlock = z.object({
  type: z.literal("cta"),
  titleFr: s, titleAr: s, textFr: s, textAr: s,
  labelFr: s, labelAr: s, href: s,
});
const contactBlock = z.object({ type: z.literal("contact"), titleFr: s, titleAr: s, textFr: s, textAr: s });
// Raw HTML, cleaned on display (see lib/sanitize.ts): no scripts, only YouTube / Vimeo / Google Maps frames
const htmlBlock = z.object({ type: z.literal("html"), htmlFr: z.string().max(100_000).catch(""), htmlAr: z.string().max(100_000).catch("") });
const cell = z.string().max(2_000).catch("");
const rows = z.array(z.array(cell).max(TABLE_MAX_COLS)).max(TABLE_MAX_ROWS).catch([]);
const tableBlock = z.object({
  type: z.literal("table"),
  titleFr: s, titleAr: s,
  header: z.boolean().catch(true), // first row = column titles
  rowsFr: rows, rowsAr: rows, // same size; an empty Arabic cell shows the French one
  noteFr: s, noteAr: s,
});

// Links to the other published pages whose address starts with a prefix (ex. the city pages
// "materiel-medical-…"). A draft never shows: a page appears here once it is published.
const pageLinksBlock = z.object({
  type: z.literal("pageLinks"),
  titleFr: s, titleAr: s, textFr: s, textAr: s,
  prefix: z.string().max(100).catch(""),
});

export const blockSchema = z.discriminatedUnion("type", [
  heroBlock, textBlock, imageBlock, imageTextBlock, cardsBlock, productsBlock, faqBlock, ctaBlock, contactBlock, htmlBlock, tableBlock,
  pageLinksBlock,
]);
export type Block = z.infer<typeof blockSchema>;
export type BlockType = Block["type"];
export type CardItem = z.infer<typeof cardItem>;
export type FaqItem = z.infer<typeof faqItem>;
export type TableBlock = z.infer<typeof tableBlock>;

/** Parses stored JSON, silently dropping blocks that are invalid. */
export function parseBlocks(value: unknown): Block[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((b) => {
    const r = blockSchema.safeParse(b);
    return r.success ? [r.data] : [];
  });
}

export const BLOCK_LABELS: Record<BlockType, { label: string; help: string }> = {
  hero: { label: "Bannière", help: "Grand titre sur une image, avec un bouton." },
  text: { label: "Texte", help: "Titre et paragraphes." },
  image: { label: "Image", help: "Une image seule, avec légende." },
  imageText: { label: "Image + texte", help: "Image à côté d'un texte." },
  cards: { label: "Cartes", help: "Grille de cartes avec image, titre, texte et lien." },
  products: { label: "Produits", help: "Carrousel de produits : sélection, collection ou liste." },
  faq: { label: "FAQ", help: "Questions / réponses dépliables." },
  cta: { label: "Appel à l'action", help: "Bandeau avec un titre et un bouton." },
  contact: { label: "Formulaire de contact", help: "Le formulaire de contact du site." },
  table: { label: "Tableau", help: "Lignes et colonnes, ex. comparatif ou tailles." },
  html: { label: "Bloc HTML", help: "Code HTML libre (vidéo YouTube, encadré…)." },
  pageLinks: { label: "Liens vers des pages", help: "Liste les pages publiées dont l'adresse commence par… (ex. pages villes)." },
};

/** Blocks available inside a blog article (shown after the main text). */
export const ARTICLE_BLOCKS: BlockType[] = ["text", "cta", "faq", "table", "html", "image", "imageText", "products", "cards"];

export function emptyBlock(type: BlockType): Block {
  const t = { titleFr: "", titleAr: "" };
  switch (type) {
    case "hero": return { type, ...t, textFr: "", textAr: "", image: "", ctaFr: "", ctaAr: "", ctaHref: "" };
    case "text": return { type, ...t, bodyFr: "", bodyAr: "" };
    case "image": return { type, image: "", captionFr: "", captionAr: "", wide: false };
    case "imageText": return { type, ...t, image: "", bodyFr: "", bodyAr: "", imageRight: false, ctaFr: "", ctaAr: "", ctaHref: "" };
    case "cards": return { type, ...t, items: [emptyCard()] };
    case "products": return { type, ...t, source: "featured", collection: "", products: "", limit: 8 };
    case "faq": return { type, ...t, items: [emptyFaq()] };
    case "cta": return { type, ...t, textFr: "", textAr: "", labelFr: "", labelAr: "", href: "" };
    case "contact": return { type, ...t, textFr: "", textAr: "" };
    case "html": return { type, htmlFr: "", htmlAr: "" };
    case "pageLinks": return { type, ...t, textFr: "", textAr: "", prefix: "" };
    case "table": {
      const grid = () => [["", "", ""], ["", "", ""], ["", "", ""]];
      return { type, ...t, header: true, rowsFr: grid(), rowsAr: grid(), noteFr: "", noteAr: "" };
    }
  }
}
export const emptyCard = (): CardItem => ({ image: "", titleFr: "", titleAr: "", textFr: "", textAr: "", href: "" });
export const emptyFaq = (): FaqItem => ({ qFr: "", qAr: "", aFr: "", aAr: "" });

/** Picks the French or Arabic version of a block field (falls back to French). */
export function pick<T extends Record<string, unknown>>(obj: T, field: string, locale: "fr" | "ar"): string {
  const ar = obj[`${field}Ar`];
  const fr = obj[`${field}Fr`];
  if (locale === "ar" && typeof ar === "string" && ar.trim()) return ar;
  return typeof fr === "string" ? fr : "";
}
