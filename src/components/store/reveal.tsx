"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Elements that fade up when they scroll into view
const TARGETS = [
  "main > section",
  "main > .section",
  "main section > .section-heading",
  "main .product-card",
  "main .tile",
  "main .post-card",
  "main .choice-list > *",
  "main .product-faq-list > details",
  "main .collection-content",
  "footer .footer-column",
].join(",");

/**
 * Adds the "reveal" animation to page sections and cards.
 * Content stays visible without JavaScript: the hidden state only applies once this runs.
 */
export function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    document.documentElement.dataset.motion = "on";

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0 },
    );

    let firstScan = true;
    const scan = () => {
      document.querySelectorAll<HTMLElement>(TARGETS).forEach((el) => {
        if (el.classList.contains("reveal") || el.dataset.noReveal) return;
        // Already on screen when the page opens: leave it as is (no flicker)
        if (firstScan && el.getBoundingClientRect().top < window.innerHeight * 0.9) {
          el.dataset.noReveal = "1";
          return;
        }
        // Stagger siblings (cards in a row appear one after the other)
        const index = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
        el.style.setProperty("--reveal-delay", `${Math.min(index % 6, 5) * 70}ms`);
        el.classList.add("reveal");
        observer.observe(el);
      });
    };
    scan();
    firstScan = false;

    // Content streamed in later (products, filters…) gets the effect too
    let frame = 0;
    const mutations = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(scan);
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutations.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  return null;
}
