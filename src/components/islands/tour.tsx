"use client";
// Notes from Mayank and the first-visit banner. Rendered by the page-behaviour island, so the page keeps one island
// mount. It owns:
//   html[data-notes]      "on" while the keynotes show (CSS shows them, and the header's count);
//   html[data-banner]     "off" once the banner is answered (the head script sets it on later visits);
//   the header's Notes button (aria-pressed, the "n of 4 read" count) and each keynote's aria-expanded and slip;
//   the header's status line: a note that opens is read out there (its words, then the count). It is never hidden,
//   so screen readers hear what is written into it.
// Notes are non-modal and never trap focus. Esc closes the most recently opened note, then hands focus back to its
// keynote when focus was on that note, its keynote or nowhere; a field the visitor moved to keeps focus. Turning the
// notes off while a keynote has focus hands focus to the Notes button, since the keynote disappears.
import { useEffect } from "react";
import { EVENTS } from "@/lib/keys";
import { storeFor } from "@/lib/storage";
import {
  announcement,
  closeLatest,
  readLabel,
  setOn,
  toggleNote,
} from "@/lib/tour-state";
import type { TourState } from "@/lib/tour-state";

const KEYNOTE = "[data-js-keynote]";

export function Tour({ total }: { total: number }) {
  useEffect(() => {
    const html = document.documentElement;
    const toggle = document.querySelector<HTMLElement>("[data-js-notes]");
    const count = document.querySelector<HTMLElement>("[data-js-notes-count]");
    const status = document.querySelector<HTMLElement>(
      "[data-js-notes-status]",
    );
    if (!toggle || !document.querySelector(KEYNOTE)) return;
    const keynote = (n: number) =>
      document.querySelector<HTMLElement>(`[data-js-keynote="${n}"]`);
    let s: TourState = { on: false, open: [], read: [] };

    // `said` is the note just acted on: if it opened, the status line reads it out; anything else clears the line.
    const set = (next: TourState, said = 0) => {
      s = next;
      let words = "";
      if (s.on) html.dataset.notes = "on";
      else delete html.dataset.notes;
      toggle.setAttribute("aria-pressed", String(s.on));
      if (count) count.textContent = readLabel(s, total);
      for (const k of document.querySelectorAll<HTMLElement>(KEYNOTE)) {
        const n = Number(k.dataset.jsKeynote);
        const open = s.open.includes(n);
        k.setAttribute("aria-expanded", String(open));
        k.classList.toggle("read", s.read.includes(n));
        const slip = document.getElementById(
          k.getAttribute("aria-controls") ?? "",
        );
        if (!slip) continue;
        slip.hidden = !open;
        if (n === said)
          words = announcement(
            s,
            n,
            slip.querySelector("p")?.textContent ?? "",
            total,
          );
      }
      if (status) status.textContent = words;
      if (!s.on && document.activeElement?.matches(KEYNOTE)) toggle.focus();
    };

    const answerBanner = (yes: boolean) => {
      html.dataset.banner = "off";
      const { store, key } = storeFor("banner");
      store.set(key, "off");
      if (!yes) return toggle.focus();
      const first = keynote(1);
      set(
        s.open.includes(1) ? setOn(s, true) : toggleNote(setOn(s, true), 1),
        1,
      );
      if (!first) return;
      first.focus({ preventScroll: true });
      // On phones the README sits below the profile: bring the sheet up so note 1 is read, not opened unseen.
      const sheet = first.closest(".sheet") ?? first;
      if (sheet.getBoundingClientRect().top > innerHeight * 0.55)
        sheet.scrollIntoView({
          block: "start",
          behavior: matchMedia("(prefers-reduced-motion: no-preference)")
            .matches
            ? "smooth"
            : "auto",
        });
    };

    const onClick = (e: MouseEvent) => {
      const t = e.target as Element;
      const k = t.closest<HTMLElement>(KEYNOTE);
      if (k) {
        const n = Number(k.dataset.jsKeynote);
        return set(toggleNote(s, n), n);
      }
      if (t.closest("[data-js-notes]")) return set(setOn(s, !s.on));
      const answer = t.closest<HTMLElement>("[data-js-banner]");
      if (answer) answerBanner(answer.dataset.jsBanner === "yes");
    };

    // Capture: a note closes before the badge slip hears the same Esc, and the slip skips an Esc already used.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !s.open.length) return;
      if ((e.target as Element | null)?.closest?.("dialog")) return;
      const { state, closed } = closeLatest(s);
      set(state);
      e.preventDefault();
      const k = closed ? keynote(closed) : null;
      const a = document.activeElement;
      if (
        k &&
        (!a ||
          a === document.body ||
          a === k ||
          a.closest(`#${k.getAttribute("aria-controls")}`))
      )
        k.focus();
    };

    const onNotes = () => set(setOn(s, true));

    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener(EVENTS.notes, onNotes);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener(EVENTS.notes, onNotes);
    };
  }, [total]);
  return null;
}
