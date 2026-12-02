"use client";

import { useEffect, useState } from "react";

const slides = [
  { label: "栖霞山秋景", theme: "panorama", src: "/home/qixia-hero.png" },
  { label: "栖霞红叶", theme: "maples", src: "/landmarks/红枫林.png" },
] as const;
const hasMultipleSlides = slides.length > 1;

export function MobileBanner() {
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;

  useEffect(() => {
    if (
      !hasMultipleSlides ||
      paused ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = window.setTimeout(
      () => setActive((active + 1) % slides.length),
      4800,
    );
    return () => window.clearTimeout(timer);
  }, [active, paused]);

  return (
    <section
      className="mobile-banner"
      aria-label={hasMultipleSlides ? "栖霞山景区风景轮播" : "栖霞山景区风景"}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
    >
      {slides.map(({ label, theme, src }, index) => (
        <div
          key={theme}
          className={`mobile-banner-slide is-${theme}`}
          data-active={index === active}
          aria-hidden={index !== active}
        >
          <img src={src} alt={label} />
        </div>
      ))}
      <div className="mobile-banner-caption">
        <h1>秋栖霞 · 胜境寻踪</h1>
        <p>千年古刹 · 满山红叶 · AI 伴游</p>
      </div>
      {hasMultipleSlides && (
        <div
          className="mobile-banner-controls"
          role="group"
          aria-label="切换风景"
        >
          {slides.map(({ label }, index) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              aria-pressed={index === active}
              onClick={() => setActive(index)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
