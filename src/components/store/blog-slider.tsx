"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type Slide = { href: string; title: string; excerpt: string; category: string; meta: string; image: string | null };

const DURATION = 6500; // ms per article

/** Latest articles at the top of the blog page: changes by itself, with tabs, arrows and swipe. */
export function BlogSlider({
  slides,
  labels,
}: {
  slides: Slide[];
  labels: { read: string; prev: string; next: string; featured: string };
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false); // visitor asked for reduced motion
  const start = useRef<number | null>(null);
  const n = slides.length;
  const go = (k: number) => setIndex(((k % n) + n) % n);

  useEffect(() => setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  useEffect(() => {
    if (paused || still || n < 2) return;
    const t = setTimeout(() => setIndex((v) => (v + 1) % n), DURATION);
    return () => clearTimeout(t);
  }, [index, paused, still, n]);

  const rtl = () => document.documentElement.dir === "rtl";
  return (
    <section
      className={`blog-slider${paused || still ? " is-paused" : ""}`}
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onPointerDown={(e) => (start.current = e.clientX)}
      onPointerUp={(e) => {
        if (start.current === null) return;
        const dx = e.clientX - start.current;
        start.current = null;
        if (Math.abs(dx) < 50) return;
        go(index + ((dx < 0) !== rtl() ? 1 : -1));
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + (rtl() ? -1 : 1));
        if (e.key === "ArrowLeft") go(index + (rtl() ? 1 : -1));
      }}
    >
      <div className="blog-slides">
        {slides.map((s, k) => (
          <article
            key={s.href}
            className={`blog-slide${k === index ? " is-active" : ""}`}
            aria-roledescription="slide"
            aria-label={`${k + 1} / ${n}`}
            inert={k !== index}
          >
            <div className="blog-slide-text">
              <span className="blog-slide-chip">
                <span>{labels.featured}</span>
                {s.category}
              </span>
              <h2>
                <Link href={s.href}>{s.title}</Link>
              </h2>
              {s.excerpt && <p>{s.excerpt}</p>}
              <div className="blog-slide-actions">
                <Link href={s.href} className="button blog-slide-button">
                  {labels.read} <span aria-hidden="true">→</span>
                </Link>
                <span className="blog-slide-meta">{s.meta}</span>
              </div>
            </div>
            <Link href={s.href} className="blog-slide-visual" tabIndex={-1} aria-hidden="true">
              {s.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.image} alt="" loading={k === 0 ? "eager" : "lazy"} />
              )}
            </Link>
          </article>
        ))}
      </div>
      {n > 1 && (
        <div className="blog-slider-nav">
          <div className="blog-slider-tabs">
            {slides.map((s, k) => (
              <button
                key={s.href}
                type="button"
                className={k === index ? "is-active" : ""}
                aria-label={`${k + 1}. ${s.title}`}
                aria-current={k === index}
                onClick={() => go(k)}
              >
                <span className="num">{String(k + 1).padStart(2, "0")}</span>
                <span className="label">{s.title}</span>
                <span className="bar">{k === index && <span key={index} style={{ animationDuration: `${DURATION}ms` }} />}</span>
              </button>
            ))}
          </div>
          <div className="blog-slider-arrows">
            <button type="button" onClick={() => go(index - 1)} aria-label={labels.prev}>
              <span aria-hidden="true">←</span>
            </button>
            <button type="button" onClick={() => go(index + 1)} aria-label={labels.next}>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
