import "server-only";
import type { Locale } from "./config";
import fr from "./dictionaries/fr";
import ar from "./dictionaries/ar";

const dictionaries = { fr, ar };

export function getDictionary(locale: Locale) {
  return dictionaries[locale];
}
