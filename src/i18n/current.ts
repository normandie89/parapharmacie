import "server-only";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { isLocale } from "./config";
import { getDictionary } from "./get-dictionary";

/** Current locale + dictionary, readable from any storefront Server Component. */
export async function getI18n() {
  const locale = await lang();
  if (!isLocale(locale)) notFound();
  return { locale, t: getDictionary(locale) };
}
