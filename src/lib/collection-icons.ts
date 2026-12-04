// Line icons available for collections (Admin → Collections → Icône), shown in the menu.
// 24×24 viewBox, stroke = currentColor. Add an entry here to offer a new icon.
export const COLLECTION_ICONS = {
  tension: {
    label: "Tensiomètre",
    d: "M4 5h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM5 8h9v3H5zM6 13.5h.01M9.5 13.5h.01M13 13.5h.01M17 10h1.5a3 3 0 0 1 3 3v3a4 4 0 0 1-4 4H14",
  },
  stethoscope: {
    label: "Stéthoscope",
    d: "M5 3v5a5 5 0 0 0 10 0V3M5 3H3.5M15 3h1.5M10 13v2a5 5 0 0 0 10 0v-2M20 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  },
  scale: {
    label: "Pesage",
    d: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 9a4 4 0 0 1 8 0zM12 9l1.5-2",
  },
  wheelchair: {
    label: "Fauteuil roulant",
    d: "M9 4a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM9 6v6h6l3 6h2M9 9h5M7.5 10.5A5.5 5.5 0 1 0 15 17",
  },
  bed: {
    label: "Lit / matelas",
    d: "M2 6v13M2 15h20v4M22 15v-3a3 3 0 0 0-3-3h-8v6M6.5 12a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z",
  },
  spine: {
    label: "Dos / lombaires",
    d: "M10 2h4M9.5 6h5M9 10h6M9 14h6M9.5 18h5M10 22h4M12 2v20",
  },
  knee: {
    label: "Genou / attelle",
    d: "M9 2v7a3 3 0 0 0 1 2.2L9 22M15 2v6a5 5 0 0 1-1 3l1 11M8 8h8M8 15h8",
  },
  shoe: {
    label: "Chaussure / sabot",
    d: "M3 9V5h5l2 4c3 0 5 1 7 3l3 2a2 2 0 0 1 1 1.7V18H3zM3 14h18M7 18v2M17 18v2",
  },
  ear: {
    label: "Oreille / otoscope",
    d: "M7 9a5 5 0 0 1 10 0c0 3-2 4-3 5s-1 3-1 4a3 3 0 0 1-6 0M10 9a2 2 0 0 1 4 0c0 1.5-1.5 2-2 3",
  },
  baby: {
    label: "Bébé / allaitement",
    d: "M12 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM6 21v-3a6 6 0 0 1 12 0v3M10.5 6.5h.01M13.5 6.5h.01",
  },
  pillow: {
    label: "Oreiller / coussin",
    d: "M4 7c3-2 13-2 16 0 1.5 3 1.5 7 0 10-3 2-13 2-16 0-1.5-3-1.5-7 0-10zM8 12h8",
  },
  heart: {
    label: "Cœur / santé",
    d: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8zM3 12h4l2-3 3 6 2-3h7",
  },
  thermometer: {
    label: "Thermomètre",
    d: "M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0zM12 9v8",
  },
  pill: {
    label: "Compléments",
    d: "M10.5 20.5a5 5 0 0 1-7-7l6-6a5 5 0 0 1 7 7zM7 10l7 7",
  },
  drop: {
    label: "Hygiène / soin",
    d: "M12 2.7l5.7 5.7a8 8 0 1 1-11.4 0z",
  },
  cross: {
    label: "Médical (général)",
    d: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
  },
  cane: {
    label: "Canne / aide à la marche",
    d: "M9 21V7a4 4 0 0 1 8 0v1.5M7.5 21h3",
  },
  lungs: {
    label: "Respiratoire / oxygène",
    d: "M12 3v8M12 11c-1 1-3 1.5-4 1M12 11c1 1 3 1.5 4 1M8 6c-2 0-4 3-4.5 8-.3 3 .5 5 2.5 5 2.5 0 3.5-1.5 3.5-4V8c0-1-.5-2-1.5-2zM16 6c2 0 4 3 4.5 8 .3 3-.5 5-2.5 5-2.5 0-3.5-1.5-3.5-4V8c0-1 .5-2 1.5-2z",
  },
  bandage: {
    label: "Pansement / consommables",
    d: "M4.6 14.1l9.5-9.5a3 3 0 0 1 4.2 0l1.1 1.1a3 3 0 0 1 0 4.2l-9.5 9.5a3 3 0 0 1-4.2 0l-1.1-1.1a3 3 0 0 1 0-4.2zM10 10h.01M14 10h.01M10 14h.01M14 14h.01",
  },
  scissors: {
    label: "Instruments chirurgicaux",
    d: "M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12",
  },
  syringe: {
    label: "Seringue / consommables médicaux",
    d: "M18 2l4 4M17 7l3-3M19 9 8.5 19.5H4.5v-4L15 5zM14 6l4 4M10 10l2 2M7 13l2 2M4.5 19.5 2 22",
  },
  dumbbell: {
    label: "Kinésithérapie / rééducation",
    d: "M2 10v4M5.5 7v10M18.5 7v10M22 10v4M5.5 12h13M2 12h3.5M18.5 12H22",
  },
  scalpel: {
    label: "Bloc opératoire",
    d: "M3 21l7-7M10 14 19.5 4.5a2.1 2.1 0 0 1 3 3L13 17zM3 21h6",
  },
  monitor: {
    label: "Moniteur / ECG",
    d: "M3 4h18v12H3zM8 20h8M12 16v4M6 10h3l1.5-3 2 6 1.5-3H18",
  },
  drip: {
    label: "Potence / perfusion",
    d: "M12 2v3M8 5h8v6a4 4 0 0 1-8 0zM12 15v4a2 2 0 0 0 2 2h4M10 8.5h4",
  },
  trolley: {
    label: "Mobilier médical",
    d: "M5 4h14M5 10.5h14M5 17h14M6 4v13M18 4v13M7 22a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17 22a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  },
} as const;

export type CollectionIconName = keyof typeof COLLECTION_ICONS;

export function isCollectionIcon(v: unknown): v is CollectionIconName {
  return typeof v === "string" && v in COLLECTION_ICONS;
}
