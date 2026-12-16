"use client";

import { trackAddToCart } from "@/lib/analytics";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type CartItem = {
  productId: string;
  slug: string;
  nameFr: string;
  nameAr: string;
  price: number; // effective unit price (sale price if any), for display only
  image: string | null;
  quantity: number;
  maxQuantity: number;
  onRequest?: boolean; // "prix à confirmer": no price yet, the team gives it on the confirmation call
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  /** Units of "prix à confirmer" products (not in the subtotal) */
  toConfirm: number;
  ready: boolean;
  /** Last product added (used to show the "added to cart" toast) */
  lastAdded: { name: string; at: number } | null;
  add: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "cart-v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [lastAdded, setLastAdded] = useState<CartContextValue["lastAdded"]>(null);

  // Load the cart saved in this browser
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setItems(JSON.parse(saved));
    } catch {
      /* storage unavailable or corrupted: start empty */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignore */
    }
  }, [items, ready]);

  const add = useCallback<CartContextValue["add"]>((item, quantity = 1) => {
    setLastAdded({ name: document.documentElement.lang === "ar" ? item.nameAr : item.nameFr, at: Date.now() });
    trackAddToCart({ item_id: item.productId, item_name: item.nameFr, price: item.onRequest ? 0 : item.price, quantity });
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === item.productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === item.productId
            ? { ...i, ...item, quantity: Math.min(i.quantity + quantity, item.maxQuantity) }
            : i,
        );
      }
      return [...prev, { ...item, quantity: Math.min(quantity, item.maxQuantity) }];
    });
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId ? { ...i, quantity: Math.max(1, Math.min(quantity, i.maxQuantity)) } : i,
      ),
    );
  }, []);

  const remove = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({
      items,
      ready,
      lastAdded,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: items.reduce((n, i) => n + (i.onRequest ? 0 : i.price * i.quantity), 0),
      toConfirm: items.reduce((n, i) => n + (i.onRequest ? i.quantity : 0), 0),
      add,
      setQuantity,
      remove,
      clear,
    }),
    [items, ready, lastAdded, add, setQuantity, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
