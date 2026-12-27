"use client";

import { useState } from "react";
import { useCart, type CartItem } from "./cart";
import { MAX_QTY } from "@/lib/cart-limits";

export function ProductGallery({ images, alt, caption }: { images: string[]; alt: string; caption?: string }) {
  const [active, setActive] = useState(0);
  return (
    <div className="detail-visual">
      <div className="main-image">
        {images.length > 0 ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={images[active]} alt={alt} />
        ) : (
          <span className="text-7xl text-slate-300">+</span>
        )}
      </div>
      {images.length > 1 && (
        <div className="thumbs">
          {images.map((src, i) => (
            <button key={src} type="button" onClick={() => setActive(i)} className={i === active ? "selected" : ""} aria-label={`${alt} ${i + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      )}
      {caption && <p className="media-caption">{caption}</p>}
    </div>
  );
}

export function BuyLine({
  item,
  labels,
}: {
  item: Omit<CartItem, "quantity">;
  labels: { add: string; outOfStock: string; quantity: string };
}) {
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const soldOut = item.maxQuantity <= 0;
  return (
    <div className="buy-line">
      {!soldOut && (
        <label>
          {labels.quantity}
          <input
            className="quantity"
            type="number"
            min={1}
            max={item.maxQuantity}
            value={qty}
            onChange={(e) => setQty(Math.max(1, Math.min(item.maxQuantity, Number(e.target.value) || 1)))}
          />
        </label>
      )}
      <button type="button" className="button primary" disabled={soldOut} onClick={() => add(item, qty)}>
        {soldOut ? labels.outOfStock : labels.add} {!soldOut && <span>＋</span>}
      </button>
    </div>
  );
}
