// Google Analytics 4 e-commerce events, sent through Google Tag Manager's dataLayer.
// Nothing happens when Tag Manager is not set up (Admin > Paramètres > Suivi des visites).

export type AnalyticsItem = { item_id: string; item_name: string; price: number; quantity: number };

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

function push(event: string, ecommerce: Record<string, unknown>) {
  if (typeof window === "undefined" || !Array.isArray(window.dataLayer)) return;
  window.dataLayer.push({ ecommerce: null }); // clears the previous event's data, as Google recommends
  window.dataLayer.push({ event, ecommerce });
}

export function trackAddToCart(item: AnalyticsItem) {
  push("add_to_cart", { currency: "MAD", value: Math.round(item.price * item.quantity * 100) / 100, items: [item] });
}

/** Sent once per order, even if the thank-you screen shows again */
export function trackPurchase(order: { transaction_id: string; value: number; items: AnalyticsItem[] }) {
  const key = `ga-purchase-${order.transaction_id}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    /* storage blocked: send anyway */
  }
  push("purchase", { currency: "MAD", ...order });
}
