"use client";
// Page-level behaviour in one small island, mounted once in the layout. Six jobs, each in its own effect:
//   sign-off  The head script has already armed the band (html[data-signoff="armed"]) when it can play, so its letters
//             are hidden from the first paint. This types the word on once, the first time a third of the band is in
//             view. Under reduced motion the band is never armed and the word stays at full strength.
//   clock     The sidebar's "India time" becomes his time, refreshed every 30 s.
//   fold      "More about me" follows the 768 px breakpoint (the inline script after it set the first state).
//   badges    One paper slip shared by the eight stickers: click to open or swap, click again or Esc to close.
//   composer  "Write to me" keeps what was typed as this visit's draft (sessionStorage), then goes to /contact. The
//             form is a GET with an unnamed textarea, so the text never reaches a URL with or without JS.
//   tour      Notes from Mayank and the first-visit banner (tour.tsx), rendered here so the page has one mount.
import { useEffect } from "react";
import { saveDraft } from "@/lib/draft";
import { indiaTime } from "@/lib/local-time";
import { storeFor } from "@/lib/storage";
import { Tour } from "./tour";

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
    const announce = document.querySelector<HTMLElement>("[data-js-announce]");
    if (!slip || !text || !announce) return;
    let current: HTMLElement | null = null;
    const close = (refocus: boolean) => {
      if (!current) return;
      const badge = current;
      current = null;
      badge.setAttribute("aria-expanded", "false");
      slip.hidden = true;
      announce.textContent = "";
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
      // The slip shows now; its words (and the announcer's) are swapped one frame later. The announcer is a permanent
      // visually hidden status element: a live region that toggles display is not reliably announced.
      slip.hidden = false;
      requestAnimationFrame(() => {
        if (current !== badge) return;
        text.replaceChildren(
          ...Array.from(body.childNodes, (n) => n.cloneNode(true)),
        );
        announce.textContent = Array.from(body.children, (n) => n.textContent)
          .filter(Boolean)
          .join(". ");
      });
    };
    const onKey = (e: KeyboardEvent) => {
      // An Esc the tour already used (it closed a note) is not for the slip.
      if (e.key !== "Escape" || e.defaultPrevented || !current) return;
      // Hand focus back only when it is on the page's body or in the sidebar; a field the visitor moved to keeps it.
      const a = document.activeElement;
      close(!a || a === document.body || !!a.closest(".side"));
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);
}

function useComposer() {
  useEffect(() => {
    const form = document.querySelector<HTMLFormElement>("[data-js-composer]");
    const field = form?.querySelector("textarea");
    if (!form || !field) return;
    const onSubmit = (e: SubmitEvent) => {
      e.preventDefault();
      saveDraft(storeFor("draft").store, field.value);
      // the form's own GET would land on "/contact?"; this is the same page without the empty query
      location.assign(form.action);
    };
    form.addEventListener("submit", onSubmit);
    return () => form.removeEventListener("submit", onSubmit);
  }, []);
}

/** `notes` is the number of tour notes on the site, for the header's "n of 4 read". */
export function PageBehaviour({ notes }: { notes: number }) {
  useSignoff();
  useClock();
  useFold();
  useBadgeSlip();
  useComposer();
  return <Tour total={notes} />;
}
