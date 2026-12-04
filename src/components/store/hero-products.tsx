"use client";

import { useEffect, useRef } from "react";

/**
 * Three products on a light arch (home page, "Votre santé. Dans le détail.").
 * Scrolling moves each piece at its own speed, in both directions (simple parallax).
 * Images: public/assets/hero/*.webp
 */
export function HeroProducts({ labels }: { labels: [string, string, string] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      // -1 when the picture enters at the bottom of the screen, 0 in the middle, 1 when it leaves at the top
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(-1, ((vh - r.top) / (vh + r.height)) * 2 - 1));
      el.style.setProperty("--p", p.toFixed(3));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div className="hero-visual" ref={ref} aria-hidden>
      <div className="hero-arch" />
      {/* eslint-disable @next/next/no-img-element */}
      <img className="hp hp-steth" src="/assets/hero/stethoscope.webp" alt={labels[2]} width={704} height={629} />
      <img className="hp hp-thermo" src="/assets/hero/thermometre.webp" alt={labels[1]} width={207} height={646} />
      <img className="hp hp-tension" src="/assets/hero/tensiometre.webp" alt={labels[0]} width={190} height={214} />
      {/* eslint-enable @next/next/no-img-element */}
    </div>
  );
}
