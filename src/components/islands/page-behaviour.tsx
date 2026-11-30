"use client";
// Page-level behaviour in one small island. For now: the sign-off. The head script has already armed the band
// (html[data-signoff="armed"]) when it can play, so its letters are hidden from the first paint. This types the word on
// once, the first time a third of the band is in view: enough to start on, and reachable on a short page whose band
// can never scroll fully into view. Under reduced motion the band is never armed and the word stays at full strength.
import { useEffect } from "react";

const IN_VIEW = 0.35;

export function PageBehaviour() {
  useEffect(() => {
    const band = document.querySelector<HTMLElement>("[data-js-signoff]");
    if (!band || document.documentElement.dataset.signoff !== "armed") return;
    band.classList.add("live");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || entry.intersectionRatio < IN_VIEW - 0.01)
          return;
        band.classList.add("play");
        io.disconnect();
      },
      { threshold: [IN_VIEW] },
    );
    io.observe(band);
    return () => io.disconnect();
  }, []);
  return null;
}
