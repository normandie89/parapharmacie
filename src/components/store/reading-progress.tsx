"use client";

import { useEffect, useRef } from "react";

/** Thin bar at the top of the screen showing how far the article has been read. */
export function ReadingProgress({ target }: { target: string }) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(target);
    if (!el || !bar.current) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const { top, height } = el.getBoundingClientRect();
      const done = Math.min(1, Math.max(0, -top / Math.max(1, height - window.innerHeight)));
      bar.current?.style.setProperty("--read", String(done));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [target]);
  return <div ref={bar} className="reading-progress" aria-hidden="true" />;
}
