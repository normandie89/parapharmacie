// Store details. Phone, WhatsApp, email, address, Maps link, ICE and hours are edited in
// Admin > Paramètres: the values below are only used until they are saved there.
export const site = {
  name: "Pharmacie Para",
  phone: "+212 669-906231",
  whatsapp: "212669906231", // international format, digits only
  email: "Contact@pharmacie-para.com",
  address: "M264+XC3, Marrakech 40000",
  mapsUrl: "https://maps.app.goo.gl/cm1j53CH9QoMbzyC7",
  ice: "", // company ICE number (hidden when empty)
  hours: "", // e.g. "Du lundi au samedi · 9h–20h" (hidden when empty)
  freeShippingThreshold: 300, // MAD
  // Images used by the design (drop files in /public/assets and set the paths here)
  heroImage: "/assets/hero-poster.webp" as string | null, // shown while the video loads, e.g. "/assets/hero.jpg"
  heroVideo: "/assets/hero.mp4" as string | null, // e.g. "/assets/hero.mp4"
  editorialImage: "/assets/editorial.webp" as string | null, // e.g. "/assets/editorial.jpg"
  atelierImage: "/assets/atelier.webp" as string | null, // "Orthopédie et mobilité" story card, e.g. "/assets/ortho.jpg"
};
