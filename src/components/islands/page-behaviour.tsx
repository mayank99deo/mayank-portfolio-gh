"use client";
// Page-level behaviour in one small island, mounted once in the layout. Four jobs, each in its own effect:
//   sign-off  The head script has already armed the band (html[data-signoff="armed"]) when it can play, so its letters
//             are hidden from the first paint. This types the word on once, the first time a third of the band is in
//             view. Under reduced motion the band is never armed and the word stays at full strength.
//   clock     The sidebar's "India time" becomes his time, refreshed every 30 s.
//   fold      "More about me" follows the 768 px breakpoint (the inline script after it set the first state).
//   badges    One paper slip shared by the eight stickers: click to open or swap, click again or Esc to close.
import { useEffect } from "react";
import { indiaTime } from "@/lib/local-time";

const IN_VIEW = 0.35;
const CLOCK_MS = 30_000;

function useSignoff() {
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
}

function useClock() {
  useEffect(() => {
    const el = document.querySelector<HTMLElement>("[data-js-clock]");
    if (!el) return;
    const tick = () => {
      el.textContent = indiaTime(new Date());
    };
    tick();
    const id = setInterval(tick, CLOCK_MS);
    return () => clearInterval(id);
  }, []);
}

function useFold() {
  useEffect(() => {
    const more = document.querySelector<HTMLDetailsElement>("[data-js-more]");
    if (!more) return;
    const phone = matchMedia("(max-width: 768px)");
    const sync = (e: MediaQueryListEvent) => {
      more.open = !e.matches;
    };
    phone.addEventListener("change", sync);
    return () => phone.removeEventListener("change", sync);
  }, []);
}

function useBadgeSlip() {
  useEffect(() => {
    const slip = document.getElementById("badge-slip");
    const text = slip?.querySelector<HTMLElement>("[data-js-slip-text]");
    if (!slip || !text) return;
    let current: HTMLElement | null = null;
    const close = (refocus: boolean) => {
      if (!current) return;
      const badge = current;
      current = null;
      badge.setAttribute("aria-expanded", "false");
      slip.hidden = true;
      if (refocus) badge.focus();
    };
    const onClick = (e: MouseEvent) => {
      const badge = (e.target as Element).closest<HTMLElement>(
        "[data-js-badge]",
      );
      if (!badge) return;
      if (badge === current) return close(false);
      const body = document.querySelector(
        `[data-js-badge-body="${badge.dataset.jsBadge}"]`,
      );
      if (!body) return;
      current?.setAttribute("aria-expanded", "false");
      current = badge;
      badge.setAttribute("aria-expanded", "true");
      // Show the slip first, then swap its words one frame later: a live region announces what changes while it is
      // on screen, not what it already held when it appeared.
      slip.hidden = false;
      requestAnimationFrame(() => {
        if (current !== badge) return;
        text.replaceChildren(
          ...Array.from(body.childNodes, (n) => n.cloneNode(true)),
        );
      });
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && current) close(true);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);
}

export function PageBehaviour() {
  useSignoff();
  useClock();
  useFold();
  useBadgeSlip();
  return null;
}
