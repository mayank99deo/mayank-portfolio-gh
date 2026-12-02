"use client";
// Moves the current-section mark along a page's section links as the reader scrolls. The links are plain #id anchors
// that already work; this only keeps aria-current="location" on the section that is under the reading line (the
// sticky header's height plus 16 px). At the very bottom the last section wins, so a short last section can be reached.
import { useEffect } from "react";
import { activeSection } from "@/lib/spy";

function readingLine(): number {
  const hdr = document.querySelector<HTMLElement>(".hdr");
  const pos = hdr ? getComputedStyle(hdr).position : "";
  const h = hdr && (pos === "sticky" || pos === "fixed") ? hdr.offsetHeight : 0;
  return h + 16;
}

export function SectionSpy() {
  useEffect(() => {
    const navs = [...document.querySelectorAll<HTMLElement>("nav[data-js-spy]")];
    if (!navs.length) return;
    let frame = 0;

    const update = () => {
      frame = 0;
      const line = readingLine();
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;
      for (const nav of navs) {
        const links = [...nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')];
        const tops: { id: string; top: number }[] = [];
        for (const a of links) {
          const id = decodeURIComponent(a.hash.slice(1));
          const el = document.getElementById(id);
          if (el) tops.push({ id, top: el.getBoundingClientRect().top });
        }
        const id = activeSection(tops, atBottom ? Infinity : line);
        for (const a of links) {
          const on = decodeURIComponent(a.hash.slice(1)) === id;
          if (on) {
            if (a.getAttribute("aria-current") !== "location")
              a.setAttribute("aria-current", "location");
          } else if (a.hasAttribute("aria-current")) {
            a.removeAttribute("aria-current");
          }
        }
      }
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
