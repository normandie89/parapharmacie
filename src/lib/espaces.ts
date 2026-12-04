// The three "espaces" group the catalogue collections in the menus and on the catalogue page.
// They only change the listing: collection and product URLs stay x.com/{slug}.
// Set a collection's espace in Admin → Collections → Organisation.

export const ESPACES = ["PATIENT", "MEDECIN", "CLINIQUE"] as const;
export type EspaceKey = (typeof ESPACES)[number];

export const ESPACE_INFO: Record<EspaceKey, { fr: string; ar: string; shortFr: string; shortAr: string; d: string }> = {
  PATIENT: {
    fr: "Espace patient",
    ar: "فضاء المريض",
    shortFr: "Matériel et confort à la maison",
    shortAr: "معدات وراحة في المنزل",
    // person + heart
    d: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2.5 21a6.5 6.5 0 0 1 10.3-5.3M18 21.5l-3.4-3.3a2.1 2.1 0 0 1 3-3l.4.4.4-.4a2.1 2.1 0 0 1 3 3z",
  },
  MEDECIN: {
    fr: "Espace médecin",
    ar: "فضاء الطبيب",
    shortFr: "Équipement du cabinet médical",
    shortAr: "تجهيزات العيادة الطبية",
    // doctor: head, coat collar, cross on the chest
    d: "M12 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 22v-1.5A6.5 6.5 0 0 1 10.5 14h3a6.5 6.5 0 0 1 6.5 6.5V22M10 14l2 3 2-3M16.5 17.5v3M15 19h3",
  },
  CLINIQUE: {
    fr: "Espace clinique",
    ar: "فضاء المصحة",
    shortFr: "Mobilier et matériel hospitalier",
    shortAr: "أثاث ومعدات المستشفيات",
    // building with a cross
    d: "M4 21V8l8-5 8 5v13M2 21h20M12 8v5M9.5 10.5h5M10 21v-4h4v4",
  },
};

export function isEspace(v: unknown): v is EspaceKey {
  return typeof v === "string" && (ESPACES as readonly string[]).includes(v);
}

export function espaceName(key: EspaceKey, locale: string) {
  return locale === "ar" ? ESPACE_INFO[key].ar : ESPACE_INFO[key].fr;
}
