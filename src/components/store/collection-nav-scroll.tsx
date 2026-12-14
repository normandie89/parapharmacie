"use client";

import { useEffect } from "react";

/** On phones the collection icons sit in one row you swipe: bring the current collection into view. */
export function CollectionNavScroll() {
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>(".collection-nav");
    const current = nav?.querySelector<HTMLElement>(".collection-pill.selected");
    if (!nav || !current || nav.scrollWidth <= nav.clientWidth) return;
    const navBox = nav.getBoundingClientRect();
    const box = current.getBoundingClientRect();
    nav.scrollLeft += box.left - navBox.left - (navBox.width - box.width) / 2;
  }, []);
  return null;
}
