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

/** Shows an element and removes the animation classes once it is done, so hover effects keep their own timing */
function show(el: Element) {
  if (!el.classList.contains("reveal") || el.classList.contains("is-visible")) return;
  el.classList.add("is-visible");
  const done = () => {
    el.classList.remove("reveal", "is-visible");
    (el as HTMLElement).style.removeProperty("--reveal-delay");
    (el as HTMLElement).dataset.revealed = "1";
  };
  el.addEventListener("animationend", done, { once: true });
  // Safety net if the animation never runs (tab in background, element hidden…)
  window.setTimeout(done, 1500);
}

/**
 * Adds the "reveal" animation to page sections and cards.
 * Content stays visible without JavaScript: the hidden state only applies once this runs,
 * and anything still waiting is shown when the page changes, so nothing can stay hidden.
 */
export function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    document.documentElement.dataset.motion = "on";

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            show(entry.target);
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0 },
    );

    let firstScan = true;
    const scan = () => {
      document.querySelectorAll<HTMLElement>(TARGETS).forEach((el) => {
        if (el.classList.contains("reveal") || el.dataset.revealed || el.dataset.noReveal) return;
        // Inside a block that is itself animating: it moves with its parent
        if (el.parentElement?.closest(".reveal")) return;
        // Already on screen when the page opens: leave it as is (no flicker)
        const rect = el.getBoundingClientRect();
        if (firstScan && rect.top < window.innerHeight * 0.9) {
          el.dataset.noReveal = "1";
          return;
        }
        // Not laid out (closed menu, hidden tab): nothing to animate
        if (rect.width === 0 && rect.height === 0) return;
        // Stagger siblings (cards in a row appear one after the other)
        const index = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
        el.style.setProperty("--reveal-delay", `${Math.min(index % 6, 5) * 70}ms`);
        el.classList.add("reveal");
        observer.observe(el);
      });
    };
    // Wait one frame so the browser has restored the scroll position (back/forward)
    let frame = requestAnimationFrame(() => {
      scan();
      firstScan = false;
    });

    // Content streamed in later (products, filters…) gets the effect too
    const mutations = new MutationObserver(() => {
      if (firstScan) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(scan);
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    // A fast scroll or a jump (anchor, "back to top", End key) can skip past elements without
    // the observer ever seeing them: show everything that is above the bottom of the screen
    let ticking = 0;
    const catchUp = () => {
      ticking = 0;
      document.querySelectorAll(".reveal:not(.is-visible)").forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight) {
          show(el);
          observer.unobserve(el);
        }
      });
    };
    const onScroll = () => {
      if (!ticking) ticking = requestAnimationFrame(catchUp);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      observer.disconnect();
      mutations.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(ticking);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      // Leaving the page: show anything still waiting (the footer stays mounted between pages)
      document.querySelectorAll(".reveal:not(.is-visible)").forEach(show);
    };
  }, [pathname]);

  return null;
}
