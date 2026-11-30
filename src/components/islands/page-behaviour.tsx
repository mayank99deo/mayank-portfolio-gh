"use client";
// Page-level behaviour in one small island. For now: the sign-off. It arms the "Mayank" band (letters hidden) only
// when it can also play it, then types the word on once, the first time the band is mostly in view. Under reduced
// motion, or without IntersectionObserver, it never arms and the word stays at full strength.
import { useEffect } from "react";

export function PageBehaviour() {
  useEffect(() => {
    const band = document.querySelector<HTMLElement>("[data-js-signoff]");
    if (
      !band ||
      !("IntersectionObserver" in window) ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    band.classList.add("armed");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.6) return;
        band.classList.add("play");
        io.disconnect();
      },
      { threshold: [0.6] },
    );
    io.observe(band);
    return () => io.disconnect();
  }, []);
  return null;
}
